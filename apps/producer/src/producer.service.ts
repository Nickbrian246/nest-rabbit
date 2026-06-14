import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  BOOK_PATTERNS,
  BookBoughtEvent,
  BuyBookDto,
  CONSUMER_SERVICE,
  Purchase,
} from '@app/common';

@Injectable()
export class ProducerService {
  private readonly logger = new Logger(ProducerService.name);

  constructor(
    @Inject(CONSUMER_SERVICE) private readonly consumerClient: ClientProxy,
  ) {}

  /**
   * Builds the "book.bought" message and SENDS it to the consumer
   * (request/response — was emit/fire-and-forget), then waits for the saved
   * purchase and hands it back to the gateway so the result can be checked.
   */
  async sendBookBought(buyBookDto: BuyBookDto) {
    const event: BookBoughtEvent = {
      bookId: buyBookDto.bookId,
      title: buyBookDto.title,
      quantity: buyBookDto.quantity,
      buyerId: buyBookDto.buyerId,
      boughtAt: new Date().toISOString(),
    };

    this.logger.log(`Sending "${BOOK_PATTERNS.BOUGHT}" for "${event.title}"`);
    // send() returns an Observable; firstValueFrom awaits the single reply.
    const purchase = await firstValueFrom(
      this.consumerClient.send<Purchase>(BOOK_PATTERNS.BOUGHT, event),
    );

    return { status: 'processed', purchase };
  }
}
