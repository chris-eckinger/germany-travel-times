#!/bin/bash
# keep_live_link_walks.py for every link of the published site that lies in country-data/, once all links are there; changes the link folders.
#   walking/keep_all_live_link_walks.sh        (docs/ has to hold the published countries). A second run changes nothing. Afterwards checks/links_fit.py.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -I -c 'import json; [print(*link["countries"]) for link in json.load(open("docs/countries.json"))["links"]]' | while read -r first second; do
  [ -d "country-data/$second/link-$first" ] || { echo "$first - $second: no link here"; continue; }
  echo "$first - $second: $(python3 -I walking/keep_live_link_walks.py "$first" "$second" < /dev/null | grep "left out\|put back" | tr '\n' ';')"
done
