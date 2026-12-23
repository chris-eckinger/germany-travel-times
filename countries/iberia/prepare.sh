#!/bin/bash
# Once per machine, before countries/iberia/build.sh: everything that depends on no timetable. About 10 minutes, 15 GB of memory.
# Needs data/{spain,portugal}/raw/{openstreetmap.osm.pbf,kontur_population.gpkg} and France as delivered in country-data/france.
set -euo pipefail
cd "$(dirname "$0")/../.."
(cd walking && cargo build --release)
python3 -I prep/unpack_days.py country-data/france/built data/france/built
mkdir -p data/france/delivered data/france/work; cp -r country-data/france/{tiles,land.geojson} data/france/delivered/
python3 -I countries/iberia/valid_outline.py country-data/france/land.geojson data/france/work/land.geojson
cp country-data/france/border-strip-south.bin data/france/delivered/border-strip.bin      # France comes with its border in two halves
python3 -I walking/unpack_country.py data/france/delivered data/france/work
before=data/france/work/tiles_coarse.bin; partner=data/france/work/walk_graph
for entry in spain:1311341 portugal:295480; do
  country=${entry%:*}; work=data/$country/work; mkdir -p "$work"
  [ -e "$work/walk_graph/graph.json" ] || walking/target/release/extract_walk_graph "data/$country/raw/openstreetmap.osm.pbf" "$work/walk_graph" "${entry#*:}"
  python3 -I walking/make_tiles.py germany "$work/walk_graph" "${entry#*:}" "$work/tiles_coarse.bin" "$work/land.geojson" "$work/outline.geojson"
  python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$before" "data/$country/raw/kontur_population.gpkg" 20 "$work/tiles" "$work/outline.geojson"
  python3 -I walking/country_alone.py cut "$work/tiles" -10          # Azores and Madeira
  python3 -I walking/merge_walk_graphs.py "$work/walk_graph" "$partner" 0.35 "$work/joint_graph"
  python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$work/border-strip.bin"
  before=$before,$work/tiles_coarse.bin; partner=$work/walk_graph
done
