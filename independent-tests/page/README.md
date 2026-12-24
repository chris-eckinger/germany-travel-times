# The page that stays at "Calculating"

`stuck_probe.cjs` clicks quickly and watches whether the calculation ends. It needs `serve.js` of `checks/site`, so copy it there:

    node checks/site/stuck_probe.cjs <docs folder> <attempts> București Praha <wait|move|day|turn|remove|reload> ["steps"]

Laptop size, Chromium, 24 December 2026. The two versions were 34573cc0 and e13d9c45.

| Steps | Stuck |
|---|---|
| all steps, București then Praha | 9 of 10 on 34573cc0, 3 of 4 on e13d9c45 |
| without Sunday and moving the map | 1 of 2 |
| without the last change of day | 1 of 2 |
| without To - From - To, five variants | 0 of 10 |
| one place only, To - From - To, four cities | 0 of 12 |
| all steps, București then Berlin | 1 of 2 |
| all steps, Berlin-Praha, Paris-Berlin, Praha-București | 0 of 6 |

Once stuck, it stayed so for the 150 seconds watched, and after another day, another direction or a moved map. Loading the page again helped every time.

## Cause, found on c5d0fa03 with log lines in a copy

- The search helpers are idle. One tile worker (`tileworker.js`) hangs in `await walksOf(name).ready`, for a place that was dropped a moment before. Seen in 2 of 2 stuck pages.
- `regionmap.js` passes the message "walks" on to the other tile workers only `if ... byIdentifier(message.place)`. If the place is dropped between its first work and its walks, they never arrive. "forget" waits in the same queue and cannot free it.
- All later messages to that worker wait too, among them "accessOf" of the first place. So its search never begins.
- Cross-check: with that one condition removed in a copy, 0 of 10 stuck (10 attempts before: 4 stuck). This shows the cause; it is not a finished repair.

| Version, all steps, București then Praha | Stuck |
|---|---|
| 4139cd7c, docs/trial | 6 of 10 |
| c5d0fa03, docs/trial | 4 of 10 |
| c5d0fa03 with the condition removed | 0 of 10 |

Fewest steps seen so far: `"+A 6000 +B 600 saturday"`: the first place is finished, a second one is added, and 0.6 s later the day is changed. Set `PAGE=trial/` for the pages in docs/trial.

## The repair, confirmed (24 December 2026)

- Version 714e386e: 0 of 66 attempts stuck (40 at laptop size, 26 at phone size). The versions before: 4 to 6 of 10.
- `stuck_probe.cjs` also knows `SIZE=phone`, a third place (`+C`) and taking the second place away (`-2`).
