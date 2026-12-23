# How the figures were made

1. `export_inputs.mjs` and `inputs.h` from `trials/search` (branch `claude/research-search`) write the page's data for native programs.
2. `pick.mjs SITE INPUTS OUT`: the best served tile of each cell of about 250 km² (candidates for the big stations, busiest first), 240 test tiles drawn evenly from all tiles, and columns.
   For the second round the columns were: the first 512 big stations, the 240 test tiles, and the tile with most residents in each inhabited cell of about 5 km² (68,890). This step was typed by hand and is not in a file.
3. `matrix.c` calculates the averages with the page's engine (about 6 minutes for 752 starts on 4 cores).
4. `D=FOLDER python3 labels.py` fits and judges the small file for several sizes, `cell.py` as the page would use it, `order.py` lists of places, `decide.py` meeting places, `pack.py` writes the file of the trial page.
