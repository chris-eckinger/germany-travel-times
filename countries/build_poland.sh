#!/bin/sh
# Builds Poland alone, without the joining to Germany. Run it in the repository's main folder.
#   countries/build_poland.sh <cleared|warsaw|complete> [merge|timetable|water|walking|package]...
# Needs in data/poland/raw: feeds/<file>/gtfs.zip for the entries of countries/poland-sources.json, openstreetmap.osm.pbf,
# kontur_population.gpkg; in data/poland/work: walk_graph, tiles_coarse.bin, land.geojson and tiles (make_tiles.py and
# make_country_tiles.py with the whole outline, and an empty file in place of Germany's tiles), and germany_outline.geojson (OpenStreetMap relation 51477).
# "cleared" uses only files whose licence was read at the source; only that version may be published.
# "warsaw" adds Warsaw's city transport to it: package and publish it only after the owner has read ZTM's terms and agreed.
set -eu
variant=$1; shift
raw=data/poland/raw; base=data/poland/work
case $variant in cleared) data=data/poland-cleared; only=--cleared-only ;; warsaw) data=data/poland-warsaw; only='--cleared-only --also=warszawa' ;; complete) data=data/poland; only= ;; *) exit 1 ;; esac
work=$data/work; outlines=germany=$base/germany_outline.geojson,poland=$base/land.geojson
mkdir -p "$work/tmp" "$data/raw" "$data/built"
for step in ${*:-merge timetable water walking package}; do
  echo "== Poland, $variant: $step"
  case $step in
    merge) python3 -I prep/merge_feeds.py countries/poland-sources.json $raw/feeds "$data/raw/timetable.zip" "$data/built/sources.json" $only ;;
    timetable)
      rm -rf "$work/feed" "$work/feed.duckdb"; mkdir -p "$work/feed"; unzip -qo "$data/raw/timetable.zip" -d "$work/feed"
      python3 -I prep/load_feed.py "$work/feed" "$work/feed.duckdb" "$work/tmp" 20270107
      rm -r "$work/feed"
      python3 -I prep/prepare_country.py poland "$work/feed.duckdb"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" weekday=20270107 friday=20270108 saturday=20270102 sunday=20270103
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$data/raw/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py poland "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" poland "$outlines"; done ;;
    water) python3 -I walking/leave_out_water.py $raw/openstreetmap.osm.pbf $base/walk_graph $base/land.geojson $base/tiles "$work/tiles_on_land" "$data/built/stations.raw.bin" ;;
    walking)
      rm -rf "$work/walk"
      python3 -I walking/pack_country.py prepare "$data/built/stations.raw.bin" "$work/own_stations.bin"
      walking/target/release/build_walking_tables $base/walk_graph "$work/tiles_on_land/tiles.bin" "$work/own_stations.bin" "$work/walk" --stations-per-node 6
      python3 -I walking/pack_country.py finish "$work/tiles_on_land" "$work/walk" "$data/tiles" ;;
    package)     # the ports with a ferry abroad: Świnoujście, Gdańsk
      [ "$variant" != complete ] || { echo "the complete version is not packaged"; exit 1; }
      out=country-data/poland; mkdir -p $out/built $out/tiles
      python3 -I walking/border_strip.py pack $base/walk_graph $base/land.geojson $out/built/border-strip.bin 53.9008,14.2588 54.4035,18.6811
      cp "$data/built/stations.bin" "$data/built/change-times.bin" "$data/built/sources.json" $base/land.geojson $out/built/
      for kind in weekday friday saturday sunday; do cp "$data/built/service-day-$kind.bin" "$data/built/trip-facts-$kind.tsv.gz" $out/built/; done
      cp "$data/raw/timetable.zip" $out/
      cp "$data"/tiles/* "$work/tiles_on_land/water-tiles.json" $out/tiles/ ;;
  esac
done
