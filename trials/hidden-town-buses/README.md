# How much too long are the times where the town buses are missing?

`hidden.mjs` takes the town buses out of 20 German towns that have them in the timetable and compares the times with and without. Inputs: the packed German timetable (`footpaths`, `stations`, `tiles`, `weekday`), the engine, `checks/engine_host.mjs` and residents per tile (32-bit floats). About two minutes. The last argument `all` takes out the regional buses too.

Results and limits: `ideas/genetics-search.md`, "How wrong is a map with a gap?".
