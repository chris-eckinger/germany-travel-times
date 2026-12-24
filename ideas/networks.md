# Ideas from electricity grids, telephone and internet networks

Question: after a change in one country, the shared table (branch `claude/research-regions`, `trials/regions`) still runs the calculation over all regions in full. Can only
that be redone which the change can reach, with proof?

**Answer: not needed. The full calculation can be made about seven times faster, with exactly the same values.**

## 1. Leave out the arrows that a detour replaces (works, exact)

**Idea.** A router does not need a line of its own to a place it reaches over a neighbour anyway. In the graph over the crossing rides, an arrow a -> c can go when a -> b and b -> c
are there. Mathematics calls this the transitive reduction.

**Why nothing changes.** The calculation asks of every crossing ride only: what is the best arrival among all rides that can still be reached from here?

- *Next rides:* without the arrow, every ride still reaches exactly the same rides. So every value stays the same.
- *Other rides* ("could one take another exit that is at least as good?"): if b leads to c, b is never worse than c. So c can go from the list when b is in it.
- All arrows lead to later rides, so there are no circles. The program stops if one leads back.

**Measured.** 16 countries, a weekday, all connections, 71,242 crossing rides in the window, 24 regions (a stand-in cut of our own that no walk crosses), 4 cores.

| | before | after |
|---|---|---|
| Arrows to next rides | 16.4 million | 2.04 million |
| Arrows to other rides | 15.5 million | 1.75 million |
| Calculation over all regions | 64 to 87 s | 8 to 10 s |
| Finding the arrows to leave out | | 1.1 s, 0.64 GB of memory |

After a made-up change (in the regions named, every 20th trip that starts there 3 minutes later, every 50th gone), first step only, one run each:

| Regions taken over | before | after |
|---|---|---|
| 17 of 23 | 90 s | 33 s |
| 6 of 23 | 148 s | 90 s |

What remains there is mostly the searches in the changed regions. The choice of rides (28 and 54 s) is not touched by this.

**Checked.**

- A checksum over all values and all possible first crossings, with all arrows and with the reduced ones: the same (`networks/sums.cpp`, with and without `ALL_ARROWS=1`).
- After two changes in a row, the finished table against the full search at 12 places, both directions: 180 million values, no difference.
- The table is as large as before (217,022 rides against 217,046). It is not the same ride for ride: which of several equally good rides is taken depends on the order of the threads, before as well.

**With the real cut** (19 countries, 45 regions, a Friday, 86,584 crossing rides in the window; one run each, all regions taken over): the calculation over all regions 119.5 s before, **12.7 s** after,
plus 2 s for leaving out the arrows; the whole first step 123 s before, 18 s after. Arrows 23.8 to 2.87 million and 22.1 to 2.40 million. 0.94 GB of memory. The table was built and its own check found
every needed pair; it was not compared with the full search.

**Not tested.** Saturday, Sunday, D-Ticket, a real new timetable. Memory grows with the square of the crossing rides: twice as many need four times as much.

**Use.** `networks/leave_out_detours.patch`, on commit 004afda of `claude/research-regions`: one new file and three lines in each of the two programs. Kept regions stay valid.

## 1b. What a first visitor waits for: send what the view needs, and the rest later

Telephone and internet networks send first what the other side is waiting for. Measured with the trial page of all countries (`0eefa60`), an empty browser, every file over one shared line held at the
server, 50 ms delay, street map left out. Times from choosing the place, map at the size it has after a search (zoom 9). "Before": the published trial.

| | before | waits only for stations its tiles walk to | and the shared table loaded ahead |
|---|---|---|---|
| Phone size, 8 Mbit/s, Frankfurt: first colours / view full | 13.0 / 15.5 s | 4.4 / 10.1 s | **2.7 / 8.4 s** |
| Phone size, 8 Mbit/s, Cologne | 12.4 / 17.3 s | 4.9 / 8.3 s | |
| Phone size, 8 Mbit/s, Berlin | | 3.7 / 5.7 s | **1.8 / 3.8 s** |
| Laptop, 20 Mbit/s, Munich | 5.2 / 5.7 s | 1.6 / 3.3 s | **1.1 / 2.7 s** |

One or two runs each; repeated runs differed by at most 0.2 s.

- **Why the published trial waits so long:** a region of the map waits for every timetable region that has any station in it or in its neighbours: 6 to 10 files (5 to 7 MB) for the
  cell of a large German city. Its tiles walk to stations of only 1 to 4 of them (0.6 to 1.9 MB).
