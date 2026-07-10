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
  BookBoughtEvent,
  NOTIFICATIONS_SERVICE,
  NOTIFICATION_PATTERNS,
  decodeBookBought,
} from '@app/common';

@Injectable()
export class ConsumerBService {
  private readonly logger = new Logger(ConsumerBService.name);

  constructor(
    @Inject(NOTIFICATIONS_SERVICE) private readonly notifications: ClientProxy,
  ) {}

  // Same 5s slow-work simulation as the other consumer so prefetch=1 is
  // observable here too: the controller acks only after this resolves.
  async processSales(payload: string) {
    const event: BookBoughtEvent = decodeBookBought(
      Buffer.from(payload, 'base64'),
    );
    this.logger.log(`[sales] processing "${event.title}" — waiting 5s...`);
    await new Promise((resolve) => setTimeout(resolve, 5000));
    this.logger.log(`[sales] done with "${event.title}" — will notify now`);
    console.log(event);
  }

  /**
   * The re-publish hop: forwards the SAME protobuf payload onto notifications_ex
   * with routing key NOTIFICATION_PATTERNS.BOOK_BOUGHT. Over amqp-connection-manager
   * emit() resolves only after the broker publisher-confirms the (persistent)
   * message, so the caller can ack the "sales" delivery knowing the notification
   * is safely stored. On no-confirm it throws so the caller nacks and the broker
   * redelivers (at-least-once) instead of silently losing the notification.
   */
  async publishNotification(payload: string) {
    // Re-emit the untouched base64 protobuf bytes; the notifications consumer
    // decodes them with the same decodeBookBought(). Stamp the same AMQP
    // properties the producer used so the body stays self-describing.
    const record = new RmqRecordBuilder(payload)
      .setOptions({
        contentType: BOOK_BOUGHT_CONTENT_TYPE,
        type: BOOK_BOUGHT_TYPE,
        headers: { 'x-payload-encoding': BOOK_BOUGHT_PAYLOAD_ENCODING },
        persistent: true,
      })
      .build();

    try {
      await firstValueFrom(
        this.notifications.emit(NOTIFICATION_PATTERNS.BOOK_BOUGHT, record),
      );
      this.logger.log(
        `[sales] re-published "${NOTIFICATION_PATTERNS.BOOK_BOUGHT}"`,
      );
    } catch (err) {
      this.logger.error(
        `Broker did NOT confirm "${NOTIFICATION_PATTERNS.BOOK_BOUGHT}": ${err}`,
      );
      throw new RpcException('Notification was not confirmed by the broker');
    }
  }
}
