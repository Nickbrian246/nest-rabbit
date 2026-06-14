export interface BookInfo {
  id: string;
  title: string;
  author: string;
  price: number;
}

/**
 * Payload the producer publishes and the consumer processes.
 */
export interface BookBoughtEvent {
  bookId: string;
  title: string;
  quantity: number;
  buyerId: string;
  boughtAt: string;
}
