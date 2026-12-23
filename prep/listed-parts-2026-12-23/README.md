# The parts of 23 December 2026

The programs that put Germany's lost on-demand stops and Sylt's weekend buses behind the last trip number of finished days, as they were run, kept as a record.
The normal preparation does the same now (`prep/wrong_places.py`, rule 4; `prep/select_service_days.py`, second fill date), so nobody needs them for a new build.

Run in a folder of its own, with `FEED` (unpacked timetable file) and `OLD_BUILT` (Germany's built folder before) in the environment, in this order:
`cand.py`, `look.py` (needs `prep/built_trips.py`), `plan.py 30`, `sylt.py`, `sylt2.py`, `sylt3.py`, `append.py` (writes `built2/`), and the checks `speed.py` and `cover.py`.
They look for `prep/` one folder above the working folder.
