# Light names: the first search without the large station files

Belongs to `ideas/genetics-search.md`, "The first search waits for the wrong thing". Nothing here is used by the page. Made for the live page at `e5c1713f`.

- `make.mjs <docs> <folder with data.js without marks> <output folder>`: writes `trains.json` (22,663 train stations of all countries: name, place; 280 kB over the line) and `trains-paris-lyon.json` (4 stations, own licence). To be run at every update.
- `search.js.patch`: for `docs/page/search-032b0560d5.js`. File names still need the usual mark of the version, and `files.json` the two new entries.
- `browser.mjs <docs> <search.js> <output folder> <Mbit/s> <ms until the address search answers, or never> <question>`: Chromium, fresh visitor, line slowed down. The address search is a stand-in in the program that always answers "Karlsruhe"; nothing is sent to the public one.
- `same.mjs`: do the small and the large files give the same stations?
