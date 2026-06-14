import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { BOOK_PATTERNS, BookBoughtEvent } from '@app/common';
import { ConsumerService } from './consumer.service';

@Controller()
export class ConsumerController {
  constructor(private readonly consumerService: ConsumerService) {}

  // Request/response now (was @EventPattern). The return value is sent back
  // to the producer so the result can be checked all the way up the chain.
  @MessagePattern(BOOK_PATTERNS.BOUGHT)
  handleBookBought(@Payload() event: BookBoughtEvent) {
    return this.consumerService.processBookBought(event);
  }
}
