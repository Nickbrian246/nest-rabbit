import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { BOOK_PATTERNS, BuyBookDto } from '@app/common';
import { ProducerService } from './producer.service';

@Controller()
export class ProducerController {
  constructor(private readonly producerService: ProducerService) {}

  // Handles the request/response message coming from the gateway.
  @MessagePattern(BOOK_PATTERNS.BUY)
  buyBook(@Payload() buyBookDto: BuyBookDto) {
    return this.producerService.sendBookBought(buyBookDto);
  }
}
