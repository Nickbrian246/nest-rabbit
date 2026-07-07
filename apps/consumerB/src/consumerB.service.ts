import { Injectable, Logger } from '@nestjs/common';
import { BINDING_KEYS, BookBoughtEvent, decodeBookBought, encodeBookBought } from '@app/common';

@Injectable()
export class ConsumerBService {
  private readonly logger = new Logger(ConsumerBService.name);

  // For now we only observe topic routing, not the payload itself: log that the
  // "sales" queue received a message and echo the raw payload as-is.
  processSales(payload: string) {
    const event: BookBoughtEvent = decodeBookBought(
          Buffer.from(payload, 'base64'),
        );
        console.log(event);
  }
}
