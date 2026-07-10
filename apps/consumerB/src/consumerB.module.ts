import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { NOTIFICATIONS_SERVICE, RABBITMQ } from '@app/common';
import { ConsumerBController } from './consumerB.controller';
import { ConsumerBService } from './consumerB.service';

@Module({
  imports: [
    // RMQ client consumerB uses to RE-PUBLISH onto notifications_ex once it has
    // finished processing a "book.bought". Same topology values (from @app/common)
    // must be declared identically by the notifications app that consumes here,
    // or RabbitMQ rejects the redeclare with PRECONDITION_FAILED.
    ClientsModule.register([
      {
        name: NOTIFICATIONS_SERVICE,
        transport: Transport.RMQ,
        options: {
          urls: [RABBITMQ.URL],
          queue: RABBITMQ.NOTIFICATIONS_QUEUE,
          exchange: RABBITMQ.NOTIFICATIONS_EXCHANGE,
          exchangeType: RABBITMQ.EXCHANGE_TYPE, // 'topic'
          wildcards: true, // pattern is used as the routing key on publish
          persistent: true, // write to disk (durability for finance)
          queueOptions: { durable: true },
          retryAttempts: 5,
          retryDelay: 3000,
        },
      },
    ]),
  ],
  controllers: [ConsumerBController],
  providers: [ConsumerBService],
})
export class ConsumerBModule {}
