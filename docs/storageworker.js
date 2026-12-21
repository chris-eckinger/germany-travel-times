// A second background worker, only for the result store (storage.js): it packs what is to be kept and writes it into the
// browser's Cache storage, and reads it back, so that the page itself stays free for the map while that happens.
// Packing one result takes about a second, the sums of a list about three.
//
// Messages in:   { call, type: "write", cacheName, address, parts }       parts: typed arrays or buffers, one after the other
//                { call, type: "write", cacheName, address, sums }        sums: what encodeSums of compact.js takes
//                { call, type: "read", cacheName, address }
// Messages out:  { call, bytes }                                          written: the size of the stored file
//                { call, buffer }                                         read: the unpacked bytes, or null when the file is gone
//                { call, failed: true }
import { encodeSums } from "./compact.js?v=3a6b9304c1";

const throughStream = async (parts, stream) => new Response(new Blob(parts).stream().pipeThrough(stream)).arrayBuffer();

self.onmessage = async (event) => {
  const message = event.data;
  try {
    const cache = await caches.open(message.cacheName);
    if (message.type === "write") {
      const parts = message.sums ? [await encodeSums(message.sums, false)] : message.parts;
      const packed = await throughStream(parts, new CompressionStream("deflate-raw"));
      await cache.put(message.address, new Response(packed, { headers: { "content-type": "application/octet-stream" } }));
      self.postMessage({ call: message.call, bytes: packed.byteLength });
    } else if (message.type === "read") {
      const kept = await cache.match(message.address);
      const buffer = kept ? await throughStream([await kept.blob()], new DecompressionStream("deflate-raw")) : null;
      self.postMessage({ call: message.call, buffer }, buffer ? [buffer] : []);
    }
  } catch (error) { self.postMessage({ call: message.call, failed: true }); }
};
