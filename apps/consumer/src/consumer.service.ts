import { Injectable, Logger } from '@nestjs/common';
import { BookBoughtEvent } from '@app/common';

@Injectable()
export class ConsumerService {
  private readonly logger = new Logger(ConsumerService.name);

  processBookBought(event: BookBoughtEvent) {
    this.logger.log(
      `Processed "book.bought": "${event.title}" x${event.quantity} by ${event.buyerId}`,
    );
  }
}