- **That is solved already** on `claude/ideas-perception` (`692af39`, "Wait only for what the dish needs"), found there for another reason and not yet in the published trial. A version of our own with a
  prepared table was just as fast and is dropped. What is new here is what it brings on a slow line.
- **The shared table loaded ahead:** every first place needs this 1.1 MB file, and it was asked for only after the click. `claude/ideas-perception` now fetches it once the map stands, on slow lines only and for
  the chosen ticket (`20b2bfa8`). That is better than our own line, which did it for everyone and is dropped. It costs 1.1 MB for visitors who never choose a place.

**Checked.** Same minutes and same shown values in all tiles of the view in every comparison above (checksums over 2 to 9 million numbers). For our own dropped version also after moving the map while files were still coming: 80 million values at 6 places, no difference.

**No gain** where the view shows all countries at once (phone at its smallest zoom): then every file is needed. **Not tested:** a real phone or network, other browsers.

## 1c. The name of a tapped point: one small file instead of 12.6 MB

**Finding.** After a tap, and again once the map of the first place is complete, the page loads the station files of all countries (41 files, 12.6 MB), one after the other. The map itself needs them for one thing: "Near <stop>".
On a slow line they also stand in the way of the timetables when the map is moved or a second place is chosen.

**Change** (`networks/first-colours/names_by_region.patch`, for `claude/ideas-perception` at `4c8c5628`; the files are written by `names_by_region.mjs` into the tile folder). The stations are numbered by region of the map already, so each region gets
one file with its names in that order: 527 files, 5.35 MB together, half of them under 2.8 kB, the largest 136 kB. A tap loads one of them. The search over station names, when the address search does not answer, still takes the large files.
Without the new files the page behaves as before.

| from the tap to the name | before | after |
|---|---|---|
| Phone size, 8 Mbit/s, Frankfurt | 14.3 s, 12.6 MB | **0.25 s**, 0.14 MB |
| Phone size, 8 Mbit/s, Stockholm | 14.4 s, 12.8 MB | **0.21 s**, 0.25 MB |
| Laptop, 50 Mbit/s, Berlin | 4.1 s, 12.6 MB | **0.37 s**, 0.03 MB |

One run each, when nothing else is loading. A tap 3 s after opening, while the map is still loading (phone size, Frankfurt, two runs each): 18.3 before, **2.2 s** after at 8 Mbit/s; 39.5 before, **7.6 s** after at 4 Mbit/s.
What is left there is the wait for the walks, which tell the nearest stop.

Choosing a place in Frankfurt 5 s after opening (phone size, 8 Mbit/s, two runs each): first colours 2.4 to 2.7 before, 2.0 s after; view full 18.7 before, **13.9 s** after.

**Checked.** All 873,120 names are the same as from the large files. Same minutes in all tiles of the view. The check of kept searches passes, laptop and phone size. **Not tested:** a real phone, other browsers.
**Upkeep:** the files belong to the tiles and are made anew with them. 527 more files per set of tiles.

## 1d. After an update, load only what changed (works)

Software updates and telephone networks send only what is new. SPEC.md asks the same: "returning visitors do not download unchanged data again".

**Finding.** An ordinary second visit is fine: 0.07 instead of 13.3 MB. After an update of the tiles it is not, for two reasons:
- The tile files hold station numbers counted over all countries. One stop more in Norway moves the numbers behind it, so files change where nothing has changed.
- All tile files lie in a folder named after the whole set. One changed file gives all of them a new address.

And nothing removes the old files any more: they stay on the visitor's device after every update.

**Change** (`networks/only-what-changed/only_what_changed.patch`, on `claude/ideas-perception` at `4c8c5628` with `names_by_region.patch` applied first):
- a station goes by its place in its own region (two numbers differ in the reader, nothing in the C code);
- every tile file is named after its own content, and `index.json` names the current ones; the folder keeps its name;
- once a visit, when the first picture is complete, files of earlier versions leave the browser.

Older tile files still work with the new page.

**Tile data that stays usable,** tiles rebuilt from published versions of this site:

| update | numbers over all countries | numbers by region |
|---|---|---|
| new timetables for Cyprus, stops and walks unchanged | 100% | 100% |
| Norway's joins made again, 209 stations fewer (143 MB) | 2% | **92%** |
| Great Britain added, joins of three other countries made again (98 MB) | 18% | **66%** |

