# Trips that another trip makes needless

`run.py <country ...>` (environment: `WORK` = folder with `docs/data/`, as for `trials/planned-changes/gaps.py`) compiles `covered.c` and counts the trips for which one other trip of the same kind leaves every stop not earlier and reaches every stop not later. Result: 0.1 to 0.5% of the trips, not worth building. See `ideas/genetics-search.md`, "Needless trips and companies compared".
