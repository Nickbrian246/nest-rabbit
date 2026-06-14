import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CONSUMER_SERVICE, TCP_HOST, TCP_PORTS } from '@app/common';
import { ProducerController } from './producer.controller';
import { ProducerService } from './producer.service';

@Module({
  imports: [
    // The producer is itself a client of the consumer: it publishes the
    // "book.bought" event over TCP. This is the edge that becomes RabbitMQ.
    ClientsModule.register([
      {
        name: CONSUMER_SERVICE,
        transport: Transport.TCP,
        options: { host: TCP_HOST, port: TCP_PORTS.CONSUMER },
      },
    ]),
  ],
  controllers: [ProducerController],
  providers: [ProducerService],
})
export class ProducerModule {}
