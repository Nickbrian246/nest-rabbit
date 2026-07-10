import 'dotenv/config'; // load .env before @app/common reads RABBITMQ.* env vars
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { RABBITMQ } from '@app/common';
import { ConsumerModule } from './consumer.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    ConsumerModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [RABBITMQ.URL],
        queue: RABBITMQ.QUEUE,
        // Same exchange/type/durability as the producer client (must match).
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
  Logger.log(`Consumer (RMQ) listening on "${RABBITMQ.QUEUE}"`, 'Bootstrap');
}
bootstrap();
