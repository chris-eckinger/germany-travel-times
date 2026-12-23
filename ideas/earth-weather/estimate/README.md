# The estimate as a module

`estimate.js` gives every hexagon of size 7 a travel time without a search (method: 1d in `ideas/earth-weather.md`). Only the usual average (6-10 h 40%, 10-16 h 20%, 16-20 h 40%), Monday to Thursday, all connections, 14 countries of the trial data (78 of the 322 regions: those with trains to one another). No other day, no D-Ticket yet.

**Files** (`data/`, 4.1 MB, served as `estimate/`): `about.json`, `from.bin` or `to.bin` (1 MB each, one per direction), and per region of a place `place-from-R.bin` or `place-to-R.bin` (14 kB on average). One place loads 1.0 MB, the 49 places 1.7 MB.

**Calls**

- `createEstimate({ folder, nearKilometres = 100, onReady })`: `onReady()` comes whenever something more can be estimated.
- `ask(key, { direction, region, cell, latitudeE7, longitudeE7 })` per place: `region` = number in the regions index, `cell` = which size-7 hexagon of that region, counted in the order of its tiles (`position >>> 6`, each once).
- `fits({ kindOfDay, ticketMode }, shares)`: whether these hours can be estimated.
- `sumFor([[key, weight], ...], region, latitudeE7, longitudeE7)` with the points of the region's class a tiles: `{ sums, weight, near }` or null while files are missing. `sums` = weighted sum of minutes per cell (NaN: no estimate), `near` = weight of the places closer than 100 km. Only what changed since the last call is worked out.
- `forget(keep)`: drops places.

One number per cell, not 24 hours. A tile takes the value of its cell. `trial-page.patch` (on 89b5fed) shows one way to use it: exact sum where searched + estimate for the places still missing; no colour where more than a quarter of the weight is nearer than 100 km. Its change of how station times are handed to the tile workers is only there for the measurement.

`cellmap.mjs` and `write_patterns.py` make the files from the exported input data; `assemble.sh` and `measure_view.js` run the page.
