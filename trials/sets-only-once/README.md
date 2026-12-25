# An additional set is added only once

`sets-only-once.patch` changes one function, `joinSets` in `web/regionsets.js`. Made for claude/redesign-trial 0a30b60b; applies to c39210e2 as well.

**What happened.** A tile worker could add an additional set to its index twice. `sureworker.js` holds messages back until the worker runs, and "start" carries the page's own index. If the description of the set arrives first, the page has already added the set to that index; the worker gets it finished, then the message "sets", and adds it again. By the code, workers begun again by `startAgain` always do. Tiles near the set then name stations for which no times were sent, and the engine reads beyond its lists.

**What it did.** WebKit 2.52.6: "Arrive by" stopped with "Out of bounds memory access" (direction "to", 3 of 3 rounds). Chromium, with the workers made 4 seconds late: at Paris, "Leave at", 4 tiles of 334,248 one minute too short in the direction "from", none in the direction "to"; "Arrive by" crashed the page 4 times out of 4. At Mainz no wrong tile in 4 comparisons.

**The repair.** The index carries a mark once the sets are in it. The mark travels with the index.

**Tested with the repair.** WebKit: 4 of 4 rounds to the end, no station outside the lists. Chromium with late workers: every compared value like that of workers in time. `node trials/sets-only-once/check.mjs <folder with web/>` checks the function alone.

**Not tested.** Real Safari on a Mac or iPhone, Firefox, lists of places, `startAgain` in the browser, and how often it happens to visitors.
