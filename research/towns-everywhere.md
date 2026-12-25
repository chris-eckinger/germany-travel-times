# The list of towns for the whole map: what it takes

25 December 2026. Measured in Chromium on a server with 4 cores, files served from the same machine, so without the time a real line needs. "Phone" is the phone size only, not a real phone. Nothing of this is in the page yet.

**What is missing today.** The search for a place already reaches the stops of all countries. Only the last step, from the stops to the towns' tiles, is done for the view alone. Around it the page works out large tiles by itself, which gives times that are only "about" right.

| Way to the exact time of every town | Places | Seconds | More to load | Memory of the page |
|---|---|---|---|---|
| All tiles of all regions | 1, laptop | 65 | 163 MB | 1.3 -> 2.7 GB |
| | 1, phone | 464 | 166 MB | 0.65 -> 2.5 GB |
| | 3, laptop | not finished after 63, values were thrown away again | 166 MB | up to 4.3 GB |
| **A small file with only the towns' own tiles** | 1, laptop | 2.3 | 1.8 MB | 1.0 -> 1.3 GB |
| | 1, phone | 2.4 | 1.8 MB | 0.55 -> 0.86 GB |
| | 3, laptop | 5.8 | 1.8 MB | 1.3 -> 2.0 GB |
| | 49, laptop | 32 | 1.8 MB | 1.0 -> 2.0 GB |
| | 49, phone | 35 | 1.8 MB | 0.9 -> 1.7 GB |

With the small file another day takes 4 s (1 place), 15 s (3 places) and 53 to 60 s (49 places), the view included. "More to load" is the new file and its list (190 KB packed). The tests loaded 2.5 MB, and up to 10 MB with 49 places, because lists of tiles came along.

The small file is made by `prototype/town_tiles.mjs` (at the time of these measurements by two older scripts), in the layout the page already reads (class "s"): 58,198 tiles for 59,286 towns. The values are the same as those of the normal tiles: 0 of 1,063 (one place) and 0 of 1,074 (three places) differ, compared where both were there. With 49 places this was not compared.

Not tried: carrying the tiles' positions in the file, so that the lists of all 12.7 million tiles need not be unpacked. That probably takes most of the extra memory.

**One copy for both.** In Chromium one `ClipboardItem` with `text/plain` and `text/html` works: a plain field gets the short lines, a rich one the table. "Paste without formatting" gives the short lines there too. A `copy` event with both kinds of data (`clipboardData.setData`) works as well, as a second way. WebKit's own text (2020) names Safari 13.1, both kinds of data, and says the write has to happen during the tap. So everything has to be ready before the tap; today's button waits for something first. For Firefox the pages read give no version and no rules. Neither browser was tried.

**Towns that count as a larger one.** With the rule of the trial `townsize` on today's list 8,817 of 59,286 towns count as a larger one: Bad Vilbel, Eschborn -> Frankfurt (650,000); Versailles -> Paris; Gelsenkirchen -> Essen; Neu-Isenburg -> Dreieich. The pairs add 13 KB to `alltowns.json` (673 -> 686 KB packed). The circles for the map filter (`townareas.json`) belong to the older list and have to be made anew.
