/**
 * Where each app lives. Kept in one place so the clients and the
 * microservices agree on the same ports. Overridable via env vars later.
 */
export const HTTP_PORTS = {
  GATEWAY: 3020,
} as const;

export const TCP_PORTS = {
  PRODUCER: 3021,
  CONSUMER: 3022,
} as const;

export const TCP_HOST = '127.0.0.1';

/**
 * RabbitMQ connection used for the producer -> consumer "book.bought" hop.
 * Credentials/host/port come from the same env vars docker-compose uses, so
 * there is a single source of truth and no hardcoded secret. Set RABBITMQ_URL
 * to override the whole URL (e.g. a managed broker). guest/guest is RabbitMQ's
 * built-in default and only kicks in if the env is missing.
 */
const RMQ_USER = process.env.RABBITMQ_DEFAULT_USER ?? 'guest';
const RMQ_PASS = process.env.RABBITMQ_DEFAULT_PASS ?? 'guest';
const RMQ_HOST = process.env.RABBITMQ_HOST ?? 'localhost';
const RMQ_PORT = process.env.RABBITMQ_PORT ?? '5672';

export const RABBITMQ = {
  URL:
    process.env.RABBITMQ_URL ??
    `amqp://${RMQ_USER}:${RMQ_PASS}@${RMQ_HOST}:${RMQ_PORT}`,
  QUEUE: 'book_queue',

  // Second consumer (consumerB) queue. Bound to the SAME topic exchange
  // (books_ex) with binding key "*.bought" (BINDING_KEYS.BOUGHT). A publish with
  // routing key "book.bought" matches BOTH this and QUEUE's "book.#", so the
  // same message is copied to both queues. This exists to observe topic fan-out:
  // same exchange, overlapping bindings, two independent queues.
  SALES_QUEUE: 'sales',

  // Consumer QoS: max unacked messages in flight PER consumer. With 1, the
  // broker hands over one message and waits for our ack before sending the
  // next — strict one-at-a-time processing (and fair dispatch across consumers).
  PREFETCH: 1,

  // Named topic exchange the producer publishes to and the consumer binds to.
  // We moved OFF the default "" exchange on purpose: the default exchange is a
  // built-in and cannot have an alternate exchange, so a named exchange is a
  // prerequisite for the AE below. With a topic exchange the message pattern
  // ("book.bought") is used as the AMQP routing key.
  EXCHANGE: 'books_ex',
  EXCHANGE_TYPE: 'topic',

  // Alternate exchange (AE). When "books_ex" can't route a message to ANY queue
  // (e.g. an unknown/typo'd routing key), RabbitMQ re-publishes it here instead
  // of dropping it. A fanout AE catches everything regardless of routing key,
  // and the durable catch-all queue below keeps those messages so they're never
  // lost and can be inspected/replayed. Note: because the AE always accepts the
  // message, `mandatory`/basic.return never fires while this queue is bound.
  UNROUTABLE_EXCHANGE: 'books_unroutable_ae',
  UNROUTABLE_QUEUE: 'books_unroutable_q',

  // Second hop: after consumerB finishes digesting a "book.bought" off the
  // "sales" queue, it re-publishes onto its OWN topic exchange for the
  // notifications domain. A separate exchange (not books_ex) keeps the two
  // concerns decoupled: books_ex owns "a book was bought", notifications_ex
  // owns "someone should be notified". The "notificaciones" queue binds here.
  NOTIFICATIONS_EXCHANGE: 'notifications_ex',
  NOTIFICATIONS_QUEUE: 'notificaciones',
} as const;
