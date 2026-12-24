#!/bin/bash
# One pair of countries joined from the finished folders in country-data/, nothing else needed: LINKS.md says how and what to look at.
#
#   ./link_pair.sh <first> <second> [again]      first and second as in countries.json (Germany before all): the second one holds the link
#
# Pairs across the sea need more settings, because the paths of the other country end far from those of this one:
#   MERGE_MARGIN=4                              the first country's paths count up to 4 degrees around the second's (0.35 cuts Dublin and Belfast off)
#   SECOND_STRIP=border-strip-ports.bin         the file with the second country's paths, where it has several
#   MORE_STRIPS="country-data/a/x.bin ..."      more files with paths to be put in
#
# KEEP=network     also puts back the live walks that the new link lost (walking/keep_live_link_walks.py), timed on the paths of this run. After a second pass only.
#
# Result: country-data/<second>/link-<first>/. "again": the second pass, after all pairs of these countries with third ones lie in data/ too.
set -euo pipefail
cd "$(dirname "$0")"
first=$1; second=$2; again=${3:-}
python3 -I -c "
import json, sys
names = ['germany', *json.load(open('countries.json'))['neighbours']]; first, second = sys.argv[1:]
assert names.index(first) < names.index(second), f'the other way round: {second} stands before {first}'" "$first" "$second"
# one pair at a time in one checkout: pairs share the work folder of their second country, and Germany's paths are changed for every pair
mkdir -p data; exec 9> data/link_pair.lock
flock -n 9 || { echo "another pair is running in this checkout, waiting for it"; flock 9; }
unpack() {        # days, stations, own walks, outline and paths, once
  [ ! -e "data/$1/work/unpacked" ] || [ -n "$(find "country-data/$1/built" "country-data/$1/tiles" -newer "data/$1/work/unpacked" -type f | head -1)" ] || return 0
  [ -e "country-data/$1/built/trip-facts-weekday.tsv.gz" ] && [ -e "country-data/$1/tiles/tiles.json" ] || { echo "country-data/$1 is not complete"; exit 1; }
  mkdir -p "data/$1/work"
  python3 -I prep/unpack_built.py "country-data/$1/built" "data/$1/built"
  python3 -I walking/unpack_country.py "country-data/$1" "data/$1/work" "$2"
  rm -rf "data/$1/tiles"; cp -r "country-data/$1/tiles" "data/$1/tiles"
  touch "data/$1/work/unpacked"
}
if [ "$first" = germany ]; then
  strip=$second; [ -e "country-data/germany/paths/$second.bin" ] || strip=luxembourg      # no border and no stop of the second country in Germany: any small one will do
  unpack germany "paths/$strip.bin"
  # another neighbour's paths may lie there from the pair before
  [ "$(cat data/germany/work/walk_graph/of 2>/dev/null)" = "$strip" ] || python3 -I walking/border_strip.py unpack "country-data/germany/paths/$strip.bin" data/germany/work/walk_graph
  echo "$strip" > data/germany/work/walk_graph/of
  mkdir -p data/built data/walking/work; [ -e data/built/native ] || ln -s ../germany/built data/built/native
  [ -e data/walking/work/germany_land.geojson ] || ln -s ../../germany/work/land.geojson data/walking/work/germany_land.geojson        # the checks look there
else
  unpack "$first" border-strip.bin
fi
unpack "$second" "${SECOND_STRIP:-border-strip.bin}"
# the outlines of the other countries around say which stops lie in a third country
for other in germany $(python3 -I -c "import json; print(*json.load(open('countries.json'))['neighbours']['$second'].get('links', []))"); do
  [ -e "data/$other/work/land.geojson" ] || [ -z "$(ls "country-data/$other"/land.geojson* 2>/dev/null)" ] || python3 -I walking/unpack_country.py --outline "country-data/$other" "data/$other/work"
