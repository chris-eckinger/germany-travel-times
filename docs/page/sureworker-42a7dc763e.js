// A worker that is sure to begin, or says that it can't. The browser tells nothing when the program of a worker never arrives, and an error can come
// before anybody has asked anything; the page would wait for its answers for good. So every worker says { isHere: true } once its program runs, and what
// is sent to it waits until then. If it does not come in time, or loading fails, the worker is started again; after the last try onerror is called.
// A new try has an address of its own: for the same one the browser would wait about 20 seconds for the first request (seen in Chromium). The next worker of the same kind begins with the address that worked.
// To the outside it is like a Worker: postMessage, terminate, onmessage, onerror.
const WAITS = [8000, 15000, 25000], PAUSE = 500, lostOnes = new Map();         // address -> how many requests for it were lost so far
export function startSurely(address) {
  let worker = null, isHere = false, isOver = false, attempt = 0, timer = 0, held = [];
  const own = {
    onmessage: null, onerror: null,
    postMessage(message, buffers = []) { if (isHere) worker.postMessage(message, buffers); else if (!isOver) held.push([message, buffers]); },
    terminate() { isOver = true; clearTimeout(timer); held = []; worker.terminate(); },
  };
  const again = (reason) => {
    clearTimeout(timer); worker.terminate(); lostOnes.set(String(address), (lostOnes.get(String(address)) || 0) + 1);
    if (attempt < WAITS.length) { timer = setTimeout(begin, PAUSE); return; }
    isOver = true; held = []; if (own.onerror) own.onerror({ message: reason });
  };
  const begin = () => {
    const place = new URL(address), lost = lostOnes.get(String(address)); if (lost) place.searchParams.set("again", lost);
    const mine = worker = new Worker(place, { type: "module" }), isOld = () => isOver || mine !== worker; timer = setTimeout(() => again("a part of the program did not load"), WAITS[attempt++]);
    mine.onmessage = (event) => {
      if (isOld()) return;
      if (!event.data || !event.data.isHere) { if (own.onmessage) own.onmessage(event); return; }
      isHere = true; clearTimeout(timer); const waiting = held; held = []; for (const [message, buffers] of waiting) worker.postMessage(message, buffers);
    };
    mine.onerror = (event) => { if (isOld()) return; if (isHere) { if (own.onerror) own.onerror(event); } else again(event.message || "a part of the program did not load"); };
  };
  begin(); return own;
}
