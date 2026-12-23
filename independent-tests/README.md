# Independent tests

**Before every timetable update, for every country:** `python3 feedcheck.py NAME FILE.zip WORK_FOLDER DECEMBER_DAY SAMPLE_DAY` (needs `duckdb`; days as YYYYMMDD) lists trips that end without a counterpart, operators and lines that shrink, and trains whose calendars all started before the timetable change.
`python3 thinned_lines.py FILE.zip WORK_FOLDER NORMAL_DAY SAMPLE_DAY OUT.csv` writes the lines below half of a normal day; results so far in `thinned/`.
`oplist.py` and `inmap.mjs` then check trip by trip whether the published map has a replacement. A hit is a question, not a fault: works, holidays and new networks look the same.
