#!/bin/bash
# One pair of countries joined from the finished folders in country-data/, nothing else needed: LINKS.md says how and what to look at.
#
#   ./link_pair.sh <first> <second> [again]      first and second as in countries.json (Germany before all): the second one holds the link
#
# Result: country-data/<second>/link-<first>/. "again": the second pass, after all pairs of these countries with third ones lie in data/ too.
set -euo pipefail
cd "$(dirname "$0")"
first=$1; second=$2; again=${3:-}
python3 -I -c "
import json, sys
names = ['germany', *json.load(open('countries.json'))['neighbours']]; first, second = sys.argv[1:]
assert names.index(first) < names.index(second), f'the other way round: {second} stands before {first}'" "$first" "$second"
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
  mkdir -p data/built; [ -e data/built/native ] || ln -s ../germany/built data/built/native
else
  unpack "$first" border-strip.bin
fi
unpack "$second" border-strip.bin
# the outlines of the other countries around say which stops lie in a third country
for other in germany $(python3 -I -c "import json; print(*json.load(open('countries.json'))['neighbours']['$second'].get('links', []))"); do
  [ -e "data/$other/work/land.geojson" ] || [ -z "$(ls "country-data/$other"/land.geojson* 2>/dev/null)" ] || python3 -I walking/unpack_country.py --outline "country-data/$other" "data/$other/work"
done
export JOIN_WITH=$first PARTNERS=$first
# What the walks and the ticket walks were calculated for: the stations and the trips. If the second pass leaves both as they are, everything of the first pass
# stays. The step "ticket" must never run alone then: joint_graph and walk/ in the second country's folder belong to the pair made there last.
state() { cat "data/$second/link-$first"/link-{stations,weekday,friday,saturday,sunday}.bin 2>/dev/null | sha256sum; }
before=""; [ -z "$again" ] || before=$(state)
./build_country.sh "$second" joining
if [ -n "$again" ] && [ "$before" = "$(state)" ]; then echo "second pass: the same stations and trips as before, the walks stay"
else
  ./build_country.sh "$second" walking
  [ "$first" != germany ] || ./build_country.sh "$second" ticket
fi
rm -rf "country-data/$second/link-$first"; cp -r "data/$second/link-$first" "country-data/$second/link-$first"
ls -l "country-data/$second/link-$first"
echo "READY: country-data/$second/link-$first"
