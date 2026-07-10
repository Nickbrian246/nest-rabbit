import { Injectable, Logger } from '@nestjs/common';
import { BookBoughtEvent, decodeBookBought } from '@app/common';

@Injectable()
export class ConsumerService {
  private readonly logger = new Logger(ConsumerService.name);

  // Receives the base64 the producer published, decodes the protobuf bytes back
  // into the domain event, then processes it. Simulates 5s of slow work so the
  // prefetch=1 behaviour is observable: the controller only acks AFTER this
  // resolves, so the broker won't deliver the next message until then.
  async processBookBought(payload: string) {
    const event: BookBoughtEvent = decodeBookBought(
      Buffer.from(payload, 'base64'),
    );
    this.logger.log(`Processing book "${event.title}" — waiting 5s...`);
    await new Promise((resolve) => setTimeout(resolve, 5000));
    this.logger.log(`Done with "${event.title}" — will ack now`);
    console.log(event);
  }
}
