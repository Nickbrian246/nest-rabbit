import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { BOOK_PATTERNS, BookBoughtEvent } from '@app/common';
import { ConsumerService } from './consumer.service';

@Controller()
export class ConsumerController {
  private readonly logger = new Logger(ConsumerController.name);

  constructor(private readonly consumerService: ConsumerService) {}

  // Consumes the "book.bought" event. NestJS binds book_queue to the exchange
  // using this pattern as the binding key. noAck is false, so we ack/nack by
  // hand: ack removes it from the queue, nack(false,false) drops a bad message.
  @EventPattern(BOOK_PATTERNS.BOUGHT)
  handleBookBought(
    @Payload() event: BookBoughtEvent,
    @Ctx() context: RmqContext,
  ) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();

    try {
      this.consumerService.processBookBought(event);
      channel.ack(originalMsg);
    } catch (err) {
      this.logger.error(`Failed to process "${BOOK_PATTERNS.BOUGHT}": ${err}`);
      channel.nack(originalMsg, false, false);
    }
  }
}
