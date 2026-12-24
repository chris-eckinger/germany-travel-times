// Trial "slide": on a touch screen, rest a finger on the map for a moment, then slide it: the box with the time follows the finger, as it follows a
// mouse, and the map stands still. Letting go ends it and chooses nothing. A tap, a swipe and a pinch stay what they are.
// box: the element the events come from. isWanted(): whether the trial is on. onPoint(x, y): pixels within the box. onEnd().
const REST_MILLISECONDS = 350, STEADY_PIXELS = 10;
export function followRestingFinger(box, { isWanted, onPoint, onEnd }) {
  let timer = 0, start = null, isReading = false;
  const show = (finger) => { const edge = box.getBoundingClientRect(); onPoint(finger.clientX - edge.left, finger.clientY - edge.top); };
  const end = () => { clearTimeout(timer); start = null; if (isReading) { isReading = false; onEnd(); } };
  const take = (event) => { event.preventDefault(); event.stopPropagation(); };
  box.addEventListener("touchstart", (event) => {
    end();
    if (!isWanted() || event.touches.length > 1 || !event.target.closest(".maplibregl-canvas-container")) return;
    start = event.touches[0];
    timer = setTimeout(() => { isReading = true; show(start); }, REST_MILLISECONDS);
  }, { capture: true, passive: true });
  box.addEventListener("touchmove", (event) => {
    if (!start) return;
    const finger = event.touches[0];
    if (isReading && event.touches.length === 1) { take(event); show(finger); return; }                        // the map does not see it, so it stands still
    if (event.touches.length > 1 || Math.hypot(finger.clientX - start.clientX, finger.clientY - start.clientY) > STEADY_PIXELS) end();
  }, { capture: true, passive: false });
  box.addEventListener("touchend", (event) => { if (isReading) event.preventDefault(); end(); }, { capture: true, passive: false });   // no click follows
  box.addEventListener("touchcancel", end, { capture: true, passive: true });
  box.addEventListener("contextmenu", (event) => { if (start || isReading) event.preventDefault(); }, { capture: true });
}
