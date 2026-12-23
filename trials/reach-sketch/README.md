# Trial: how many people are within 45 minutes, counted with sketches

Result: `ideas/genetics-search.md`, "Residents within 45 minutes". Simplified network, station to station: 2 minutes for every change, on foot up to 400 m, each tile's residents at their nearest station.

1. `prep.py germany <folder>` and, inside that folder, `weight.py` (`WORK` = folder with the published files; residents and coarse tiles in `ac/`)
2. `gcc -O3 -march=native -o reach reach.c -lm`
3. `./reach sketch <registers> <minutes> <seed> <result>`: all stations in one pass
4. `./reach exact <list of station numbers> <result> <minutes> [step in minutes]`: one search per station and start, on the hour or with the step
