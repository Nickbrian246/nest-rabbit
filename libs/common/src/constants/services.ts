/**
 * Injection tokens for the microservice clients (ClientProxy).
 * Used with @Inject(...) to grab the right TCP client.
 */
export const PRODUCER_SERVICE = 'PRODUCER_SERVICE';
export const CONSUMER_SERVICE = 'CONSUMER_SERVICE';
