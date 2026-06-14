/**
 * Where each app lives. Kept in one place so the clients and the
 * microservices agree on the same ports. Overridable via env vars later.
 */
export const HTTP_PORTS = {
  GATEWAY: 3000,
} as const;

export const TCP_PORTS = {
  PRODUCER: 3001,
  CONSUMER: 3002,
} as const;

export const TCP_HOST = '127.0.0.1';
