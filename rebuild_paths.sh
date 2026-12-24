#!/bin/bash
# Step "paths" of rebuild_walks.sh with everything before and after it: fetch the map (trials/walk-maps.tsv, compared by checksum) and the heights, make the paths, delete both.
#
#   ./rebuild_paths.sh <country> ...            KEEP_GRAPH="france spain": countries whose whole graph is needed afterwards for "tables"; of the others only the border strips stay
#   STEP=main-roads ./rebuild_paths.sh <country> ...            the same for the step "main-roads" of rebuild_walks.sh, after its step "tables"
#   STEP=empty-tiles ./rebuild_paths.sh <country> ...           stops for tiles without a walk, result in trials/lost-walks/<country>.npz (needs the neighbours' border strips)
#
# Prints one checksum per border strip: the same country gives the same strips on every machine.
set -euo pipefail
cd "$(dirname "$0")"
fetch_map() {          # <country> <file>: the map of trials/walk-maps.tsv, compared by checksum
  local address; address=$(awk -F'\t' -v c="$1" '$1 == c {print $5}' trials/walk-maps.tsv); [ -n "$address" ] || { echo "$1: no address in trials/walk-maps.tsv, put the map there yourself"; exit 1; }
  # a file that is complete already is not asked for again
  [ -e "$2" ] && [ "$(md5sum < "$2" | cut -d' ' -f1)" = "$(awk -F'\t' -v c="$1" '$1 == c {print $2}' trials/walk-maps.tsv)" ] && return
  curl -sS --fail --retry 5 -C - -o "$2" "$address"
  [ "$(md5sum < "$2" | cut -d' ' -f1)" = "$(awk -F'\t' -v c="$1" '$1 == c {print $2}' trials/walk-maps.tsv)" ] || { echo "$1: ANOTHER MAP than in trials/walk-maps.tsv, stopped"; exit 1; }
}
# Ireland's map ends at the border of the Republic; Northern Ireland is cut out of Great Britain's map and joined to it (needs osmium-tool).
# The cut keeps clear of Scotland. The two maps are minutes apart: of an object in two versions only the newer one stays.
with_northern_ireland() {
  fetch_map great-britain "$1/great-britain.part"; mv "$1/map.part" "$1/republic.osm.pbf"
  osmium extract --no-progress --overwrite --strategy smart --polygon walking/northern-ireland.geojson -f pbf -o "$1/north.osm.pbf" -F pbf "$1/great-britain.part"
  osmium merge --no-progress --overwrite -f pbf,history=true -o "$1/both.osm.pbf" "$1/republic.osm.pbf" "$1/north.osm.pbf"
  osmium time-filter --no-progress --overwrite -f pbf -o "$1/map.part" "$1/both.osm.pbf"
  echo "Ireland's map with the north: $(osmium fileinfo -e -g data.count.nodes "$1/both.osm.pbf") nodes in all versions, $(osmium fileinfo -e -F pbf -g data.count.nodes "$1/map.part") kept"
  rm "$1/great-britain.part" "$1/republic.osm.pbf" "$1/north.osm.pbf" "$1/both.osm.pbf"
}
for country in "$@"; do
  raw=data/$country/raw; mkdir -p "$raw/heights"; [ "${STEP:-paths}" = main-roads ] || rm -rf "data/$country/full"
  if [ ! -e "$raw/openstreetmap.osm.pbf" ]; then
    fetch_map "$country" "$raw/map.part"
    [ "$country" != ireland ] || with_northern_ireland "$raw"
    mv "$raw/map.part" "$raw/openstreetmap.osm.pbf"
  fi
  python3 -I -c "import json, sys; print(*json.load(open('trials/heights-by-country.json'))[sys.argv[1]], sep='\n')" "$country" > "$raw/heights.txt"
  while read -r name; do [ -e "$raw/heights/$name.tif" ] || echo "$name"; done < "$raw/heights.txt" | (cd "$raw/heights"; xargs -r -P 8 -I{} sh -c 'curl -sS --fail --retry 5 -o {}.part https://copernicus-dem-30m.s3.amazonaws.com/{}/{}.tif && mv {}.part {}.tif')
  [ "$(ls "$raw"/heights/*.tif | wc -l)" = "$(wc -l < "$raw/heights.txt")" ] || { echo "$country: heights missing"; exit 1; }
  if [ "${STEP:-paths}" = empty-tiles ]; then ./rebuild_walks.sh "$country" empty-tiles "$(awk -v c="$country" '$1 == c {print $2}' trials/lost-walks/earlier.txt)" "trials/lost-walks/$country.npz"; rm -rf "$raw" "data/$country/full"; echo "EMPTY TILES DONE: $country"; continue; fi
  if [ "${STEP:-paths}" = main-roads ]; then ./rebuild_walks.sh "$country" main-roads; rm -rf "$raw"; echo "MAIN ROADS DONE: $country"; continue; fi
  ./rebuild_walks.sh "$country" paths
  sha256sum $(find "country-data/$country" country-data/great-britain/border-strip-paris.bin -name "*.bin" \( -path "*/paths/*" -o -name "border-strip*" \) | sort -u) "country-data/$country/built/stations.walk.bin" | cut -c1-16,65-
  # Romania's step "tables" reads the map once more for its wide waters
  if [[ " ${KEEP_GRAPH:-} " == *" $country "* ]]; then rm -rf "$raw/heights"; [ "$country" = romania ] || rm -rf "$raw"; else rm -rf "$raw" "data/$country/full"; fi
  echo "PATHS READY: $country"
done
