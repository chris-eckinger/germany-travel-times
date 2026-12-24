# What a first wide view downloads

Result: `research/regions-and-shared-table.md`, last section. Stopped on 24 December before the runs at 25 Mbit/s were complete.

- `split.c`: takes an unpacked region file apart and writes it again with some of its rides (one kind of day, all but weekdays, night). With all rides the result is byte for byte the file it came from. `sizes.py`: this for all regions. `copy.py`: puts weekday files into a copy of a packed page.
- `bytes.js`: every file the page loads around the first place. `three.sh`: this over a slow line, for several copies of the page. `need2.py`, `table.py`: which of them the visible tiles needed, and when the last of those was there.

The programs were written for one run each; the folder names in them are fixed.
