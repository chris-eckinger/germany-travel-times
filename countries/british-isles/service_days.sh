#!/bin/bash
# Stations, change times and the four kinds of day of one country, from its feed.duckdb. Same steps as build_country.sh "timetable".
#   countries/british-isles/service_days.sh <country> <feed.duckdb> <output folder> [<zip with transfers.txt>]
# DUCKDB needs up to 9 GB for Great Britain: set PREP_MEMORY=9GB there, and run nothing else beside it.
set -euo pipefail
country=$1; feed=$2; built=$3; transfers=${4:-}
work=$(dirname "$feed"); tmp=$built/tmp; mkdir -p "$built" "$tmp"
land=${LAND:-$work/land.geojson}   # only marks stations by country; with the ticket rule "nowhere" the result does not depend on it
days=$(python3 -I -c "import json; value = json.load(open('countries.json'))['neighbours']['$country']; print(' '.join([*(f'{kind}={day}' for kind, day in value['days'].items()), *(['line_days=$country'] if 'line_days' in value else [])]))")
if [ -z "$transfers" ]; then       # no change times of the country's own: an empty table
  transfers=$tmp/none.zip; python3 -I -c "import sys, zipfile; zipfile.ZipFile(sys.argv[1], 'w').close()" "$transfers"
fi
python3 -I prep/select_service_days.py "$feed" "$tmp" $days
before=$work/station-ids-before.txt; [ -e "$before" ] || before=                # there: every station keeps its number, new ones stand at the end
python3 -I prep/build_stations.py "$feed" "$tmp" "$built"  $before
python3 -I prep/build_change_times.py "$transfers" "$feed" "$built/change-times.bin"
python3 -I prep/set_change_times.py "$country" "$feed" "$built" "$built/change-times.bin"
for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$feed" "$tmp" $kind "$built" "$country" "$country=$land"; done
rm -r "$tmp"
