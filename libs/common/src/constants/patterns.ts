/**
 * Message / event patterns exchanged between the apps.
 *
 * BUY    -> request/response : gateway asks the producer to buy a book.
 * BOUGHT -> event (fire&forget): producer publishes that a book was bought,
 *           the consumer reacts to it. This is the bit that will move onto
 *           RabbitMQ later.
 */
export const BOOK_PATTERNS = {
  BUY: 'book.buy',
  BOUGHT: 'book.bought',
} as const;
