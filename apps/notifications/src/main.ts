import 'dotenv/config'; // load .env before @app/common reads RABBITMQ.* env vars
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { RABBITMQ } from '@app/common';
import { NotificationsModule } from './notifications.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    NotificationsModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [RABBITMQ.URL],
        // This app owns the "notificaciones" queue on notifications_ex — the
        // second hop, fed by consumerB's re-publish (NOT by books_ex).
        queue: RABBITMQ.NOTIFICATIONS_QUEUE,
        // Must match consumerB's notifications client byte-for-byte, or RabbitMQ
        // rejects the redeclare with PRECONDITION_FAILED.
        exchange: RABBITMQ.NOTIFICATIONS_EXCHANGE,
        exchangeType: RABBITMQ.EXCHANGE_TYPE,
        wildcards: true, // bind the queue to the exchange per @EventPattern key
        queueOptions: { durable: true },
        // Manual ack: the message leaves the queue only when we ack it, so a
        // crash mid-processing redelivers instead of losing it.
        noAck: false,
        // Only ONE unacked message in flight at a time (per consumer).
        prefetchCount: RABBITMQ.PREFETCH,
        retryAttempts: 5,
        retryDelay: 3000,
      },
    },
  );
  await app.listen();
  Logger.log(
    `Notifications (RMQ) listening on "${RABBITMQ.NOTIFICATIONS_QUEUE}"`,
    'Bootstrap',
  );
}
bootstrap();
