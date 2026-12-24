# Following single trips

The map knows when one arrives, not how. This program finds the trips behind a time: which rides, changes, walks and waits.
It stands beside the page's engine, which stays as it is, and is loaded only when somebody asks (trial `slow`, button "Where does the time go?").

- `trace.c`: searches a region as the page does, then follows a trip from ride to ride by the arrival it must reach. Nothing is stored during the search.
- `next_stop`, `take_out` in `trace.c`: for the trial `without`, which searches the region of the spot again without one line (`traceWithout` in `web/trace.js`).
- `seeds.patch`, `packed.h`: copies from `prototype/always-on` on the branch `claude/always-on-timetables`. If the region files get a new format, take the new `packed.h`.
- `build.sh`: makes `web/trace.wasm` from `engine/engine.c` and these files.
- `web/tracesearch.js`: a worker for one question; it goes from the region of the spot through the shared table to the region of the place.
- `web/trace.js`: for other parts of the page: `traceTrips(await regionMap.tracingOf(key, tile))` gives every quickest trip of the day with its legs
  (`{ kind: "walk" | "wait" | "ride", seconds, vehicle }`), `null` in place of the legs when a trip is not found again. `timeSpent(trips, shares)` gives the mean over chosen hours.
  `stopTracing()` ends it. Do not start it while the map is calculating.

Where several trips arrive at the same moment, it shows one of them. Names of lines and stops are not given yet.
Checks: `checks/site/slow_check.js`.
