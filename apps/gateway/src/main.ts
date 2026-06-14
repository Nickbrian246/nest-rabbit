import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { HTTP_PORTS } from '@app/common';
import { GatewayModule } from './gateway.module';

async function bootstrap() {
  const app = await NestFactory.create(GatewayModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const port = process.env.PORT ?? HTTP_PORTS.GATEWAY;
  await app.listen(port);
  Logger.log(`Gateway (HTTP) listening on ${port}`, 'Bootstrap');
}
bootstrap();
