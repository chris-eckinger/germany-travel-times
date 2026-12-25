# Clock times on the card

Under each place on the card stand the times of the trip that counts for the chosen hours: "15:15 → 17:54 · 2 h 39". Off by default.

- On: `docs/trial/index.html#trials=1&newdesign=on&times=on`. It needs the trip picker (trial "when" or the new design).
- "Leave at": the first trip that leaves from the start of the range. "Arrive by": the latest that is there before its end. A tap shows up to three more. More than three hours: only "Choose an hour to see departure times."
- The times are door to door, by the clock of the place where they happen, with "next day" or "the day before". The larger number in the row stays the average, which also counts the wait.
- They come from the search the map has already made (`tripsAt` in `web/regionmap.js`), after the average.
- Long lists (more than 12 places, on phones more than 6) have none: the map keeps no single trips for them.
- Code: `web/cardtimes.js`. Check: `node checks/site/clock_times_check.js docs trial/ laptop|phone`; it works out the page's hourly average again from the same trips.
