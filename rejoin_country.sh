#!/bin/bash
# A new timetable for a country that is joined already: reads it, joins the country again with every neighbour that is built,
# and puts the trains through three or more countries together. No other country's own data and no walking table is touched;
# a country with walks across its borders needs the steps "walking" and "ticket" of build_country.sh afterwards.
#
#   ./rejoin_country.sh <country> <timetable.zip> <folder for the groups> <germany and the countries of the groups> ...
#
# Example: ./rejoin_country.sh poland <with-warsaw.zip> data/groups-poland germany czechia poland slovakia
# Afterwards read every link-report.txt and run checks/countries_lost.py and checks/countries_seams.py.
set -euo pipefail
timetable=$(realpath "$2"); cd "$(dirname "$0")"
country=$1; groups=$3; shift 3
# never replace a real file, only the link to one
[ ! -e "data/$country/raw/timetable.zip" ] || [ -L "data/$country/raw/timetable.zip" ] || [ "$(realpath "data/$country/raw/timetable.zip")" = "$timetable" ] || { echo "data/$country/raw/timetable.zip is a file of its own; move it away first"; exit 1; }
[ "$(realpath -m "data/$country/raw/timetable.zip")" = "$timetable" ] || ln -sfn "$timetable" "data/$country/raw/timetable.zip"
rm -f "data/$country/work/feed.duckdb"
./build_country.sh "$country" timetable joining
for later in $(python3 -I -c "
import json
every = json.load(open('countries.json'))['neighbours']; names = list(every)
print(*[name for name in names[names.index('$country') + 1:] if '$country' in every[name].get('links', ['germany'])])"); do
  [ ! -e "data/$later/built/stations.raw.bin" ] || JOIN_WITH=$country ./build_country.sh "$later" joining
done
rm -rf "$groups"; python3 -I prep/link_groups.py "$groups" "$@"
