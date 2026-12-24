# The walks of all countries made again: instruction sheet

One update for all 22 countries, none first. Only walks change; days, stations and the choice of tiles stay as they are. France gets its on-demand buses around Apt, Pertuis, Vire and Mauguio back (61 new stops). The other exception is Germany: more buses and ferries, 2,147 new stops behind the old ones, other trip numbers (`countries/germany-more-buses/README.md`). Program: `rebuild_walks.sh`, the same recipe for every country.

## Who makes what

| Machine | Countries, the longest first |
|---|---|
| 1 (this data session) | Germany, Belgium, Romania, Lithuania, Latvia, Iceland, Slovenia, Estonia, Cyprus, Luxembourg (their map comes from one cut of the Europe file) |
| 2 | Norway, Netherlands, Denmark (Belgium went to machine 1) |
| 3 | Sweden, Finland, Czechia, Slovakia |
| 4 | France, South Tyrol and Trentino |
| 5 | Spain, Great Britain, Ireland |

## Step 1: paths, for your own countries AND their neighbours

The border strips are not in git in their new state (1.1 GB, made again in minutes); the small `.cells` files beside them say which area each one covers. Every machine makes the ones it needs itself, from the same maps (`trials/walk-maps.tsv`, compared by checksum) and the same commit of the programs.

    git fetch origin claude/always-on-timetables && git checkout -b walks-<machine> <commit machine 1 names>
    pip install rasterio h3 scipy shapely numpy; (cd walking && cargo build --release)
    KEEP_GRAPH="<your countries>" ./rebuild_paths.sh <your countries> <their neighbours>          # in the background, limit of two hours

| Machine | Neighbours needed besides its own countries |
|---|---|
| 1 | Denmark, Belgium, Czechia, Netherlands, South Tyrol, France, Slovakia, Finland, Sweden, Norway |
| 2 | Germany, Sweden, Finland, Luxembourg, France, Great Britain |
| 3 | Germany, Norway, Denmark (the Baltic coast opposite is too far away to matter; its old strips stay) |
| 4 | Germany, Belgium, Luxembourg, Netherlands, Spain, Great Britain, Ireland |
| 5 | France, Belgium, Netherlands |

- Estonia, Latvia, Lithuania and the other countries of machine 1 are cut out of the Europe file, which takes 19 minutes to read; no other machine has the same cut. Machine 1 therefore makes every link that needs them.
- Look at: "nodes without a height" under 1 in 500; walks to train stations differ less from the average over the platforms than before.
- Send machine 1 the checksums the program prints for Germany, Belgium and France. They must be equal on all machines. If one differs: stop.
- Nothing of this step is committed: `git status` shows the strips as changed, leave them out of every commit.
- Large countries need the whole memory (Germany 10 GB or more): never two at once.

## Step 2: tables (Luxembourg 20 seconds, Norway 31 minutes, Germany 75), one country at a time per machine

    ./rebuild_walks.sh <c> tables

Run it in the background with a limit of two hours. Look for: "... tiles start where their houses are" well above 0, "problems: none". Then the checks, all of them for every country:

    python3 -I checks/house_walks.py data/<c>/full/earlier/tiles data/<c>/full/tiles <graph> data/<c>/full/walk/own_stations.bin

`<graph>` is the last one made: `island_graph`, `connected_graph`, `joint_graph` or `walk_graph` in `data/<c>/full`. It draws 12 random areas. Good is: also among the much slower walks the new one is closer to the houses in most cases (Luxembourg 90 %, Germany 87 %), and over all walks half are off by about 20 to 30 seconds now (before 75).
The line "... earlier changes on foot put back" must appear.
Plus: the number of lost walks (only those from about 16 hours on may go), the size of the tiles (about 3 % more), and ten much slower walks looked at.
When ALL countries of the machine are checked: one commit with `country-data/<c>/tiles`, `built/tile-starts.bin` and `built/stations.walk.bin`, pushed once to your own branch; tell machine 1. No attempts, no single countries, no strips.

