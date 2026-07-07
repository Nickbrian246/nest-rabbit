import { Injectable, Logger } from '@nestjs/common';
import { BookBoughtEvent, decodeBookBought } from '@app/common';

@Injectable()
export class ConsumerService {
  private readonly logger = new Logger(ConsumerService.name);

  // Receives the base64 the producer published, decodes the protobuf bytes back
  // into the domain event, then processes it.
  processBookBought(payload: string) {

    const event: BookBoughtEvent = decodeBookBought(
      Buffer.from(payload, 'base64'),
    );
    console.log(event);
  }
}
