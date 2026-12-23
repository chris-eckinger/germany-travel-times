#!/bin/bash
# Builds Ireland with Northern Ireland, or Great Britain, from the raw files. build_country.sh cannot: several timetable files, no German border.
#   countries/british-isles/build.sh <ireland|great-britain> [timetable|tiles|walking] ...     without a step: all, in this order
# "tiles" of Ireland needs data/great-britain/work/{land_uk.geojson,tiles_uk.bin} (step "outline" of great-britain) for Northern Ireland.
# Raw files: countries/ireland.md and countries/great-britain.md.
set -euo pipefail
cd "$(dirname "$0")/../.."
country=$1; shift; steps=${*:-outline timetable tiles walking}
here=countries/british-isles; data=data/$country; work=$data/work; raw=$data/raw; osm=data/osmraw; gb=data/great-britain/work; ie=data/ireland/work
mkdir -p "$work/tmp" "$data/built"
days=$(python3 -I -c "import json; print(' '.join(f'{kind}={day}' for kind, day in json.load(open('countries.json'))['neighbours']['$country']['days'].items()))")
dates=$(echo "$days" | sed 's/[a-z]*=//g; s/ /,/g')
if [ "$country" = ireland ]; then relation=62273; extract=ireland; first=roi; zone=Europe/Dublin; else relation=62149; extract=uk; first=uk; zone=Europe/London; fi
for step in $steps; do
  echo "== $country: $step"
  case $step in
    outline)
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$osm/$extract.osm.pbf" "$work/walk_graph" $relation
      python3 -I walking/make_tiles.py germany "$work/walk_graph" $relation "$work/tiles_$first.bin" "$work/land_$first.geojson" "$work/whole_$first.geojson" ;;
    timetable)
      if [ "$country" = ireland ]; then
        python3 -I $here/load_files.py "$work/parts.duckdb" "$work" $days ireland=$raw/all/all.zip northern-ireland=$raw/ni/ni.zip ferries=$raw/ferry/ferry.zip other_weekdays=20270114,20270111,20270112
        python3 -I $here/merge.py "$work/parts.duckdb" "$work/feed.duckdb" 20261222 days=$dates
        feed=$work/feed.duckdb; built=$data/built; publisher="National Transport Authority"; address=https://www.transportforireland.ie/
      else
        regions=; zips=; for region in london scotland south-east south-west wales east-anglia east-midlands west-midlands yorkshire north-east north-west; do regions="$regions $region=$raw/regions/$region/feed.zip"; zips="$zips $raw/regions/$region/feed.zip"; done
        rail=$work/rail.zip
        python3 -I $here/read_network_rail.py "$raw/network-rail/schedule.cif.gz" "$raw/network-rail/naptan.csv" "$rail" "$dates"
        # holiday timetables, missing days and expired timetables of the buses; the two dates after the days: see the program
        python3 -I $here/choose_services.py "$work/services.csv" "$work" $days monday=20270111 before=20261223 $zips | tee "$work/services.log" | cut -c1-300
        python3 -I $here/load_files.py "$work/parts.duckdb" "$work" $days rail=$rail $regions "national=$raw/bus/all.zip@FlixBus" "services=$work/services.csv"
        export PREP_MEMORY=9GB
        publisher="Department for Transport"; address=https://www.gov.uk/guidance/find-and-use-bus-open-data
        feed=$work/feed.duckdb; built=$data/built
        python3 -I $here/merge.py "$work/parts.duckdb" "$feed" 20261222 days=$dates rail=$rail
      fi
      mkdir -p "$built"
      python3 -I prep/prepare_country.py "$country" "$feed"
      python3 -I $here/remove_copies.py "$feed"
      # stops in the wrong place or at an impossible time: Ireland's from a list, Great Britain's by a rule
      python3 -I prep/repair_stops.py "$feed" "countries/$country-repairs.json"; [ "$country" = ireland ] || python3 -I $here/spread_times.py "$feed"
      python3 -I $here/write_timetable.py "$feed" "$built/timetable.zip" $zone "$publisher" $address
      $here/service_days.sh "$country" "$feed" "$built"
      if [ "$country" = great-britain ]; then      # trips on demand that list a whole area
        python3 -I prep/listed_built.py "$built" "$work/listed"; python3 -I prep/unpack_built.py "$work/listed" "$work/unpacked"
        cp "$work/unpacked"/* "$built/"; rm -r "$work/listed" "$work/unpacked"
      fi ;;
    tiles)
      python3 -I $here/split_land.py $gb/land_uk.geojson $gb/tiles_uk.bin $ie/land_roi.geojson $ie/tiles_roi.bin $gb $ie $osm/kontur_GB.gpkg $osm/kontur_IE.gpkg $gb/whole_uk.geojson $ie/whole_roi.geojson
      : > "$work/none.bin"
      residents=$osm/kontur_GB.gpkg; [ "$country" = great-britain ] || residents=$work/residents.gpkg
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/none.bin" "$residents" 20 "$work/tiles" "$work/whole.geojson" ;;
    walking)
      built=$data/built; tables=$data/tiles; walk=$work/walk; graph=$work/walk_graph; dry=$work/tiles
      if [ "$country" = ireland ]; then           # Northern Ireland's paths and lakes are in the extract of the United Kingdom
        graph=$work/joint_graph
        [ -e "$graph" ] || python3 -I walking/merge_walk_graphs.py "$work/walk_graph" $gb/walk_graph 0.6 "$graph"
        python3 -I $here/water_and_stations.py coastlines "$graph" "$work/walk_graph" $gb/walk_graph
        python3 -I walking/leave_out_water.py $osm/ireland.osm.pbf "$graph" "$work/land.geojson" "$dry" "$work/tiles_dry_first" "$built/stations.raw.bin"
        dry=$work/tiles_dry_first
      fi
      python3 -I walking/leave_out_water.py $osm/uk.osm.pbf "$graph" "$work/land.geojson" "$dry" "$work/tiles_on_land" "$built/stations.raw.bin"
      python3 -I $here/water_and_stations.py stations "$built/stations.raw.bin" "$work/own_stations.bin"
      rm -rf "$walk" "$tables"
      (cd walking && cargo build --release)       # an older program has other limits
      python3 -I walking/connect_stops.py "$graph" "$work/own_stations.bin" "$work/land.geojson" "$work/connected_graph"
      walking/walks_by_line.sh "$built" "$work/connected_graph" "$work/tiles_on_land/tiles.bin" "$walk" --tiles-per-part 400000 --island-component-nodes 10
      # stops a tile lacks although they save it five minutes or more (walking/README.md, "Missing stops")
      rm -rf "$work/missing"; [ "$country" = great-britain ] && rounds=5 || rounds=10
      ROUNDS=${ROUNDS:-$rounds} CHECK=1 WALK_OPTIONS="--island-component-nodes 10" walking/missing_stops.sh "$built" "$work/connected_graph" "$work/tiles_on_land/tiles.bin" "$walk" "$work/tiles_on_land/population.bin" "$work/missing"
      rm -rf "$work/missing"
      python3 -I walking/pack_own_tables.py "$work/tiles_on_land" "$walk" "$tables" "$work/connected_graph" "$work/land.geojson"
      python3 -I walking/harbour_walks.py "$tables/footpaths.bin" "$built" "$work/connected_graph" "$work/own_stations.bin"
      python3 -I $here/count_tiles.py "$tables"
      # ferry ports with ships abroad: Dublin, Rosslare, Ringaskiddy, Belfast, Larne / Holyhead, Fishguard, Pembroke Dock, Birkenhead, Liverpool, Heysham, Cairnryan (2), Dover, Newhaven, Portsmouth, Poole, Plymouth, Harwich, Hull, North Shields; Ayr, a stop of the coach from Belfast
      if [ "$country" = ireland ]; then ports="53.3475,-6.2000 52.2530,-6.3370 51.8300,-8.3220 54.6358,-5.8813 54.8500,-5.7960"
      else ports="53.3070,-4.6310 52.0060,-4.9850 51.6970,-4.9470 53.4030,-3.0140 53.4660,-3.0280 54.0330,-2.9150 54.9850,-5.0340 54.9700,-5.0280 51.1260,1.3330 50.7930,0.0550 50.8110,-1.0880 50.7080,-1.9930 50.3650,-4.1580 51.9470,1.2550 53.7430,-0.2830 54.9920,-1.4490 55.4655,-4.6310"; fi
      python3 -I walking/border_strip.py pack "$graph" "$work/land.geojson" "$built/border-strip.bin" $ports ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
