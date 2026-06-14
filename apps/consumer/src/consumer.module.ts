import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseModule, Purchase } from '@app/common';
import { ConsumerController } from './consumer.controller';
import { ConsumerService } from './consumer.service';

@Module({
  imports: [
    // Opens the MySQL connection (credentials from .env).
    DatabaseModule,
    // Exposes the Purchase repository to this module.
    TypeOrmModule.forFeature([Purchase]),
  ],
  controllers: [ConsumerController],
  providers: [ConsumerService],
})
export class ConsumerModule {}
