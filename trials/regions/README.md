# Region files as running patterns: tried, not taken

23 December 2026. The always-on prototype (branch `claude/always-on-timetables`, `prototype/always-on`) searches region by region with files and a reader of its own. Question: does the pattern format (`engine/PATTERN-FILE.md`) make that faster or smaller?

**Answer:** smaller yes, faster no. The prototype's files should stay. One part is worth taking over: each footpath stored once (last section).

## What was compared

14 countries cut into 33 regions (own cut with the prototype's `part2.py`; six of them tiny) and the shared table, once in the prototype's files, once as patterns, from the same trips. WebAssembly under Node, one thread, made-up values handed over at 4 of 5 crossings, 8 starting stations. Milliseconds, best of 3, weekday, all connections, summed over all files:

| | Prototype | Patterns, searched directly (regions only) | Patterns, unpacked into the prototype's ride table |
|---|---|---|---|
| Download, all kinds of day, both tickets | 12.06 MB | 9.40 MB | 9.40 MB |
| Unpack and prepare | 1,049 | about the same (1,063 against 1,082) | 1,525 |
| Search to the place | 2,638 | 3,452 against 2,713 | 2,720 |
| Search from the place | 2,366 | 3,440 against 2,591 | 2,434 |
| Engine memory, all added up | 1,770 MB | 1,416 against 1,684 MB | 2,190 MB |

"Against": the prototype's figure from the same run. The machine varies by 10 to 15%.

**With three different kinds of day** (Saturday, with Friday and Sunday beside it) the prototype builds three tables and the direct search needs none: unpacking and one search 3.1 s against 3.3 s. Every further place is slower again.

**Same values:** 26.4 million hourly values and 0.55 to 0.97 million crossing values per run for the direct search, 27.0 and 0.60 to 1.04 million for the table; three sets of days (table: one of them D-Ticket). All hourly values equal. The direct search gave no value, or a later one, at 283 and 287 crossings in two of the runs. Probably the prototype lets a trip that stands at a crossing go on with the next day's trip there; not looked into, and no hourly value changed. The table gives the same as the prototype there too.

**Not tested:** the marks of the real shared table, the shared table with the direct search (it has more crossings than the 20-bit numbers allow), a browser, a phone.

## Why

A region has about 1.2 million rides a day. The sorted table of 12 bytes per ride then takes 15 MB and is read from front to back, which is as good as it gets. Putting rides in order during the search costs more than it saves. For Germany as one block the two were nearly even (1.58 against 1.46 s).

The smaller download: 2.66 MB less are 2.1 s at 10 Mbit/s, 0.4 s at 50 and 0.1 s at 200. The extra unpacking is about 0.5 s on this machine and, estimated with four times that, 2 s on a phone, divided among the helpers. So it only helps on slow connections, and only for the last regions.

## Worth taking over: each footpath once

The prototype stores every walk in both directions: 1.69 of its 12.06 MB. All but a few hundred of 847,000 walks are the same both ways. Stored once, from the lower station number, with the few others in a list, they take 0.78 MB: **0.9 MB less**. Writer: `footpath_streams` in `package_regions.py`; reader: the two passes in `open_part` (`pattern_table.h`).

## Files

- `pattern-format.patch`: the format with separate marks for the D-Ticket, crossings and the direct search (against commit 96d0ade; `git apply`). The engine on this branch is unchanged.
- `package_regions.py`: writes the region files (belongs in `prep/`). `trips-for-build.txt`: the lines for `build.cpp`, before the trips are sorted, that write its input.
- `pattern_table.h`: unpacks such a file into the prototype's table.
- `compare.mjs`: the comparison. LAB is a folder with `rf` (files of `build.cpp`), `rp` (of `package_regions.py`), `eu` (of `dump.mjs`) and the three engines.
