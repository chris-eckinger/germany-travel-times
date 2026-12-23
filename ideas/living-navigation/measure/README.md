# How the figures were made

1. `export_inputs.mjs` and `inputs.h` from `trials/search` (branch `claude/research-search`) write the page's data for native programs.
2. `pick.mjs SITE INPUTS OUT`: the best served tile of each cell of about 250 km² (candidates for the big stations, busiest first), 240 test tiles drawn evenly from all tiles, and columns.
   For the second round the columns were: the first 512 big stations, the 240 test tiles, and the tile with most residents in each inhabited cell of about 5 km² (68,890). This step was typed by hand and is not in a file.
3. `matrix.c` calculates the averages with the page's engine (about 6 minutes for 752 starts on 4 cores).
4. `D=FOLDER python3 labels.py` fits and judges the small file for several sizes, `cell.py` as the page would use it, `order.py` lists of places, `decide.py` meeting places, `pack.py` writes the file of the trial page.
5. Second round, same `D`: `calib.py` corrects the estimate of idea 1, `asfar.py` "about as long as to X", `veins.py PICTURE` draws the branches.
6. `ahead.cjs SITE now|ahead PAUSES laptop|phone [WRONG_TAP_PAUSE]` times "calculate what is tapped" in a browser. It changes `main.js` only on its way to the browser. Pauses in milliseconds.
7. Third round, same `D`: `fair.py` four rules for groups; `embed.py` points and patterns instead of big stations; `timeland.py PICTURE.jpg PAGE.bin` the country by travel time.
8. `visits.py` a ranking weight of one over time squared; `evening.py` how much slower places get at night. Same `D`.
9. `together.py` hours together on one day; `D` as before, `B` = `matrix.c` with direction 0 for the 240 test tiles.
10. `dayedge.c INPUTS FOLDER PROCESSES` the same with real connections (4 minutes for 240 homes and 8,000 cells; `FOLDER` holds `src.i32`, `cols.i32` and `q.i32`, the position of each column in `D`), judged by `dayedge.py`. It replaces the figures of point 9.
11. `likehome.py` places with nearly the same reach curve, judged at night; `likehome_names.py` the same for 60 towns. Same `D`.
12. `around.py PAGE.html INPUTS` writes the one-file page of idea 11 from `around.template.html`, with the lines `rails.py` finds in the timetable; `surprise.py` splits travel time at equal distance into start, place and pair. Same `D`. `pair.c` prints the shortest and usual time from one place to others; it takes names and coordinates.
13. `late.py ENGINE.c engine_late.c` makes the altered copy of the engine, `late_setup.py` the places, homes and lateness, `late.c INPUTS FOLDER 4 02` calculates (0 timetable, 1 changes missed, 2 last vehicle late too; about 25 minutes), `late_look.py FOLDER` compares. The Python files expect the folder of point 2 as `../de2/`.
14. `back.py ENGINE.c engine_back.c` makes the engine copy in which trains skip the marked stations; `back_plan1.py`, `back.c INPUTS . jobs0.i32 base 4`, `back_plan2.py`, `back.c INPUTS . jobs1.i32 shut 4`, `back_look.py`, in this order, in a folder beside `in/` and `de2/`.
15. `equal.py` nearly equal areas and how differently they treat a group; `equal_picture.py COLOURS.json OUT.jpg` the picture of idea 14; `equal_home.py` the same question for homes. Same `D` as point 2.
16. `faults_setup.py INPUTS.h inputs_fault.h` makes the loader that can break trips, stations and walks, `faults_plan.py` the 40 cases (needs the station groups of point 14), `faults.c INPUTS case5.u8 0 r5.u16` calculates one (about 25 s; `- 1 friday.u16` for Friday), `faults_look.py` compares. In a folder beside `in/`, `de2/` and `back/`.
17. `editions.py extract OLD_BRANCH NEW_BRANCH FOLDER [country=BRANCH]`, then `editions.py compare FOLDER weekday saturday`: what a new timetable loses against the last one, for all countries (`FOLDER` needs the empty folders `old` and `new`). `near.py FOLDER` lists the German stops with nothing left nearby.
18. `homes.py FOLDER TILES.npz LIVE_BRANCH`: whose service gets clearly worse with a new German edition, by residents and real walks.
19. `common.py OLD NEW [weekday ...]` (folders made by `editions.py extract`; `LAND=france` for another country): what the lost trips have in common. `STEP=5` also counts trips that only got other times; `SHOW='trait'` lists the places.
20. `score.py LIVE FAULTY REPAIRED TILES.npz`: the list by suspicion and residents, which did not work.

For updates use `prep/check_update.py`: it does the work of `editions.py compare` and `common.py` in one command.