## Step 2b: main roads, for EVERY country

The paths leave out roads of the class "trunk". Earlier walks along them then have no way on the paths, or only a long way round (Great Britain: 75 seconds became 4,128).

    STEP=main-roads ./rebuild_paths.sh <country>        after "tables", with data/<country>/full still there; it fetches map and heights again if they are gone
    ./rebuild_walks.sh <country> main-roads             once more, when data/<country>/full/main_roads is there already: needs neither map nor heights

It makes a second set of paths with these roads (not those for motor traffic only, not where walking is forbidden). On it, it times the earlier walks and changes on foot that have no way on the first
paths or are over 1.4 times and 5 minutes slower there; the shorter time stands. Then the lists are packed again. Strips and checksums stay as they are. What is still left out takes over 18 hours or
has no way on land. Iceland: 5,494 left out became 3,519; Romania: 13,016 became 7,564. Links: put `SECOND_PATHS=$(cat data/<country>/full/main_roads/ready)` before `./link_pair.sh`.

## Step 3: links, after ALL tables are merged

The stations of a link do not change, because days and stations stay. So the live links are put where the second pass looks for them, and one pass is enough; the line "second pass: the same stations as before" must appear.

    for x in country-data/*/link-*; do c=$(basename $(dirname $x)); mkdir -p data/$c; cp -r $x data/$c/; done
    KEEP=network ./link_pair.sh <first> <second> again

This holds for the links with Germany and France too, although they have new stops and other trip numbers: their old stops keep their numbers, so the live links beside still name the right stops. Tried on Germany-Luxembourg: a first and a second run are the same byte for byte. If a link says "STATIONS CHANGED", run it once more; then the line "the same stations" has to appear.
"nothing got lost" or a reason: the numbers of footpaths and ticket walks can fall because the country's own lists hold them now; what counts are the lines "LOST" and "put back" after them.

Look at "... left out, no way on the new paths" here too: it has to be 0 or nearly 0. The paths of a pair reach only 25 km from borders and ports. Walks deep inside a country are timed on that country's whole graph, so keep `data/<country>/full` of your own countries until the links are done.
The settings of the three pairs across the sea stand in `LINKS.md`. Every machine makes the links that lie in its own countries' folders. One commit with all `country-data/<second>/link-<first>`, pushed once, at the very end.

## Known traps

- Ireland needs two maps: its own ends at the border of the Republic. `rebuild_paths.sh` cuts Northern Ireland out of Great Britain's map and joins it (`with_northern_ireland`, needs osmium-tool; the area is `walking/northern-ireland.geojson`). Without it half of the changes on foot are lost, and `house_walks.py` does not show it.
- Never build Finland's days again with today's `prep/`, never run France's step "timetable" again: this rebuild touches no timetable at all.
- `country-data/spain/link-france` holds 35 walks set by hand. They stay, WITH THEIR TIMES: 18 to the ferry stop at Santander, 17 to Barcelone-Sants, recognised as the walks to these two stations whose time is that of the link in `7da2a2cd`. `link_pair.sh` keeps the walks but gives them slower times (117 -> 702 s for a tile 108 m from the stop), so compare the seconds after the link is made and put the old ones back.
- Ship landings get walks of up to 3 km to trains and trams (`walking/harbour_walks.py`, second rule). It is part of "tables"; the line "ship stops: ..." says how many.
- `great-britain/border-strip-paris.bin` holds French paths: it is made with France, not with Great Britain.
- No step for check-in times for France or Great Britain.
- A killed program with no message is usually lack of memory: `dmesg | tail`. Never two heavy programs at once.
- The repository is public: no names, addresses, session links, absolute paths or names of AI models in files or commit messages.
- The repository is far too large already: every large file is pushed once, when it is final. No pictures, no trial packs.
