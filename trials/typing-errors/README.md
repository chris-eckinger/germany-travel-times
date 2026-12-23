# Station search that forgives typing errors: how to build it in

`tolerant.mjs` has everything; nothing is downloaded and no index is built. Trial figures: idea 7 in `ideas/genetics-search.md`.

## Calling it

1. **Names, once, when the station files are there** (in `search.js`, before the first search among all stops). It replaces the names that the page works out one by one, which freezes a slow phone for seconds:
   - For every station file in the page's order (home country first): `await namesInSteps(name_offsets, names_utf8, names)`, always with the same array `names`.
   - Then once `completeNames(names, (station) => simplified(fullNameOf(stations, station)))`. It adds the towns of the main stations.
   - Then `stations.simplifiedNames = names`. Set it only when the list is complete, never half-filled.
2. **The search, only when today's search finds nothing** and the address search has not answered: `await tolerantSearchInSteps(names, simplified(question), rank, isStillWanted)`.
   - `rank(station)`: 0 for a train station, 3 for a stop.
   - It returns up to 28 station numbers, the best first: more than are shown, because one station can stand there several times. Leave out doubles and stations off the map as `searchStations` does, then keep the first 7.

## Stopping it

- `isStillWanted` is asked after every pause, about every 8 ms. When it gives `false`, the search returns `null`. In `search.js` that is `() => ticket === runningRequest`.
- `tolerantSearch` does the same in one go. It is for tests only: in the page it would hold everything up.
- `namesInSteps` cannot be stopped; it is needed for the next letter anyway. Start it once and keep the promise.

## Checks to repeat after building it in

- `node trials/typing-errors/page.mjs <site folder> 4`: "names prepared differently" must be 0, no line "DIFFERENT RESULTS", the page stands still for less than 0.1 s, the old search is given up.
- `node --max-old-space-size=8000 trials/typing-errors/try.mjs <site folder> all 120`: hits with and without errors.
- In the page itself: block the address search, type a wrong name letter by letter, and look at the list. A question that today's search answers must give the same list as before.
- On a real phone, which has not been tried: time and memory with every country on. Today's page also keeps all the names once all stops have been searched.
