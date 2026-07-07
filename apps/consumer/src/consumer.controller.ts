import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { BINDING_KEYS } from '@app/common';
import { ConsumerService } from './consumer.service';

@Controller()
export class ConsumerController {
  private readonly logger = new Logger(ConsumerController.name);

  constructor(private readonly consumerService: ConsumerService) {}

  // Binds book_queue to books_ex with binding key "book.#" (the whole "book"
  // family). A publish with routing key "book.bought" matches this. noAck is
  // false, so we ack/nack by hand: ack removes it, nack(false,false) drops a
  // bad message.
  @EventPattern(BINDING_KEYS.BOOKS)
  handleBookBought(@Payload() payload: string, @Ctx() context: RmqContext) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    try {
      this.consumerService.processBookBought(payload);
      channel.ack(originalMsg);
    } catch (err) {
      this.logger.error(`Failed to process "${BINDING_KEYS.BOOKS}": ${err}`);
      channel.nack(originalMsg, false, false);
    }
  }
}
