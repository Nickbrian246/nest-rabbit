import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookBoughtEvent, Purchase } from '@app/common';

@Injectable()
export class ConsumerService {
  private readonly logger = new Logger(ConsumerService.name);

  constructor(
    @InjectRepository(Purchase)
    private readonly purchaseRepo: Repository<Purchase>,
  ) {}

  /**
   * Persist the processed purchase and return the saved row, so the caller
   * (producer -> gateway -> HTTP) can check what was actually stored.
   */
  async processBookBought(event: BookBoughtEvent): Promise<Purchase> {
    const purchase = this.purchaseRepo.create({
      bookId: event.bookId,
      title: event.title,
      quantity: event.quantity,
      buyerId: event.buyerId,
      boughtAt: new Date(event.boughtAt),
    });

    const saved = await this.purchaseRepo.save(purchase);

    this.logger.log(
      `Saved purchase ${saved.id}: "${event.title}" x${event.quantity} by ${event.buyerId}`,
    );

    return saved;
  }
}
