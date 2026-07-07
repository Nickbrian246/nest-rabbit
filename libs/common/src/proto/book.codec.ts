import * as protobuf from 'protobufjs';
import { BookBoughtEvent } from '../interfaces';

/**
 * AMQP basic.properties we stamp on every book.bought publish.
 *
 * We publish through NestJS `emit()`, whose body is ALWAYS the JSON envelope
 * `{ pattern, data }` — so content-type is honestly application/json. The
 * protobuf lives INSIDE `data` (base64), and that fact is documented with a
 * header, not by lying in content-type.
 *
 *   - content-type: application/json  → the message body really is JSON.
 *   - type:         BookBought        → WHICH schema/contract `data` conforms to.
 *                   Bump (BookBought.v2) on an incompatible change so the
 *                   consumer can pick the right decoder for old vs new messages.
 *   - x-payload-encoding header: how to read `data` once you JSON.parse the body.
 */
export const BOOK_BOUGHT_CONTENT_TYPE = 'application/json';
export const BOOK_BOUGHT_TYPE = 'BookBought';
export const BOOK_BOUGHT_PAYLOAD_ENCODING = 'protobuf+base64';

/**
 * The BookBought schema, inlined as a string.
 *
 * We parse this at runtime instead of loadSync()'ing book.proto from disk: the
 * compiled code lives in dist/ where the .proto is NOT present unless copied as
 * a build asset (fragile in a monorepo — this is what caused the ENOENT).
 * Inlining makes encode/decode work identically in dev, in dist/, and in any
 * deploy, with nothing to ship or copy.
 *
 * book.proto (next to this file) is the human-readable copy of THIS SAME
 * contract — keep the two in sync; this string is what the code actually uses.
 */
const BOOK_PROTO = `
  syntax = "proto3";
  package book;
  message BookBought {
    string bookId = 1;
    string title = 2;
    uint32 quantity = 3;
    string buyerId = 4;
    string boughtAt = 5; // ISO-8601 timestamp
  }
`;

// Parsed lazily and memoized: importing @app/common must NOT force the parse.
// The schema is only compiled the first time we actually encode/decode.
let bookBoughtType: protobuf.Type | undefined;
function getBookBoughtType(): protobuf.Type {
  if (!bookBoughtType) {
    const root = protobuf.parse(BOOK_PROTO).root;
    bookBoughtType = root.lookupType('book.BookBought');
  }
  return bookBoughtType;
}

/**
 * Serialize a BookBoughtEvent into the protobuf wire format (the AMQP content
 * body). `verify` runs first so a structurally invalid payload fails HERE, at
 * the producer, instead of publishing garbage the consumer can't decode.
 */
export function encodeBookBought(event: BookBoughtEvent): Buffer {
  const type = getBookBoughtType();
  const err = type.verify(event);
  if (err) {
    throw new Error(`Invalid BookBought payload: ${err}`);
  }
  const message = type.create(event);
  return Buffer.from(type.encode(message).finish());
}

/**
 * Decode the protobuf wire bytes back into a BookBoughtEvent. `defaults: true`
 * guarantees every field is present (proto3 omits zero-values on the wire).
 */
export function decodeBookBought(buffer: Buffer): BookBoughtEvent {
  const type = getBookBoughtType();
  const decoded = type.decode(buffer);
  return type.toObject(decoded, { defaults: true }) as unknown as BookBoughtEvent;
}
