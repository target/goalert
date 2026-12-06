/*
 * WHATWG globals jsdom 26 leaves out.
 *
 * `react-dom/server` reads `TextEncoder`/`TextDecoder`/stream classes at module
 * scope, and esbuild-jest hoists every ESM `import` in a test file above its
 * statements - so an inline `Object.assign(globalThis, ...)` in the test runs
 * too late. Putting the backfill in its own module and importing it first is
 * the only ordering that works.
 *
 * The file is `.tsx` so esbuild-jest parses it as TypeScript; a `.ts` file is
 * transformed as plain JavaScript and chokes on the `as` casts.
 */
import * as streams from 'node:stream/web'
import { TextDecoder, TextEncoder } from 'node:util'

const globals = globalThis as unknown as Record<string, unknown>

// jsdom's window has no text/codecs constructors at all, so those always come
// from Node; anything jsdom does define is left alone.
globals.TextEncoder = TextEncoder
globals.TextDecoder = TextDecoder
globals.ReadableStream ??= streams.ReadableStream
globals.TextEncoderStream ??= streams.TextEncoderStream
globals.TextDecoderStream ??= streams.TextDecoderStream

export {}
