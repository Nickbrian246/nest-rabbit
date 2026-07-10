/**
 * Injection tokens for the microservice clients (ClientProxy).
 * Used with @Inject(...) to grab the right TCP client.
 */
export const PRODUCER_SERVICE = 'PRODUCER_SERVICE';
export const CONSUMER_SERVICE = 'CONSUMER_SERVICE';
// Client consumerB uses to re-publish onto notifications_ex after it finishes
// processing a "book.bought" (the consume-then-publish / re-publish hop).
export const NOTIFICATIONS_SERVICE = 'NOTIFICATIONS_SERVICE';
