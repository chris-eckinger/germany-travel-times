#!/bin/bash
# Step "paths" of rebuild_walks.sh with everything before and after it: fetch the map (trials/walk-maps.tsv, compared by checksum) and the heights, make the paths, delete both.
#
#   ./rebuild_paths.sh <country> ...            KEEP_GRAPH="france spain": countries whose whole graph is needed afterwards for "tables"; of the others only the border strips stay
#   STEP=main-roads ./rebuild_paths.sh <country> ...            the same for the step "main-roads" of rebuild_walks.sh, after its step "tables"
#
# Prints one checksum per border strip: the same country gives the same strips on every machine.
set -euo pipefail
cd "$(dirname "$0")"
for country in "$@"; do
  raw=data/$country/raw; mkdir -p "$raw/heights"; [ "${STEP:-paths}" = main-roads ] || rm -rf "data/$country/full"
  if [ ! -e "$raw/openstreetmap.osm.pbf" ]; then
    address=$(awk -F'\t' -v c="$country" '$1 == c {print $5}' trials/walk-maps.tsv); [ -n "$address" ] || { echo "$country: no address in trials/walk-maps.tsv, put the map there yourself"; exit 1; }
    curl -sS --fail --retry 5 -C - -o "$raw/map.part" "$address"
    [ "$(md5sum < "$raw/map.part" | cut -d' ' -f1)" = "$(awk -F'\t' -v c="$country" '$1 == c {print $2}' trials/walk-maps.tsv)" ] || { echo "$country: ANOTHER MAP than in trials/walk-maps.tsv, stopped"; exit 1; }
    mv "$raw/map.part" "$raw/openstreetmap.osm.pbf"
  fi
  python3 -I -c "import json, sys; print(*json.load(open('trials/heights-by-country.json'))[sys.argv[1]], sep='\n')" "$country" > "$raw/heights.txt"
  while read -r name; do [ -e "$raw/heights/$name.tif" ] || echo "$name"; done < "$raw/heights.txt" | (cd "$raw/heights"; xargs -r -P 8 -I{} sh -c 'curl -sS --fail --retry 5 -o {}.part https://copernicus-dem-30m.s3.amazonaws.com/{}/{}.tif && mv {}.part {}.tif')
  [ "$(ls "$raw"/heights/*.tif | wc -l)" = "$(wc -l < "$raw/heights.txt")" ] || { echo "$country: heights missing"; exit 1; }
  if [ "${STEP:-paths}" = main-roads ]; then ./rebuild_walks.sh "$country" main-roads; rm -rf "$raw"; echo "MAIN ROADS DONE: $country"; continue; fi
  ./rebuild_walks.sh "$country" paths
  sha256sum $(find "country-data/$country" country-data/great-britain/border-strip-paris.bin -name "*.bin" \( -path "*/paths/*" -o -name "border-strip*" \) | sort -u) "country-data/$country/built/stations.walk.bin" | cut -c1-16,65-
  # Romania's step "tables" reads the map once more for its wide waters
  if [[ " ${KEEP_GRAPH:-} " == *" $country "* ]]; then rm -rf "$raw/heights"; [ "$country" = romania ] || rm -rf "$raw"; else rm -rf "$raw" "data/$country/full"; fi
  echo "PATHS READY: $country"
done