These shares count files with the same content. With the folder name of today all of them are loaded again whenever a stop or walk changes.

**A returning visitor** after five stops in five regions were closed (made-up update, 19 countries; phone size, 8 Mbit/s, one place in Frankfurt, one run each): tiles loaded 7.9 MB before, **3.7 MB** after. Kept on the device 59 MB before (growing with every update), 48 MB after, 36 MB together with the small name files.
The time until the map is complete is not comparable here: the "before" run could use a kept search, the other had to search again.

**Checked.** Same minutes in all tiles of the view (Frankfurt, Stockholm), same values for a list of 49 places, first visit as fast as before, check of kept searches in laptop and phone size. Chromium only.
**Not tested:** other browsers, a real phone; how much of the timetable files stays the same after a small update. They are named after their content already, but if the regions are cut anew all of them change (19 to 20 countries: none of the 52 timetable files stayed).

**To do when building it in:** the folder of the tiles needs a fixed name (`prototype/pack_trial.py` names it after the mark). `index.json` grows from 98 to 134 kB before packing.

### The same question for the timetable files (24 December)

**Question:** if a region did not change, does its file stay the same, so that a returning visitor keeps it? Compared: the live page's region files (in `cd7f4f4`) with the next version (`a7f1541b`), the walks put back in, part by part. 36 of the regions have the same outline in both.

**Answer: not one file stays the same, in this update with good reason, in later ones partly without need.**

| Why | Once or always | Regions |
|---|---|---|
| The timetable itself or the numbering of its stations differs | with each update, where it changed | 28 of 36 |
| The marks of the rides now also carry the D-Ticket (3 became 15) | once | all 36 |
| The walks moved into files of their own | once | all 36 |
| **Numbers of the crossings between regions** | **always, as soon as one crossing is new anywhere before them** | every region with crossings |

- `build.cpp` numbers the crossings in the order in which it meets them (the map `pn`), over all regions together. One new line between two regions in Germany therefore renames the files in Britain too. These numbers are 49 KB of about 85 MB unpacked, but one changed number makes a new file.
- **Remedy for a later update:** read the crossings of the version before first and give new ones the numbers behind them. Not tried; to be checked is whether the page accepts numbers that are no longer in use.
- **What it brings:** nothing for the coming version. Later it helps only where the timetable of a region stays exactly the same, for example when one country is exchanged; when all are fetched anew, nearly every file changes anyway. The cut has to stay the same too.

Program: `networks/same_regions.py`.

## 2. Prefer the arrows chosen last time (no gain)

So that the new choice stays close to the old one. Together with keeping all rides chosen before, the choice of rides took 13 to 15 s instead of 53 to 77 s, and after seven changes in a row the table
was 1.9% larger than a fresh one. But that test had unchanged ride numbers, which real timetables do not have. On top of the way the regions branch keeps rides (per unchanged region) it
gave nothing: 28.7 against 27.7 s. Left out.

What it does show: rides chosen before could be kept in *changed* regions too, if a ride is recognised by stations and times instead of its number. Any ride may be put into the table beforehand,
because every needed pair is checked at the end. Not built.

## 3. Redo only what changed, in the calculation over all regions (not built)

Grids do this when one line fails: only the part of the solution that depends on it is calculated again. Here it would need all values of the last run (tens of GB) or a fingerprint of each. With 9 s for everything it is not worth it.

## Reading

| Branch | Looked at | What it gave |
|---|---|---|
| Grid solved again after a small change | partial refactorisation 1986, compensation 1972 (abstracts) | Section 3 |
| Routers after a failed line | book "Network Recovery" 2004 (list), guide to paths in changing networks 2021 (abstract) | Stop where a value comes out the same; section 3 |

The transitive reduction is textbook knowledge; no paper was read for it.

## Running it

`networks/first-colours/first.js <folder> <Mbit/s> <phone or laptop> <name> <latitude> <longitude>` (with `ZOOM=9`; `PAGE=trial/` for a folder with the trial inside): what has arrived at the first colours and at the full view.

`networks/cut_groups.py <dump> <regions> <output>` makes the stand-in cut, `networks/change.py <dump> <new dump> <cut> <regions, with commas> <number>` the made-up change. Then as in `trials/regions/README.md`. `sums.cpp`
is compiled beside the headers of `trials/regions` as they were at commit 95e6544.
