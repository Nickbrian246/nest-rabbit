import {
  BookBoughtEvent,
  BOOK_BOUGHT_CONTENT_TYPE,
  BOOK_BOUGHT_TYPE,
  decodeBookBought,
  encodeBookBought,
} from '@app/common';

describe('BookBought protobuf codec', () => {
  const event: BookBoughtEvent = {
    bookId: 'bk-001',
    title: 'RabbitMQ in Depth',
    quantity: 2,
    buyerId: 'usr-42',
    boughtAt: '2026-07-05T12:00:00.000Z',
  };

  it('round-trips an event through encode/decode without loss', () => {
    const buffer = encodeBookBought(event);
    const decoded = decodeBookBought(buffer);
    expect(decoded).toEqual(event);
  });

  it('produces a non-empty Buffer (the AMQP content body)', () => {
    const buffer = encodeBookBought(event);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it('is more compact on the wire than JSON', () => {
    const protoSize = encodeBookBought(event).length;
    const jsonSize = Buffer.byteLength(JSON.stringify(event));
    // Not just an assertion — log the real saving for visibility.
    // eslint-disable-next-line no-console
    console.log(`protobuf=${protoSize}B  json=${jsonSize}B`);
    expect(protoSize).toBeLessThan(jsonSize);
  });

  it('rejects a structurally invalid payload before publishing', () => {
    const bad = { ...event, quantity: 'two' } as unknown as BookBoughtEvent;
    expect(() => encodeBookBought(bad)).toThrow(/Invalid BookBought/);
  });

  it('decodes bytes coming from a fresh encode (broker round-trip shape)', () => {
    // Simulate what the consumer receives: a raw Buffer off the wire.
    const onTheWire: Buffer = Buffer.from(encodeBookBought(event));
    const decoded = decodeBookBought(onTheWire);
    expect(decoded.bookId).toBe(event.bookId);
    expect(decoded.quantity).toBe(event.quantity);
  });

  it('exposes the AMQP contract metadata (content-type + type)', () => {
    expect(BOOK_BOUGHT_CONTENT_TYPE).toBe('application/x-protobuf');
    expect(BOOK_BOUGHT_TYPE).toBe('BookBought');
  });
});
