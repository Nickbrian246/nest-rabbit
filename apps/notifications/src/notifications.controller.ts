import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { BINDING_KEYS } from '@app/common';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  // Binds "notificaciones" to notifications_ex with binding key "notification.#".
  // Matches the routing key consumerB re-publishes (NOTIFICATION_PATTERNS.
  // BOOK_BOUGHT = "notification.book_bought"). Same manual ack policy as the
  // book consumers: ack removes it, nack(false,false) drops a poison message.
  @EventPattern(BINDING_KEYS.NOTIFICATIONS)
  async handleNotification(
    @Payload() payload: string,
    @Ctx() context: RmqContext,
  ) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    try {
      await this.notificationsService.sendNotification(payload);
      channel.ack(originalMsg);
    } catch (err) {
      this.logger.error(
        `Failed to process "${BINDING_KEYS.NOTIFICATIONS}": ${err}`,
      );
      channel.nack(originalMsg, false, false);
    }
  }
}
