# Trial: bus lines of the open map without a trip of ours

Result: `ideas/genetics-search.md`, "Bus lines of the open map". `WORK` = folder with `docs/data/`; needs numpy, scipy.

`python3 lines.py <country> <town list> <address of an Overpass server> <folder for the answers>`

- Several Overpass servers were overloaded on 23 December 2026. One request per town, one after another; after about 60 towns the answers stopped, so no long scans on a public server. For a whole country use an extract of the map instead.
- Map data © OpenStreetMap contributors, ODbL. The answers are not kept here.
- Left out: night, school, replacement and long-distance lines by name, on-demand lines, lines with fewer than 4 stops near the town.
