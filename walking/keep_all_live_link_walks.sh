#!/bin/bash
# keep_live_link_walks.py for every link of the published site that lies in country-data/, once all links are there; changes the link folders.
#   walking/keep_all_live_link_walks.sh --same-paths        (docs/ has to hold the published countries). A second run changes nothing. Afterwards checks/links_fit.py.
# Only where the paths and the points of the stations are those of the live version: the earlier times come back. Otherwise KEEP=network ./link_pair.sh, pair by pair.
set -euo pipefail
cd "$(dirname "$0")/.."
[ "${1:-}" = --same-paths ] || { echo "STOPPED: with other paths than in the live version use KEEP=network ./link_pair.sh <first> <second>; with the same ones say --same-paths"; exit 1; }
python3 -I -c 'import json; [print(*link["countries"]) for link in json.load(open("docs/countries.json"))["links"]]' | while read -r first second; do
  [ -d "country-data/$second/link-$first" ] || { echo "$first - $second: no link here"; continue; }
  echo "$first - $second: $(python3 -I walking/keep_live_link_walks.py "$first" "$second" --same-paths < /dev/null | grep "left out\|put back" | tr '\n' ';')"
done
