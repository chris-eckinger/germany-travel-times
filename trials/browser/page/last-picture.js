// Trial: keeps the picture last shown (one colour number per tile, deflated) so that a return visit can paint it as soon as the tiles are there, while
// the stored hourly values, which are far larger, are still being read. The name says everything the picture depends on: another name, no picture.
const STORE = "germany-travel-times-last-picture", address = () => new URL("last-picture", location.href).href;
const through = async (body, stream) => new Uint8Array(await new Response(body.pipeThrough(stream)).arrayBuffer());
let timer = 0, savedAs = "";
export async function readLastPicture() {
  try { const kept = await (await caches.open(STORE)).match(address()); if (!kept) return null; const name = decodeURIComponent(kept.headers.get("x-name")); savedAs = name; return { name, numbers: await through(kept.body, new DecompressionStream("deflate-raw")) }; } catch { return null; }
}
// numbers() is asked for only when the page has been quiet for a second and the name is a new one.
export function keepLastPicture(name, numbers) {
  clearTimeout(timer); if (name === savedAs) return;
  timer = setTimeout(async () => { try { const packed = await through(new Blob([numbers()]).stream(), new CompressionStream("deflate-raw")); await (await caches.open(STORE)).put(address(), new Response(packed, { headers: { "x-name": encodeURIComponent(name) } })); savedAs = name; } catch { /* the next visit waits as before */ } }, 1000);
}
