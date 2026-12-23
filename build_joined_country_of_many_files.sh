#!/bin/bash
# The whole way from the operators' timetable files to the finished links, in one command, for a country whose operators publish separately.
#
#   PARTNERS="germany france" ./build_joined_country_of_many_files.sh <country> <complete|cleared> [timetable|joining|walking|check] ...      without a step: all
#
# PARTNERS: the neighbours to join with; each must lie ready in data/<neighbour>/built and work (Germany: data/built/native, data/walking).
# A neighbour that was delivered finished is put there by prep/unpack_built.py and walking/unpack_country.py.
# complete: also sources whose licence is not cleared; nothing made from them may be published (see build_country_of_many_files.sh).
# New timetable of a neighbour: "joining check" is enough while its stations keep their numbers. New stations, tiles or walk program: "joining walking check".
set -euo pipefail
cd "$(dirname "$0")"
country=$1; version=$2; shift 2
steps=${*:-timetable joining walking check}
data=data/$country; work=$data/work; mkdir -p "$work"
export PARTNERS=${PARTNERS:-germany}
sea=$(python3 -I -c "import json; print(json.load(open('countries.json'))['neighbours']['$country'].get('sea_border', ''))")
for step in $steps; do
  echo "== $country with $PARTNERS: $step"
  case $step in
    timetable)
      ./build_country_of_many_files.sh "$country" "$version" tiles read merge timetable
      ln -sfn "$version/built" "$data/built"; ln -sfn "../$version/work/feed.duckdb" "$work/feed.duckdb" ;;
    joining) JOIN_WITH=$PARTNERS ./build_country.sh "$country" joining ;;
    walking)
      ./build_country.sh "$country" tiles walking
      # the lists for the Deutschlandticket, where the country has a rule for it
      [ "$(python3 -I -c "import json; print(json.load(open('countries.json'))['neighbours']['$country'].get('ticket_rule', ''))")" = nowhere ] || ./build_country.sh "$country" ticket
      if [ "$sea" = True ]; then      # the country's own walks too may not lead over the sea
        cp "$(ls "$work"/walk*/own_stations.bin | head -1)" "$work/own_stations.bin"; [ -e "$work/walk/own_stations.bin" ] || cp "$work/own_stations.bin" "$work/walk/"
        python3 -I walking/pack_own_tables.py "$work/tiles_on_land" "$work/walk/own" "$data/tiles" "$work/joint_graph" "$work/land.geojson" "$work/outline.geojson" > "$work/pack.log"
        python3 -I walking/add_timetable_walks.py "$data/tiles/footpaths.bin" "$data/built"
      fi ;;
    check)
      for other in $PARTNERS; do
        lost=$(python3 -I checks/countries_lost.py "$other" "$country" | tail -1); echo "$other: $lost"
        [[ $lost == *": 0" ]] || { echo "STOPPED: a ride is lost, see checks/countries_lost.py $other $country"; exit 1; }
        python3 -I checks/countries_walks.py "$other" "$country" | tail -2
      done ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
