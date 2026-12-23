# Is the first boarding really free? Counted, not changed

23 December 2026. The rule says that the first boarding needs no change time (from the place: the last getting off). Today's engine keeps it with one exception, found by chance: it sorts a station's connections by the leaving time *minus* the change time. A train at 14:20:00 with 3:30 taken off then counts as leaving before a bus at 14:19:00 with 2:00 taken off, and is dropped when the bus also arrives earlier. Whoever comes at 14:20 misses the bus and is told the connection after that.

**Answer:** it hardly shows on the map. About one hourly value in 60,000 differs, and one in 3 million changes its colour step.

## Count

32 places (big main stations, small towns, villages; `places.txt`), both directions, 18 countries, every fifth tile, all connections. Compared with a version that keeps every boarding a second time without any change time. Only values with a connection below 24 hours are counted.

| | Weekday | Sunday |
|---|---|---|
| Hourly values compared | 986 million | 969 million |
| differ | 11,636 (0.0012%) | 24,221 (0.0025%) |
| by 5 minutes or more | 74 | 206 |
| other colour step | 232 (1 in 4.3 million) | 403 (1 in 2.4 million) |
| Means of the whole day compared | 43.1 million | 42.8 million |
| other colour step | 10 | 13 |

Today's value is never too fast, always too slow. On average a differing value is 1.2 to 1.3 minutes off.

**Worst place:** Stockholm C, 0.007 to 0.009% of the hourly values; on the weekday it has 133 of the 232 colour changes. Worst single hour: 12 minutes (weekday, from Stockholm, 15 to 16 h, tile at 59.269, 15.199). Worst mean of the day: 2.2 minutes (Sunday, from Stockholm, tile at 59.677, 17.989).

About a fifth of the differences have another cause: next to large stations the engine rounds what it takes off to 15 seconds.

## Price of a correction

The cheap way (`make_engine.py`): the search stays as it is; a connection that is dropped although it really leaves later goes into a second, usually empty list of its station, and the tile step reads that list as one more station. With the rounding left as it is, it gives the same values as the truly free version (six places, weekday and Sunday, no difference); the rounding leaves up to 2 minutes.

- Connections kept: 0.04% more.
- Memory: 32 bytes per station, 18 MB for the 18 countries in one engine.
- Time, Germany, WebAssembly, middle of 5, taking turns: no difference that stands out from the spread. Village: search 1.84 and 1.84 s (to), 1.59 and 1.36 s (from); tiles 2.98 and 3.02 s, 2.42 and 2.41 s. Berlin: search 2.85 and 2.78 s, 2.08 and 1.98 s; tiles 3.97 and 4.06 s, 3.36 and 3.36 s (today's engine first).

**Not done:** the same in `packed.h`, `places.h` and `walks.c`. The regions would also have to hand over the second lists for the tiles between regions. Not tested: a phone, Friday, Saturday, "D-Ticket only".

## Ready for the next change of the engine: `first_boarding.patch`

Not applied yet. It changes `engine/engine.c`, and for the regions `prototype/always-on/places.h` and `seeds.patch` (made against claude/always-on-timetables, 7a4f304).

    patch -p1 < trials/first-boarding/first_boarding.patch      then engine/build.sh

- **Simpler than `make_engine.py`:** the search only notes the few connections it would lose. After the search they go into the list of their station, which then holds the true times with nothing taken off. Tiles, regions, ready-made lists and everything else that reads these lists stay as they are, and stations need no additional memory.
- **It cures a second case:** from the place, an arrival could be shown late (`trials/regions/lost_minute.c` on claude/research-regions). It is the same loss, mirrored.
- **The rides of the shared table stay valid.** They depend on changes only, not on the first boarding.

Checked with 17 countries:

| Check | Result |
|---|---|
| Against `make_engine.py`, 32 places, both directions, every 25th tile: weekday, Friday, Sunday, Friday with D-Ticket; one place at a time and eight at once | none of 419 million values per run differ |
| Search by regions against the search over everything, 8 places, both directions: weekday, Sunday, Friday, Friday with D-Ticket | no difference; Sunday and Friday with D-Ticket printed to nine decimals, the others to three |
| The same against today's engine | up to 0.002% of the values of a search differ, some of them faster; other colours in at most 0.0002% |
| `lost_departure.c` and `lost_minute.c` | both right (they call the parts of the engine without a search, so `merge_apart();` has to be added before the answer is asked) |
| `trials/rules/rules.mjs` of claude/ideas-genetics-search, Germany, weekday, 12 places | seeds 1 and 2: passed. Today's engine breaks a rule with seed 2 |

**The page's tile engine** (`prototype/tiles.c`) builds with it and gives the values of the search's own step: 2 places, both directions, none of 155 million values differ (`tiles_same.mjs`).

**Time in WebAssembly: a few percent.** The machine was uneven (the same search took up to four times as long), so the fastest run of each question counts:

| Search, weekday | Today | With the patch | Runs |
|---|---|---|---|
| Whole network, to the place, 4 places | 1.73 to 2.04 s | 1.77 to 2.23 s (2 to 9% more) | 7 each |
| Whole network, from the place, 4 places | 1.15 to 1.36 s | 1.19 to 1.42 s (3 to 6% more) | 7 each |
| By regions, 17 countries, 5 places, both directions | 1.25 to 2.09 s | 1.28 to 2.01 s (1% more on average, from 5% less to 7% more) | 4 each |

**Not tested:** the rules with 200 x 200 stations (`PAIRS=200`), more seeds, browsers, phones, `trace.patch`.

`compare.c` writes the values of one engine to a file, so that two can be compared; its first line says how.

## Running it

```
python3 make_engine.py ../../engine/engine.c engine_measure.c measure
clang -O3 -w -DENGINE='"engine_measure.c"' -I../../prototype/always-on -o count count.c -lm      (host.h and common.h are on claude/always-on-timetables)
./count <folder of dump.mjs> weekday weekday weekday places.txt 5 4        Sunday: saturday sunday weekday
```
One line per place and direction: values reached, different, by 5 minutes or more, other colour, sum of minutes, worst hour (minutes, place@hour), means of the day reached, different, other colour, worst (minutes, place), values where today is faster, values where the cheap way differs:by at most, connections kept, connections in the second lists.
