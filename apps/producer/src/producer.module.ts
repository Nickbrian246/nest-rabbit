import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CONSUMER_SERVICE, RABBITMQ } from '@app/common';
import { ProducerController } from './producer.controller';
import { ProducerService } from './producer.service';

@Module({
  imports: [
    // RMQ client the producer uses to publish "book.bought" to the consumer.
    // All topology values come from RABBITMQ (@app/common) so the producer and
    // the consumer declare the exchange/queue identically — a mismatch makes
    // RabbitMQ reject the redeclare with PRECONDITION_FAILED.
    ClientsModule.register([
      {
        name: CONSUMER_SERVICE,
        transport: Transport.RMQ,
        options: {
          urls: [RABBITMQ.URL],
          queue: RABBITMQ.QUEUE,
          exchange: RABBITMQ.EXCHANGE,
          exchangeType: RABBITMQ.EXCHANGE_TYPE,
          wildcards: true, // publish through the exchange using the pattern as routing key
          persistent: true, // write messages to disk (durability for finance)
          queueOptions: { durable: true },
          retryAttempts: 5,
          retryDelay: 3000,
        },
      },
    ]),
  ],
  controllers: [ProducerController],
  providers: [ProducerService],
})
export class ProducerModule {}
