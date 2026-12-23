# Which change times a timetable was planned for

The result: `ideas/planned-changes.md`. All scripts read the environment variable `WORK`, a folder with the published files in `docs/data/` and an empty folder `ct/`.

| File | What it does |
|---|---|
| `gaps.py COUNTRY ...` | minutes from every train to the next one in another direction, against chance |
| `split.py COUNTRY ...` | the same with ranges (stations drawn again 300 times), and trips that end and begin at the same station apart |
| `modes.py COUNTRY ...` | control: the same between bus and train and from bus to bus |
| `examples.py COUNTRY ...` | short changes that come back at least four times a day, for reading |
| `verdict.py COUNTRY ...` | too long, too short or fitting, per country and value, with ranges |
| `shorter_changes.mjs` | travel times with other change times, on the real engine. Put it into `trials/tile-step/` of a copy of the new version; it takes the unpacked files that `trials/rank-lookup/data.py` makes, with the coarse tiles as `mixed.raw.bin`, and as last argument a JSON list of `[name, change_rows, change_row]` |
