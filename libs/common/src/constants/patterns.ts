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

/**
 * Pattern consumerB uses when it RE-PUBLISHES onto notifications_ex after it
 * finishes digesting a "book.bought". This is the routing key on the SECOND
 * hop (books_ex -> consumerB -> notifications_ex), kept literal like BOUGHT;
 * the wildcard lives in BINDING_KEYS.NOTIFICATIONS on the consuming side.
 */
export const NOTIFICATION_PATTERNS = {
  BOOK_BOUGHT: 'notification.book_bought',
} as const;

/**
 * Binding keys (topic wildcards) each consumer uses to subscribe on books_ex.
 * NestJS uses the @EventPattern value as the AMQP binding key, so the wildcards
 * live HERE, in the binding key — NEVER in the publish routing key (that stays
 * literal, e.g. BOOK_PATTERNS.BOUGHT = "book.bought").
 *
 *   BOOKS  ("book.#")   -> consumer  : the whole "book" family (# = 0+ segments)
 *   BOUGHT ("*.bought") -> consumerB : anything ending in ".bought" (* = 1 segment)
 *
 * A publish with routing key "book.bought" matches BOTH, so the SAME message is
 * copied to book_queue AND sales — one emit, two queues, exchange fans it out.
 */
export const BINDING_KEYS = {
  BOOKS: 'book.#',
  BOUGHT: '*.bought',
  // The notifications app binds "notificaciones" to notifications_ex with this
  // key. It matches NOTIFICATION_PATTERNS.BOOK_BOUGHT ("notification.book_bought")
  // that consumerB re-publishes.
  NOTIFICATIONS: 'notification.#',
} as const;
