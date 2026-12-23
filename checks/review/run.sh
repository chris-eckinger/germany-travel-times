#!/bin/sh
# Reviewer's test (20 Dec 2026): five door-to-door journeys, all 24 hours, both directions of the engine, against a plain
# forward search on hops taken straight from the raw feed tables. Run from the project folder after `sh engine/build.sh`
# and the data builds of prep/ and walking/. About 2 minutes, 3 GB of memory. Ends with PASSED or FAILED per kind of day.
# Result on 20 Dec 2026: 240 of 240 hourly values identical (weekday 96, friday 96, sunday 48).
set -e
B=checks/build/review
mkdir -p $B/tmp
python3 -I checks/review/export_hops.py data/work/feed.duckdb $B
node --max-old-space-size=6000 checks/review/engine_values.mjs
cc -O2 -Wall -Wextra -o $B/reference_search checks/review/reference_search.c
$B/reference_search $B/hops-weekday.i32 $B/hops-weekday.i32 $B/hops-weekday.i32 $B $B/journeys-weekday.txt
$B/reference_search $B/hops-weekday.i32 $B/hops-friday.i32 $B/hops-saturday.i32 $B $B/journeys-friday.txt
$B/reference_search $B/hops-saturday.i32 $B/hops-sunday.i32 $B/hops-weekday.i32 $B $B/journeys-sunday.txt
