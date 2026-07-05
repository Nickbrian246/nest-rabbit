import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { BOOK_PATTERNS, BuyBookDto, CONSUMER_SERVICE } from '@app/common';

@Injectable()
export class ProducerService {
  private readonly logger = new Logger(ProducerService.name);

  constructor(
    @Inject(CONSUMER_SERVICE) private readonly client: ClientProxy,
  ) {}

  /**
   * Publishes the "book.bought" event to the consumer. Over
   * amqp-connection-manager, emit() resolves only after the broker
   * publisher-confirms the (persistent) message, i.e. it is safely stored.
   */
  async buyBook(buyBookDto: BuyBookDto) {
    try {
      await firstValueFrom(this.client.emit(BOOK_PATTERNS.BOUGHT, buyBookDto));
      this.logger.log(
        `Published "${BOOK_PATTERNS.BOUGHT}" for "${buyBookDto.title}"`,
      );
      return { status: 'queued' };
    } catch (err) {
      this.logger.error(
        `Broker did NOT confirm "${BOOK_PATTERNS.BOUGHT}": ${err}`,
      );
      throw new RpcException('Message was not confirmed by the broker');
    }
  }
}
