import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { TCP_HOST, TCP_PORTS } from '@app/common';
import { ProducerModule } from './producer.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    ProducerModule,
    {
      transport: Transport.TCP,
      options: { host: TCP_HOST, port: TCP_PORTS.PRODUCER },
    },
  );
  await app.listen();
  Logger.log(`Producer (TCP) listening on ${TCP_PORTS.PRODUCER}`, 'Bootstrap');
}
bootstrap();
