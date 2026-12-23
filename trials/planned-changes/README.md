# Which change times a timetable was planned for

The result: `ideas/planned-changes.md`. All scripts read the environment variable `WORK`, a folder with the published files in `docs/data/` and an empty folder `ct/`.

| File | What it does |
|---|---|
| `gaps.py COUNTRY ...` | minutes from every train to the next one in another direction, against chance |
| `split.py COUNTRY ...` | the same with ranges (stations drawn again 300 times), and trips that end and begin at the same station apart |
| `modes.py COUNTRY ...` | control: the same between bus and train and from bus to bus |
| `examples.py COUNTRY ...` | short changes that come back at least four times a day, for reading |
| `marks.py FOLDER OUT.json` | the minimum change times out of the Czech line timetables (PDF files, not kept here); needs pypdf |
| `match.py` | these minutes against our stations |
| `verdict.py COUNTRY ...` | too long, too short or fitting, per country and value, with ranges |
| `britain.py TEXT` | the minutes out of the British national timetable (all tables as text, `pdftotext -raw`) against ours |
| `plan.py`, `shorter_changes.mjs` | travel times with other change times, on the real engine. Put `shorter_changes.mjs` into `trials/tile-step/` of a copy of the new version; it takes the unpacked files that `trials/rank-lookup/data.py` makes, with the coarse tiles as `mixed.raw.bin` and `plan.py`'s output as last argument |

Paths inside `match.py` and `plan.py` (`ct/...`) are those of the trial; `plan.py` expects the unpacked Czech stations in `ct/copy/data/czechia/`.
