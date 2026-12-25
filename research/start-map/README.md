# Start map: average time from every tile to everyone on the map

A trial with the data of 24 December 2026, not the final numbers: these need the new walks first. Programs: `trials/start-map/`.

**What a value means.** The average travel time from a tile to all 369.5 million residents of the 22 countries (Italy with South Tyrol and Trentino only), door to door, by day, Monday to Thursday. A resident who is more than 24 hours away, or cannot be reached at all, counts as 24 hours.

**How.** 512 destinations drawn by residents, spread evenly over the countries (Germany 117, France 91, Great Britain 90, ... Cyprus 1, Iceland 1, Luxembourg 0). From each one exact search backwards gives the time from all 834,540 large tiles. This took 36 minutes with three processes, one direction.

**How exact.** Eight independent parts of 64 were compared.

| Destinations | Off by, middle tile | 9 of 10 tiles under | 99 of 100 under |
|---|---|---|---|
| 64 | 5 min | 20 min | 46 min |
| 128 | 3 | 10 | 17 |
| 256 | 3 | 7 | 13 |
| 512 (reckoned from 256) | 2 | 5 | 9 |

With hourly shades, two samples of 256 give 6% of the tiles another shade, never by two. 512 is enough. The smallest countries depend on one or two destinations each; that hardly moves the average, but shows near those places.

**Both directions** are not needed: from the older calculation with 24 large towns per country, the averages from and to a tile differ by under about 15 minutes for 8 of 10 tiles (correlation 0.998).

**Which colours.** `usual-colours.png`: 79% of the tiles are over 18 hours, 21% between 12 and 18. Two shades, so it shows little. `finer-purple.png`: the same purple, which stands for "over 6 hours" on the page, split into steps from 12 to 23.5 hours. Lines and large towns can be seen. Whether the start map may have its own steps is the owner's decision.

**What the map says.** Middle of Paris 11.9 hours, Frankfurt 13.1, London 13.2, Lyon 13.9, Berlin 15.2, Praha 17.4, Madrid 21.2, Dublin 21.8, Stockholm 22.0, Oslo 22.8, Bucuresti 23.2.

**To be read with care**
- For the middle tile 76% of all residents are over 24 hours away or out of reach, for Paris 12%. Outside the middle of the map the value mostly tells how many people can be reached within a day. 9% of the tiles reach next to none of the 512 (brown in the pictures; partly places without any public transport by day).
- The middle wins by its position alone.
- Missing countries push the best places west and north. Romania suffers most: the way to the others leads through Hungary, which is not on the map. Poland, Austria, Switzerland and the rest of Italy are missing as well.
- Flights are not on the map, so islands do badly.

**Size of the file.** One shade per large tile: 0.06 MB. Minutes, for the number at a tile: 0.31 MB in steps of 5, 0.50 MB exact. The tiles' outlines are loaded at the start anyway. Smaller tiles would show the value of their large tile when zoomed in.

**Not tested:** anything in the page; the smaller tiles; other days.

## The steps chosen (decision of 24 December 2026: finer purple, own legend)

`chosen-steps.png`: borders at 14, 16, 18, 20, 22, 23, 23.5, 23.7, 23.8 and 23.9 hours, eleven purples of equal distance, the same everywhere. Mauve `#886078`: over 24 hours to almost everyone.

- **Why so fine at the end:** the averages of the Baltic countries lie within about 20 minutes (23.6 to 23.9 hours), those of Finland and Romania within 25 to 35. With these steps the largest shade covers 33% (Sweden, Norway), 35% (Spain), 37% (Finland), 40% (Romania), 53 to 63% (Baltic countries) and 45% (Germany) of a country.
- **Not just noise:** two samples of 256 differ there by 1 to 3 minutes for the middle tile, the finest steps are 6 minutes. 18% (Finland), 22% (Latvia) and 35% (Romania) of the tiles change their shade between two such samples, almost none by two shades. With 512 it should be less; not measured. The lines and towns are real, the exact place of a border is not.
- **But small:** 6 minutes of the average is what 0.4% more residents within reach, on average instantly, would give. Dark areas differ in shade by little, and the legend shows it.
- **Colour blindness** (reckoned, not tested with people): neighbours differ by 11 to 13 (CIE 1976 Lab), without green or red cones by at least 8, without blue cones (very rare) by 5 to 6 between the darkest three. Mauve is at least 42 from the darkest three, at least 28 from every purple, and 15 without blue cones.

## The circles in Spain

