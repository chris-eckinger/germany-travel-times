// Background workers only for the result store (storage.js): they pack what is to be kept and write it into the browser's
// Cache storage, and read it back, so that the page itself stays free for the map while that happens. Packing one
// place's result in the compact layout takes about five seconds, the sums of a list about three; unpacking about one.
// The page runs a few of these side by side.
//
// Messages in:   { call, type: "write", cacheName, address, parts }       parts: typed arrays or buffers, one after the other
//                { call, type: "write", cacheName, address, sums }        sums: what encodeSums of compact.js takes
//                { call, type: "write", cacheName, address, single, tileCount, options }    single: one place's minutes; options: for encodeSingle
//                { call, type: "read", cacheName, address, single }       single: true when the file holds one place's result
// Messages out:  { call, bytes }                                          written: the size of the stored file
//                { call, buffer }                                         read: the unpacked bytes (a single result: its minutes), or null when the file is gone or damaged
//                { call, failed: true }
import { encodeSums, encodeSingle, decodeSingle } from "./compact.js?v=60c231d68f";
import { release } from "./data.js?v=60c231d68f";

const throughStream = async (parts, stream) => new Response(new Blob(parts).stream().pipeThrough(stream)).arrayBuffer();

// One message after the other: packing would otherwise begin while a reading before it waits for its file, and hold that up until it ends.
let earlier = Promise.resolve();
self.onmessage = (event) => { earlier = earlier.then(() => handle(event.data)); };
async function handle(message) {
  try {
    const cache = await caches.open(message.cacheName);
    if (message.type === "write") {
      const parts = message.sums ? [await encodeSums(message.sums, false)] : message.single ? [await encodeSingle(message.single, message.tileCount, message.options, false, true)] : message.parts;
      const packed = await throughStream(parts, new CompressionStream("deflate-raw"));
      release(...parts.filter(ArrayBuffer.isView));
      await cache.put(message.address, new Response(packed, { headers: { "content-type": "application/octet-stream" } }));
      self.postMessage({ call: message.call, bytes: packed.byteLength });
    } else if (message.type === "read") {
      const kept = await cache.match(message.address);
      let buffer = kept ? await throughStream([await kept.blob()], new DecompressionStream("deflate-raw")) : null;
      if (buffer && message.single) { const minutes = await decodeSingle(buffer, false); release(new Uint8Array(buffer)); buffer = minutes ? minutes.buffer : null; }
      self.postMessage({ call: message.call, buffer }, buffer ? [buffer] : []);
    }
  } catch (error) { self.postMessage({ call: message.call, failed: true }); }
}
