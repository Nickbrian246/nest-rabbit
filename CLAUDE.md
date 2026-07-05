# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A NestJS **monorepo** (`nest-cli.json` `"monorepo": true`) demonstrating a durable, message-driven "buy a book" flow across three apps plus one shared library. The domain is treated as finance-grade: correctness, durability, and not-losing-messages are the priorities over raw throughput.

Package manager is **pnpm** (`pnpm-workspace.yaml`). Node/NestJS 11, TypeScript, TypeORM + MySQL, RabbitMQ.

## The request flow (the big picture)

```
HTTP client
  │  POST /books/buy   (BuyBookDto, validated by global ValidationPipe)
  ▼
gateway (HTTP :3020)  ── ClientProxy.send(BOOK_PATTERNS.BUY) ──▶ over TCP
  ▼
producer (TCP microservice :3021)
  │  @MessagePattern('book.buy') → ProducerService.sendBookBought()
  │  builds BookBoughtEvent, emit('book.bought') to RabbitMQ
  ▼
RabbitMQ  topic exchange "books_ex" ──(routing key "book.bought")──▶ "book_queue"
  ▼
consumer (RMQ microservice, queue "book_queue")
     @EventPattern('book.bought') → manual ack/nack
```

Two transport hops, deliberately different:
- **gateway → producer = TCP, request/response** (`.send()` / `@MessagePattern`). The HTTP response is whatever the producer returns.
- **producer → consumer = RabbitMQ, fire-and-forget event** (`.emit()` / `@EventPattern`). The producer does **not** wait for the consumer to process; it only waits for the **broker publisher-confirm** (NestJS RMQ over `amqp-connection-manager` always uses a confirm channel, so `await firstValueFrom(emit(...))` resolves only after RabbitMQ confirms the persistent message is stored). On no-confirm it throws `RpcException` and returns failure — never a false "queued".

## Durability / reliability design (the point of this repo)

These pieces work together and **must stay consistent across producer and consumer**, or RabbitMQ rejects the redeclare with `PRECONDITION_FAILED`:

- **Durable queue + persistent messages** — survive a broker restart. Producer sets `persistent: true` and per-message `RmqRecordBuilder.setOptions({ persistent: true })`; both ends declare `queueOptions: { durable: true }`.
- **Named topic exchange `books_ex`** (not the default `""` exchange) with `wildcards: true`, so the message pattern (`book.bought`) is used as the AMQP routing key. A named exchange is required because the default exchange cannot have an alternate exchange.
- **Alternate exchange (AE)** — `books_ex` is declared with `exchangeArguments: { 'alternate-exchange': 'books_unroutable_ae' }`. Unroutable publishes are re-routed to the AE instead of dropped. Because the AE always accepts, `mandatory: true` / `basic.return` effectively never fires while the AE queue is bound (kept only as a last-resort net).
- **`UnroutableMonitorService`** (`apps/consumer/src/unroutable-monitor.service.ts`) — NestJS declares `books_ex` with the AE argument but does **not** declare the AE, its catch-all queue, or the binding. This service owns that topology on its own `amqp-connection-manager` channel: asserts the fanout AE `books_unroutable_ae`, the durable catch-all queue `books_unroutable_q`, binds them, and consumes/logs every routing failure. Its `setup` callback re-declares on every reconnect.
- **Manual ack (`noAck: false`)** — consumer must `channel.ack()`/`channel.nack()` explicitly (see `consumer.controller.ts`). Current policy: `nack(msg, false, false)` = reject without requeue so a poison message doesn't loop forever.
- **Reconnect**: both RMQ clients use `retryAttempts: 5`, `retryDelay: 3000`.

All of the above magic strings/ports live in **one place**: `libs/common/src/constants/config.ts` (`RABBITMQ`, `HTTP_PORTS`, `TCP_PORTS`, `TCP_HOST`) and `patterns.ts` (`BOOK_PATTERNS`). Change them there, not inline.

## Structure

- `apps/gateway` — HTTP entrypoint (`NestFactory.create`, global `ValidationPipe` with `whitelist`/`forbidNonWhitelisted`/`transform`). Only public HTTP surface.
- `apps/producer` — TCP microservice; holds the RMQ **client** config (`producer.module.ts`) used to publish.
- `apps/consumer` — RMQ microservice; consumes `book.bought` + runs the unroutable monitor.
- `libs/common` — shared lib imported as `@app/common` (path alias in `tsconfig.json`, jest `moduleNameMapper`). Exports constants, DTOs, interfaces, and the database module/entities. Everything cross-app goes here.

## Database (TypeORM + MySQL)

- `buildDataSourceOptions()` in `libs/common/src/database/data-source-options.ts` is the **single source of truth**, consumed by both the Nest `DatabaseModule` (runtime) and the TypeORM CLI `data-source.ts` (migrations), so app and migrations can't disagree.
- Entities: `Book` (catalog, not written yet), `Purchase` (one row per processed `book.bought`).
- Migrations table: `migrations_history`; migration files resolve from `libs/common/src/database/migrations/*.{ts,js}` (currently empty).
- ⚠️ **Inconsistency to be aware of**: `data-source-options.ts` currently has `synchronize: true` despite its own comment saying "Never auto-sync schema — migrations are the only way." Also `DatabaseModule` is defined but **not imported by any app yet**, and `ConsumerService.processBookBought()` currently only logs — it does **not** persist a `Purchase` despite the entity/comments implying it should. Treat wiring the consumer to persist purchases (idempotently) as likely intended future work.

## Commands

Requires infra up first: `docker compose up -d` (MySQL on `${DB_PORT}`, RabbitMQ on 5672, management UI at http://localhost:15672 admin/admin). Copy `.env.example` → `.env` first (env is loaded by `ConfigModule` and by `dotenv/config` in the TypeORM CLI).

```bash
pnpm install

# Run each app in watch mode (separate terminals). All three are needed for the full flow.
pnpm start:gateway     # HTTP :3020
pnpm start:producer    # TCP  :3021
pnpm start:consumer    # RMQ consumer on book_queue

pnpm build             # builds gateway, producer, consumer in order
pnpm build:gateway     # (or :producer / :consumer)
pnpm start:prod        # node dist/apps/gateway/apps/gateway/src/main

pnpm lint              # eslint --fix over apps/ and libs/
pnpm format            # prettier --write

# Tests (jest, testRegex .*\.spec\.ts$ — none exist yet)
pnpm test
pnpm test:watch
pnpm test:cov
pnpm test -- path/to/file.spec.ts     # single file
pnpm test -- -t "name of test"        # single test by name

# TypeORM migrations (via -d libs/common/src/database/data-source.ts)
pnpm migration:generate libs/common/src/database/migrations/<Name>
pnpm migration:create   libs/common/src/database/migrations/<Name>
pnpm migration:run
pnpm migration:revert
pnpm migration:show
```

### Load testing

`loadtest/buy-book.js` is a **k6** script hitting `POST /books/buy` (150 VUs / 30s by default), asserting `201` + `{status:"queued"}`. Run via k6 in Docker; from the container reach the host with `host.docker.internal`, e.g.:

```bash
docker run --rm -i grafana/k6 run - <loadtest/buy-book.js
# override target: -e BASE_URL=http://host.docker.internal:3020
```

## Conventions

- Import shared code via `@app/common` (barrel `index.ts`), never deep relative paths across the app/lib boundary.
- Keep RMQ topology/exchange/queue options **byte-for-byte identical** wherever they're declared (producer client, consumer server) — mismatches fail at declare time, not at publish time.
- Ports and patterns come from `libs/common/src/constants/` — don't hardcode.
