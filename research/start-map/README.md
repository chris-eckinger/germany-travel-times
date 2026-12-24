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