done
mkdir -p data/walking/work; [ -e data/walking/work/germany_land.geojson ] || ln -s ../../germany/work/land.geojson data/walking/work/germany_land.geojson        # the joining looks there, for pairs without Germany too
# The paths of every third country joined with both: from Germany to Clervaux, or to a Belgian file's stop in Maastricht, the way leads through it
THIRD_GRAPHS=""; THIRD_LANDS=""
for third in $(python3 -I -c "
import json, sys
links = {name: value.get('links', []) for name, value in json.load(open('countries.json'))['neighbours'].items()}; first, second = sys.argv[1:]
joined = lambda a, b: a in links.get(b, []) or b in links.get(a, [])
print(*[name for name in ['germany', *links] if name not in (first, second) and joined(name, first) and joined(name, second)])" "$first" "$second"); do
  for strip in $([ "$third" = germany ] && echo "country-data/germany/paths/$first.bin country-data/germany/paths/$second.bin" || ls country-data/"$third"/border-strip*.bin 2>/dev/null); do
    [ -e "$strip" ] || continue
    folder=data/third-paths/$third-$(basename "$strip" .bin)
    [ -e "$folder/graph.json" ] && [ ! "$strip" -nt "$folder/graph.json" ] || python3 -I walking/border_strip.py unpack "$strip" "$folder"
    THIRD_GRAPHS=${THIRD_GRAPHS:+$THIRD_GRAPHS,}$folder
  done
  [[ $THIRD_GRAPHS == *third-paths/$third-* ]] || continue
  [ -e "data/$third/work/land.geojson" ] || python3 -I walking/unpack_country.py --outline "country-data/$third" "data/$third/work"
  THIRD_LANDS=${THIRD_LANDS:+$THIRD_LANDS,}$third=data/$third/work/land.geojson
done
for strip in ${MORE_STRIPS:-}; do
  folder=data/more-paths/$(basename "$(dirname "$strip")")-$(basename "$strip" .bin)
  [ -e "$folder/graph.json" ] && [ ! "$strip" -nt "$folder/graph.json" ] || python3 -I walking/border_strip.py unpack "$strip" "$folder"
  THIRD_GRAPHS=${THIRD_GRAPHS:+$THIRD_GRAPHS,}$folder
done
echo "paths of third countries: ${THIRD_GRAPHS:-none}"
export THIRD_GRAPHS THIRD_LANDS
export JOIN_WITH=$first PARTNERS=$first
before=$(sha256sum "data/$second/link-$first/link-stations.bin" 2>/dev/null | cut -d" " -f1 || true)
./build_country.sh "$second" joining
./build_country.sh "$second" walking        # always: the working files of the walks belong to the pair calculated last
./build_country.sh "$second" ticket         # Luxembourg, the Netherlands and others count for the ticket too, not only Germany
python3 -I - "data/$second/link-$first" <<'PYTHON'
import os, sys
sys.path.insert(0, "prep")
from container import read_container
files = [f"{sys.argv[1]}/link-ticket-{size}.bin" for size in ("coarse", "fine")]
if all(os.path.exists(path) for path in files) and not any(len(read_container(path)[1]["access_seconds"]) for path in files):
    print("no station with the ticket can be reached on foot across this border: no ticket files")
    for path in files:
        os.remove(path)
PYTHON
rm -rf "country-data/$second/link-$first"; cp -r "data/$second/link-$first" "country-data/$second/link-$first"
ls -l "country-data/$second/link-$first"
if [ -n "$again" ]; then [ "$before" = "$(sha256sum "data/$second/link-$first/link-stations.bin" | cut -d" " -f1)" ] && echo "second pass: the same stations as before" || echo "second pass: STATIONS CHANGED, compare link-report.txt"; fi
python3 -I checks/link_against_live.py "$first" "$second"
python3 -I checks/link_walks_lost.py "$first" "$second"
if [ "${KEEP:-}" = network ]; then
  walk=data/$second/work/walk; [ "$first" = germany ] || walk=data/$second/work/walk-$first
  graph=$walk/joint_graph; [ -e "$graph" ] || graph=data/$second/work/joint_graph          # as in build_country.sh, step walking
  python3 -I walking/keep_live_link_walks.py "$first" "$second" --network "$graph" "$walk" $(python3 -I -c "import json, sys; print(json.load(open('countries.json'))['neighbours'][sys.argv[1]].get('walking_options', ''))" "$second") | tail -4
fi
echo "READY: country-data/$second/link-$first"
