# Trial: which stations after the first letters?

Belongs to `ideas/first-letters.md`. Nothing here is used by the page.

- `stations.py`: one entry per train station of the published countries: name, place, trains on a weekday, residents nearest to it. WORK points to a folder with the published data (`docs/data`), the coarse tiles (`ac/coarse`) and Germany's residents (`ac/pop.bin`). Writes `ac/s.json`.
- `letters.mjs LIST COUNTRY|all COUNT EXAMPLES station|town`: how many letters until the station meant is in the list, for the page's own `searchStations` and three other orders. Needs `search.js`, `settings.js`, `typing.js` and `data.js` of the page as `page/*.mjs` beside it, without the `?v=` marks.
