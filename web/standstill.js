// The last safety net of the map: notices when a calculation is open and nobody works on it any more, whatever the cause.
// isOpen(): something is still to come. ask(): one promise per worker, of whether it is busy or loading; a worker in the middle of a calculation
// does not answer, and that counts as busy, but not for good: when nothing at all has been heard for LONGEST_WORK, it has stopped without a word.
// So a slow device or a slow line does not look like a standstill. onStandstill(): starts the open work again.
const LOOK_EVERY = 2000, SILENT_FOR = 12000, ANSWER_WITHIN = 1500, LONGEST_WORK = 90000;
export function watchForStandstill({ isOpen, ask, onStandstill }) {
  let heardAt = performance.now(), idleRounds = 0, isAsking = false;
  const heard = () => { heardAt = performance.now(); idleRounds = 0; };
  document.addEventListener("visibilitychange", heard);
  setInterval(async () => {
    if (document.hidden || !isOpen()) { heard(); return; }
    if (isAsking || performance.now() - heardAt < SILENT_FOR) return;
    isAsking = true; const since = heardAt;
    const areBusy = await Promise.race([Promise.all(ask()).then((answers) => answers.some(Boolean), () => true), new Promise((resolve) => setTimeout(resolve, ANSWER_WITHIN, "no answer"))]);
    isAsking = false; if (heardAt !== since || !isOpen()) return;
    if (areBusy === true || areBusy && performance.now() - heardAt < LONGEST_WORK) { idleRounds = 0; return; }
    if (++idleRounds < 3) return;                              // three times in a row: between two steps of its work a worker can look idle for a moment
    heard(); onStandstill();
  }, LOOK_EVERY);
  return { heard };
}
