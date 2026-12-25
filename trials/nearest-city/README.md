# Minutes by public transport to the nearest city

Data for the filter "Near a city of" of the new design, 25 December 2026: eleven sizes of city, one list each, the steps of `townSizes.steps` in `web/settings.js`. Made from the final timetables and walks of all 22 countries (`2830c51a`; the page that went live with `67edbf7f` holds the same data) and the town circles of `web/townareas.json` in b1f418e5 (the same in claude/redesign-trial at 8a8fb0ea). Other circles or other tiles need new files. `townSizes.bands` has to name all eleven steps.

**The files.** `cities-<band>.bin`, the number is the least people; a list goes up to the next one, the last has no upper end. Deflated; one byte per tile, 12,731,022 tiles, in the order of the page's shapes: region by region as in `index.json`, in each region the tiles as its shape lists them. 0 means up to 5 minutes, 1 up to 10, and so on to 23, up to 120; 24 means more, or no connection.

**What a number says.** The average time from the tile to the quickest city of that size, chosen anew for each departure, Monday to Thursday, leaving between 6:00 and 20:59; every hour counts the same. (The five lists of 45cab763 counted 6 to 10 and 16 to 20 o'clock three times and ended at 20 o'clock.) An hour without any way counts as 24 hours, so a tile with few buses soon stands at "more". Arrived is who reaches the inner part of the city (0.4 of the radius of its circle; goals from `prototype/city_goals.mjs`). A town grown together with a larger city is no goal of its own. For several sizes together the page takes the smallest number; that can be a little higher than a calculation of them together.

**Left out: the additional trains of Paris and Lyon** (files with a licence of their own). Around these two cities, places look farther from a city than they are; how much was not measured. Where country buses are missing in the timetables (inland Spain, Romania, Slovakia), too.

| People | Goal tiles | Cut for the page, MB | Residents within 30 min | 60 min | 120 min |
|---|---|---|---|---|---|
| 500 to 1,000 | 91,562 | 4.0 | 5% | 24% | 74% |
| 1,000 to 2,000 | 65,263 | 4.0 | 5% | 29% | 80% |
| 2,000 to 5,000 | 60,468 | 4.0 | 9% | 40% | 86% |
| 5,000 to 10,000 | 39,546 | 3.2 | 8% | 36% | 82% |
| 10,000 to 20,000 | 44,598 | 2.7 | 9% | 36% | 77% |
| 20,000 to 50,000 | 58,154 | 2.5 | 12% | 41% | 76% |
| 50,000 to 100,000 | 33,916 | 1.7 | 8% | 24% | 63% |
| 100,000 to 200,000 | 24,431 | 1.3 | 7% | 18% | 53% |
| 200,000 to 500,000 | 24,440 | 1.0 | 8% | 18% | 46% |
| 500,000 to 1,000,000 | 11,278 | 0.6 | 5% | 10% | 24% |
| from 1,000,000 | 13,172 | 0.5 | 7% | 14% | 27% |
| any of them | | 25.5 | 75% | 95% | 99% |

**What a visitor loads** (`loads.mjs`, here with the single lists alone; phone, 390 by 844 points, files by the cells of `near_city_files.mjs`). The widest choice, all eleven sizes: 1.65 MB in 11 files for the whole map from far away; at zoom 8 to 11 around Frankfurt 5.3 MB in 11 files, London 4.3, Berlin 3.6, Cluj 2 to 3, Madrid 0.8, Oslo 0.4 to 1.5; where the view touches two or three cells more, Paris 9.6 MB at zoom 8. One size alone is a small part of it. These are sizes of files, not a measurement in the page.

**Ready lists "this size or any larger one".** `near_city_files.mjs` in this folder is the one of `prototype/` with one addition: from the eleven lists it also cuts ready ones from 500, 20,000, 50,000, 100,000, 200,000 and 500,000 people up, each with the smallest number of all sizes above. They follow the eleven in `far` and `files` of `nearcity.json`. `open[n]` names the lists to load for "size n or any larger one": from 500 and from 20,000 up one; from 1,000 to 10,000 the single lists under 20,000 and the ready one from there. Together 40.4 MB in 425 files instead of 25.5 in 275. For the phone views above: "500 or more" 0.9 MB around Frankfurt instead of 5.3, "1,000 or more" 3.5, "5,000 or more" 1.9, "100,000 or more" 0.4; whole map 0.35, 1.05, 0.54 and 0.11 MB. `check_cut.mjs`: what `open` names gives in every tile the smallest number of the single lists.

`picture.png` is from the five sizes before: left all sizes, right from 100,000 people; dark green up to 15 minutes, then up to 30, 60 and 120, grey is more.

**Direct walks** follow the rules of the page (`web/directwalk.js`): 1.33 times the straight line at 4.8 km/h, over no more than 500 m of water, within what the walks to shared stops allow; up to 10 km. One difference: the page leaves out the rule about water inside Germany, here it holds everywhere.

**Checked.** All goal tiles read 0 when the files are read through the page's own shapes (`read_back.mjs`). Against the page's own times, hour by hour (the packed page of b1f418e5 in Chromium, one goal tile each in Poole and Frankfurt, 16,398 tiles around them; `compare_page.cjs`, `compare_page.py`): at least 99.9% within a minute, 0.02% in Poole in another step of 5 minutes, none in Frankfurt. With the hours counted as before, Oslo, Hamburg and Bergen were compared too, with the same outcome. Direct walks to five single places, about 12,000 tiles, against the page's code: 52 differ by more than a minute or lie on the other side of the limit (`compare_walks.mjs`; before two later repairs). Not compared: the page with many goals at once, which it cannot do. Not run: the filter itself with these files.

**Making them again.** Export and folder as in `../start-map/recompute.sh`; goals with `city_goals.mjs`; `goal_tiles.py` (name the sizes in it); `nearest_goal.c` (built like `times_to_destinations.c`, with -fopenmp) once per size with `FULLONLY=1 TOONLY=1`; `make_city_files.py`; then `split_shapes.mjs` and `near_city_files.mjs` for the page. About 10 minutes for all eleven, two at a time in 9 GB of memory. `first_try_size.py` belongs to the first try.