`spain-circles.png` (rainbow colours, only to see the shapes). Each circle has a railway station in its middle, for example Cuenca: 22.1 hours at the station, 23.7 at 50 km. In between people walk. The walk to the nearest stop is over two hours for 72% of Spain's large tiles, against 1% in Germany and 11% in France; also Romania 67%, Finland 47%, Slovakia 42%, Sweden 39%. In Spain the country buses are missing from the timetables (known gap, `COUNTRY-RESEARCH.md`). So it is no fault of the search. It concerns every map with places in Spain. `trials/start-map/walk.py` has the figures of all countries; which of the other countries lack buses, and which are simply empty, was not looked at.

## In the page

`page.png` shows it, `trials/start-map/page/` has the patch, the file (0.36 MB) and how to exchange the numbers.

- The file is asked for once the first tiles are painted, and not with data saving on. At 10 Mbit/s the first tiles come as early as without it (laptop 11.0 to 11.4 seconds against 10.9 to 11.2, phone 8.2 to 8.5 against 8.1 to 8.6; five runs each, measured on commit `0684a515`, before the patch moved to a newer one). Their colours follow about 2 seconds later. A second visit has the file already.
- The number at a tile is that of the large tile around it, also zoomed in.
- `checks/site/start_map_check.js` (in the patch) passes at laptop and phone size in Chromium. **Not tested:** other browsers, a real phone, the night colours, the printed page.
- After the patch moved to `d1a2c8c1`, start_map_check, sources and picture_words ran again and pass.
- Before that, on `7d237fdb`: seven of the page's other checks ran with and without the patch: tidy and sources pass, picture_words passes with it (without it one of 8 failed), tapped has the same two failures of 10 in both. taps, laptop_card and moving stopped in both before their end, so they say nothing here. `site_check.js` did not run: it needs the whole site. sources_check now waits for the start map, as the legend changes once when it arrives.

## With the new walks (evening of 24 December 2026)

`trials/start-map/page/start-map.bin` is made anew from the final timetables and walks (`5c4d0a52`), with the same 512 destinations. `page.png` shows it; the other pictures and figures above are from the walks before.

- 3.6% of the large tiles get another shade, almost all of them the next one. In the middle a tile changes by 0.1 minutes; 98% stay between 7 minutes quicker and 19 slower.
- South Tyrol and Trentino become slower most, by 18 minutes in the middle. The timetables there are the same; the walk to the nearest stop grew from 48 to 67 minutes in the middle, as it now follows real paths in the mountains. Where a stop was within 10 minutes, the change is 3 minutes.
- "Over 24 h to almost everyone": 9.5% of the tiles (before 9.4%). 18,512 large tiles have no walk to any stop (before 16,514).
- A few islands without a ferry in the data turn from far to "over", such as those in Poole Harbour: the walk over the water is gone.
- The page's check (start_map_check) passes with the new file, laptop and phone, on the test page with the older region files.
- Not counted, before and now: the additional trains of Paris and Lyon (sets of their own, with a licence of their own). The export leaves them out, so places around Paris and Lyon look somewhat farther than on the page once a place is chosen. How much was not measured.

## Once more, with Spain's walks repaired (night to 25 December 2026)

The file now belongs to `2830c51a`: Spain's walks made again, and about 11,000 tiles that had no stop now have one. Same destinations, 22 minutes. Only 0.02% of the large tiles get another shade, most of them in Spain; 16,948 large tiles have no walk to a stop (18,512 before). In countries whose walks did not change, the averages are the same to the last digit. start_map_check passes, laptop and phone, on the test page. The pictures were not made again: no difference could be seen.

**Equal hours (25 December 2026).** The file is made again: departures from 6:00 to 20:59, every hour counts the same. Before, 6 to 10 and 16 to 20 o'clock counted three times and 20 o'clock not at all. Same timetables, walks (`2830c51a`) and destinations; 27 minutes. 6.0% of the large tiles get another shade, none by two; 98 of 100 change by less than 0.3 hours, the most is 0.75. Middle of Paris 12.1 hours, Frankfurt 13.2, London 13.6, Lyon 14.0, Berlin 15.4, Praha 17.5, Madrid 21.3, Dublin 21.9, Stockholm 22.0, Oslo 22.7, Bucuresti 23.3. The pictures and the figures further up are from before. `start_map_check.js` on the packed trial page of 8a8fb0ea: laptop 22 of 22, phone 21 of 22; the one ("the card still speaks of everyone") fails with the file before as well.
