# Lines cut in two at an ordinary station

- `cut_trips.patch`: for `prep/` (state of `claude/timetable-rules`): trains that end at a station and start there again within 5 minutes, same company and line, not turning back, count as one trip where a source says that the train goes on (list `OPEN_CUTS` in `cut_trips.py`). All other places that fit are printed as "not joined". Run on the German timetable, that step alone, not a whole build: 256 trips joined on a weekday, 176 of them the S5 at Hamburg-Neugraben.
- `find_cuts.py <timetable.duckdb> <weekday.bin> <pairs.json>`: the pairs as numbers of the packed table, buses and trams too.
- `cut_lines.mjs`: every such line, to its end from all stops before the cut, with and without joining.
- `one_line.mjs`: one line, for the residents of an area.

Results: `ideas/genetics-search.md`, "One train in two halves".
