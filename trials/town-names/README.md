# Town names in other languages

Belongs to `ideas/genetics-search.md`, "One gene, many names".

**`town_names.patch`**: made on step B (`19bdc606`), applies alone or after `trials/light-names/light_names.patch`.

| File | What changes |
|---|---|
| `web/townnames.js` (new, 25 kB, 11 kB over the line) | 724 towns, 1,736 other names |
| `web/search.js` | looks a name up there; the stations of the name as typed keep their place where one begins with it |
| `web/legal-notice.html`, `web/main.js` | names the source: GeoNames, CC BY 4.0 |
| `prototype/other_town_names.mjs` (new) | makes the table; only needed again when a country is added |

`pack_trial.py` follows the imports, so nothing has to be added there.

**The check.** `towns.py` (reads `gn/`, the files of GeoNames) writes `towns.json`; then `node synonyms.mjs <site folder> <web folder> towns.json missing.json`. About 30 s.

**Complete packing.** Tried on `19bdc606` with both patches, first the light names, then this one: `pack_all.sh` runs through, all 37 questions of `station_order.mjs` good.

**24 December, later:** `town_names.patch` is made anew for the interface session's 56b66084; only the place of the credit line in the legal notice had changed. The two search checks pass; the packing and the browser test were done with the version before.
