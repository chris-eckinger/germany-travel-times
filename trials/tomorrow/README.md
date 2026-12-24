# How much of tomorrow does the search need?

`tomorrow.mjs` cuts tomorrow's timetable at several hours and compares time and travel times with the full search, for places drawn by residents. Inputs: the packed German timetable (`footpaths`, `stations`, `tiles`, `weekday`), the engine, `checks/engine_host.mjs`, residents per tile (32-bit floats). About eight minutes for four places and four hours.

Results and limits: `ideas/genetics-search.md`, "Is all of tomorrow needed?".
