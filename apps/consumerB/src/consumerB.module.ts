import { Module } from '@nestjs/common';
import { ConsumerBController } from './consumerB.controller';
import { ConsumerBService } from './consumerB.service';

@Module({
  controllers: [ConsumerBController],
  providers: [ConsumerBService],
})
export class ConsumerBModule {}
