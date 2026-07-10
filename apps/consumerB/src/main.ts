import 'dotenv/config'; // load .env before @app/common reads RABBITMQ.* env vars
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { RABBITMQ } from '@app/common';
import { ConsumerBModule } from './consumerB.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    ConsumerBModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [RABBITMQ.URL],
        // A SECOND, independent queue on the SAME exchange. One NestJS RMQ
        // microservice == one queue, so this app owns "sales" while the other
        // consumer owns "book_queue".
        queue: RABBITMQ.SALES_QUEUE,
        // Same exchange/type/durability as the producer client (must match, or
        // RabbitMQ rejects the redeclare with PRECONDITION_FAILED).
        exchange: RABBITMQ.EXCHANGE,
        exchangeType: RABBITMQ.EXCHANGE_TYPE,
        wildcards: true, // bind the queue to the exchange per @EventPattern key
        queueOptions: { durable: true },
        // Manual ack: the message leaves the queue only when we ack it, so a
        // crash mid-processing redelivers instead of losing it.
        noAck: false,
        // Only ONE unacked message in flight at a time (per consumer). The next
        // message is not delivered until we ack the current one.
        prefetchCount: RABBITMQ.PREFETCH,
        retryAttempts: 5,
        retryDelay: 3000,
      },
    },
  );
  await app.listen();
  Logger.log(
    `ConsumerB (RMQ) listening on "${RABBITMQ.SALES_QUEUE}"`,
    'Bootstrap',
  );
}
bootstrap();
