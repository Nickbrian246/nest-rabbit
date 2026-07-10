import { Injectable, Logger } from '@nestjs/common';
import { BookBoughtEvent, decodeBookBought } from '@app/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  // Consumes what consumerB re-published onto notifications_ex. It's the SAME
  // protobuf payload the producer originally sent, so we decode it the same way.
  // In a real system this is where an email/SMS/push would go out.
  async sendNotification(payload: string) {
    const event: BookBoughtEvent = decodeBookBought(
      Buffer.from(payload, 'base64'),
    );
    this.logger.log(
      `[notify] notifying buyer "${event.buyerId}" about "${event.title}"`,
    );
    console.log(event);
  }
}
