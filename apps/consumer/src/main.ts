import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { TCP_HOST, TCP_PORTS } from '@app/common';
import { ConsumerModule } from './consumer.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    ConsumerModule,
    {
      transport: Transport.TCP,
      options: { host: TCP_HOST, port: TCP_PORTS.CONSUMER },
    },
  );
  await app.listen();
  Logger.log(`Consumer (TCP) listening on ${TCP_PORTS.CONSUMER}`, 'Bootstrap');
}
bootstrap();
