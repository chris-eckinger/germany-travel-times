// Whether a worker gets on, for standstill.js. That it answers a question does not mean that it is idle: between two of many short steps it can
// answer, too. So it is idle only when it has finished no step since the last question and has none open, other than one that takes suspiciously long.
const LONGEST_STEP = 20000, open = new Set(); let steps = 0, told = 0;
export async function asStep(work) { const one = { began: performance.now() }; open.add(one); try { return await work(); } finally { open.delete(one); steps++; } }
export function isGettingOn() { const now = performance.now(), is = steps !== told || [...open].some(({ began }) => now - began < LONGEST_STEP); told = steps; return is; }
