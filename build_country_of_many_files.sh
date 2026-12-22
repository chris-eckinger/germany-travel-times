#!/bin/bash
# The timetable of a country whose operators publish separately (countries/<country>-sources.json), standing alone.
#
#   ./build_country_of_many_files.sh <country> <complete|cleared> [read|merge|timetable] ...      without a step: all of them
#
# cleared: only the sources with "cleared": true. Only what is made from them may be published. complete: all sources; it stays on
# the machine. Needs the files in data/<country>/raw/sources (NeTEx files turned into GTFS by prep/netex_to_gtfs.py) and
# data/<country>/work/land.geojson (step "tiles" of build_country.sh). Results: data/<country>/<complete|cleared>/built and timetable.zip.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; version=$2; shift 2
steps=${*:-read merge timetable}
data=data/$country; work=$data/$version/work; built=$data/$version/built; zip=$data/$version/timetable.zip; sources=countries/$country-sources.json
setting() { python3 -I -c "import json,sys; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$built"
for step in $steps; do
  echo "== $country, $version: $step"
  case $step in
    read) python3 -I prep/merge_operator_feeds.py read "$sources" "$data/raw/sources" "$data/work/sources" ;;
    merge) python3 -I prep/merge_operator_feeds.py merge "$sources" "$data/work/sources" "$work" "$country" "$zip" $([ "$version" = cleared ] && echo --only-cleared) ;;
    timetable)
      rm -rf "$work/feed.duckdb" "$work/feed"; mkdir -p "$work/feed"; unzip -qo "$zip" -d "$work/feed"
      python3 -I prep/load_feed.py "$work/feed" "$work/feed.duckdb" "$work" "$(date -r "$zip" +%Y%m%d)"; rm -r "$work/feed"
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$built"
      python3 -I prep/build_change_times.py "$zip" "$work/feed.duckdb" "$built/change-times.bin"
      if [ -e "$data/work/platforms.json" ]; then python3 -I prep/count_platforms.py add "$data/work/platforms.json" "$work/feed.duckdb"; fi
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$built" "$built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$built" "$country" "$country=$data/work/land.geojson"; done ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
