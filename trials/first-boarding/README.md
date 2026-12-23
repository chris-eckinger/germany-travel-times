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

## Running it

```
python3 make_engine.py ../../engine/engine.c engine_measure.c measure
clang -O3 -w -DENGINE='"engine_measure.c"' -I../../prototype/always-on -o count count.c -lm      (host.h and common.h are on claude/always-on-timetables)
./count <folder of dump.mjs> weekday weekday weekday places.txt 5 4        Sunday: saturday sunday weekday
```
One line per place and direction: values reached, different, by 5 minutes or more, other colour, sum of minutes, worst hour (minutes, place@hour), means of the day reached, different, other colour, worst (minutes, place), values where today is faster, values where the cheap way differs:by at most, connections kept, connections in the second lists.
