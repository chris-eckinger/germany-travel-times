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
