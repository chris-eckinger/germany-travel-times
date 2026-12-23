#!/bin/bash
# All files of the new page's map for a finished site, with its additional sets (Paris and Lyon), and a list of what the sets add:
#   prototype/files_with_sets.sh <checkout of the new page> <site folder> <empty target folder>
# <checkout>: the branch of the new page with new-page-2-additional-sets.patch in it (and new-page-1-ticket.patch before it).
# <site folder>: the final site, after prepare.sh of the always-on timetables, whose last step makes the sets' files for the search.
# Needs Node and up to 9 GB of memory; about a minute and a half with 19 countries. After it: pack_trial.py <site folder> <target folder> <trial folder> --other-days
set -euo pipefail
[ $# = 3 ] || { sed -n 2,6p "$0"; exit 2; }
page=$(cd "$1" && pwd); site=$(cd "$2" && pwd); mkdir -p "$3"; target=$(cd "$3" && pwd)
[ -z "$(ls -A "$target")" ] || { echo "STOPPED: $target is not empty"; exit 1; }
[ -f "$page/prototype/build_set_regions.mjs" ] || { echo "STOPPED: the patch for the sets is not in $page"; exit 1; }
sets=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1])).sets.map((set) => set.key).join(" ")' "$site/countries.json")
[ -n "$sets" ] || { echo "STOPPED: the site has no additional set"; exit 1; }
for key in $sets; do [ -f "$site/regions-set-$key.json" ] || { echo "STOPPED: regions-set-$key.json is missing; run prepare.sh for this site first"; exit 1; }; done
node --max-old-space-size=9000 "$page/prototype/build_regions.mjs" "$site" "$target"
for key in $sets; do node --max-old-space-size=9000 "$page/prototype/build_set_regions.mjs" "$site" "$target" "$target" "$key"; done
node - "$site" "$target" $sets <<'LIST'
const fs = require("fs"), [site, target, ...keys] = process.argv.slice(2), read = (name) => JSON.parse(fs.readFileSync(name, "utf8")), files = new Map();
for (const key of keys) {
  for (const name of fs.readdirSync(target)) if (name.startsWith("set-" + key)) files.set("regions-…/" + name, target + "/" + name);
  const search = "regions-set-" + key + ".json", ofSearch = JSON.stringify(read(site + "/" + search)), set = read(site + "/countries.json").sets.find((one) => one.key === key); files.set(search, site + "/" + search);
  for (const name of (ofSearch + JSON.stringify([set.stations, set.between])).match(/data\/[\w.\-/]+/g)) files.set(name, site + "/" + name);
}
let sum = 0; for (const [name, file] of files) { const { size } = fs.statSync(file); sum += size; console.log(String(size).padStart(9), name); }
console.log(`${files.size} files of the additional sets, ${(sum / 1e6).toFixed(2)} MB`);
LIST
