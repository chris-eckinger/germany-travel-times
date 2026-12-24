# Light names: the first search without the large station files

Belongs to `ideas/genetics-search.md`, "The first search waits for the wrong thing".

**`light_names.patch`** is meant for the page. It needs step B (`10cf0695`): made on it, and it also applies to `4ab0d4b7` with step B merged. Without step B it does not apply. `git apply trials/light-names/light_names.patch`

| File | What changes |
|---|---|
| `prototype/trains_per_station.py` | also writes `trainstations*.json`. `pack_trial.py` runs it already, and with it `pack_all.sh`: nothing more to call, and a new country is in it by itself |
| `web/search.js` | the first search takes these files; the large ones only for stops when the address search does not answer, or when the small ones are missing. Order as in "First letters" |
| `web/main.js` | touching the search field loads the small files, not the 13 MB |
| `checks/station_order.mjs` | the same 18 questions with the small files, and 300 names against the large ones. Runs at the end of `pack_all.sh` |

**Licences.** A source whose licence asks for the same licence for what is made from it gets a file of its own. This is read from the licence named in `countries.json`, not from a list of countries: today Slovenia (CC BY-SA), France (ODbL) and the additional set of Paris and Lyon.

| File | Train stations | Over the line |
|---|---|---|
| `trainstations.json` | 21,140 | 281 kB |
| `trainstations-france.json` | 3,349 | 47 kB |
| `trainstations-set-paris-lyon.json` | 471 | 7 kB |
| `trainstations-slovenia.json` | 266 | 4 kB |

**`browser.mjs`** measures in Chromium, as a fresh visitor with a slowed line. The address search is a stand-in in the program that always answers "Karlsruhe"; nothing is sent to the public one.
