import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { BOOK_PATTERNS, BuyBookDto, PRODUCER_SERVICE } from '@app/common';

@Injectable()
export class GatewayService {
  constructor(
    @Inject(PRODUCER_SERVICE) private readonly producerClient: ClientProxy,
  ) {}

  /**
   * Request/response: forward the buy request to the producer over TCP
   * and return whatever the producer answers back to the HTTP caller.
   */
  buyBook(buyBookDto: BuyBookDto) {
    return this.producerClient.send(BOOK_PATTERNS.BUY, buyBookDto);
  }
}
