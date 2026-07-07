import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ClientProxy,
  RmqRecordBuilder,
  RpcException,
} from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  BOOK_BOUGHT_CONTENT_TYPE,
  BOOK_BOUGHT_PAYLOAD_ENCODING,
  BOOK_BOUGHT_TYPE,
  BOOK_PATTERNS,
  BookBoughtEvent,
  BuyBookDto,
  CONSUMER_SERVICE,
  encodeBookBought,
} from '@app/common';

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
    // Map the request DTO to the domain event, then protobuf-encode it. verify()
    // inside encodeBookBought() throws HERE on a bad payload, before publishing.
    const event: BookBoughtEvent = {
      bookId: buyBookDto.bookId,
      title: buyBookDto.title,
      quantity: buyBookDto.quantity,
      buyerId: buyBookDto.buyerId,
      boughtAt: new Date().toISOString(),
    };
    // NestJS JSON.stringifies the emit payload, so send the protobuf bytes as
    // base64 (survives JSON intact); the consumer decodes it back.
    const payload = encodeBookBought(event).toString('base64');

    // Wrap the payload in an RmqRecord so we can stamp AMQP basic.properties.
    // RabbitMQ never sets these itself — they are only present if we send them.
    // The body emit() produces is the JSON envelope, so:
    //   content-type: application/json  (honest — the body really is JSON)
    //   type:         BookBought        (which schema `data` conforms to)
    //   x-payload-encoding header:       how `data` is encoded (protobuf+base64)
    //   persistent:   write to disk (deliveryMode 2) for durability
    const record = new RmqRecordBuilder(payload)
      .setOptions({
        contentType: BOOK_BOUGHT_CONTENT_TYPE,
        type: BOOK_BOUGHT_TYPE,
        headers: { 'x-payload-encoding': BOOK_BOUGHT_PAYLOAD_ENCODING },
        persistent: true,
      })
      .build();

    try {
      await firstValueFrom(this.client.emit(BOOK_PATTERNS.BOUGHT, record));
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
