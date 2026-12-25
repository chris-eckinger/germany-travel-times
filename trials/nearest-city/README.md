# Minutes by public transport to the nearest city

Data for the filter "Time to a city" of the new design, 25 December 2026, with the town circles of `web/townareas.json` in b1f418e5 (made from 59,286 towns). Other circles or other tiles need new files. Made from the final timetables and walks of all 22 countries (`2830c51a`; the page that went live with `67edbf7f` holds the same data).

**The files.** `cities-<band>.bin`, one per size of city: 5,000 to 20,000 people, 20,000 to 50,000, 50,000 to 100,000, 100,000 to 500,000, and from 500,000. Deflated; one byte per tile, 12,731,022 tiles, in the order of the page's shapes: region by region as in `index.json`, in each region the tiles as its shape lists them. 0 means up to 5 minutes, 1 up to 10, and so on to 23, up to 120; 24 means more, or no connection. 3.2, 2.1, 1.4, 1.4 and 0.7 MB. They fit only these tiles; new walks or timetables need new files.

**What a number says.** The average time from the tile to the quickest city of that size, chosen anew for each departure, Monday to Thursday, leaving between 6 and 20 o'clock, the hours 6 to 10 and 16 to 20 counting three times as much as those between. An hour without any way counts as 24 hours, so a tile with few buses soon stands at "more". Arrived is who reaches the inner part of the city (0.4 of the radius of its circle; goals from `prototype/city_goals.mjs` in b1f418e5, which counts towns grown together with a larger city as that city). For several sizes together the page takes the smallest number; that can be a little higher than a calculation of them together.

**Left out: the additional trains of Paris and Lyon** (files with a licence of their own). Around these two cities, places look farther from a city than they are; how much was not measured. Where country buses are missing in the timetables (inland Spain, Romania, Slovakia), too.

| City size, people | Residents within 30 min | 60 min | 120 min |
|---|---|---|---|
| 5,000 to 20,000 | 17% | 54% | 88% |
| 20,000 to 50,000 | 13% | 41% | 77% |
| 50,000 to 100,000 | 8% | 25% | 64% |
| 100,000 to 500,000 | 15% | 33% | 65% |
| from 500,000 | 12% | 24% | 46% |
| any of them | 61% | 83% | 94% |

`picture.png`: left all sizes, right from 100,000 people; dark green up to 15 minutes, then up to 30, 60 and 120, grey is more.

**Direct walks** follow the rules of the page (`web/directwalk.js`): 1.33 times the straight line at 4.8 km/h, over no more than 500 m of water, within what the walks to shared stops allow; up to 10 km. One difference: the page leaves out the rule about water inside Germany, here it holds everywhere.

**Checked.** All goal tiles read 0 when the files are read through the page's own shapes (`read_back.mjs`). Direct walks to five single places, about 12,000 tiles, against the page's code: 52 differ by more than a minute or lie on the other side of the limit, all others agree within a minute (`compare_walks.mjs`; before the last two repairs, which changed walks past shared stops and stops listed twice). The search from many goals at once agreed with four single searches in a first try. Against the page's own times (the packed page of b1f418e5 in Chromium, one goal tile each in Oslo, Poole, Hamburg, Bergen and Frankfurt, 42,462 tiles around them; `compare_page.cjs`, `compare_page.py`): in four of the five at least 99.9% within a minute, in Bergen 99.0%; at most 0.08% stand in another step of 5 minutes, none by two steps. Larger differences only where somebody would walk more than 10 km, beyond 120 minutes anyway. Not compared: the page with many goals at once, which it cannot do.

**Making them again.** Export and folder as in `../start-map/recompute.sh`; goals with `city_goals.mjs` (after `split_shapes.mjs`); `goal_tiles.py`; `nearest_goal.c` (built like `times_to_destinations.c`, with -fopenmp) once per band with `FULLONLY=1 TOONLY=1`; `make_city_files.py`. Under 7 minutes for all five. `first_try_size.py` belongs to the first try.

`prototype/near_city_files.mjs` (b1f418e5) cuts the files for the page: 125 files, 10.7 MB together. Against the circles before, 17,217 of 12.7 million tiles have another step for 5,000 people, 1,188 for 20,000, 350 for 50,000, none for the larger sizes.
