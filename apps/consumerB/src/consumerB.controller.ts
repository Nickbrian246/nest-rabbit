import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { BINDING_KEYS } from '@app/common';
import { ConsumerBService } from './consumerB.service';

@Controller()
export class ConsumerBController {
  private readonly logger = new Logger(ConsumerBController.name);

  constructor(private readonly consumerBService: ConsumerBService) {}

  // Binds the "sales" queue to books_ex with binding key "*.bought" (anything
  // ending in ".bought"). A publish with routing key "book.bought" matches this
  // too, so the SAME message the other consumer gets is ALSO copied here — this
  // is the topic fan-out. Same manual ack policy as the other consumer.
  @EventPattern(BINDING_KEYS.BOUGHT)
  async handleSales(@Payload() payload: string, @Ctx() context: RmqContext) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    try {
      // await so the ack happens only AFTER processing (the 5s) completes —
      // this is what makes prefetch=1 hold the next delivery until we ack.
      await this.consumerBService.processSales(payload);
      // Re-publish to notifications_ex BEFORE acking. Order matters: publish is
      // publisher-confirmed, so if it fails we throw and nack -> the broker
      // redelivers (at-least-once, never lose a notification). Acking first
      // would risk losing it if the publish then failed. The trade-off is
      // possible duplicates on redelivery, which the notifications consumer must
      // handle idempotently.
      await this.consumerBService.publishNotification(payload);
      channel.ack(originalMsg);
    } catch (err) {
      this.logger.error(`Failed to process "${BINDING_KEYS.BOUGHT}": ${err}`);
      channel.nack(originalMsg, false, false);
    }
  }
}
