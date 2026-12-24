# From the project folder. W = an empty working folder; T = trials/search of the branch claude/research-search (export_inputs.mjs, inputs.h; for all countries loadJoinedChangeTimes there needs canonical as third argument).
# W/p holds tile numbers: the 49 of the first list in W/in/places.json, then 47 drawn at random. W/p49 the first 49, W/ctrl 16 control tiles spread over the map.
node --max-old-space-size=9000 $T/export_inputs.mjs docs $W/in; node --max-old-space-size=9000 $T/export_inputs.mjs docs $W/all all
clang -O3 -msse4.1 -Wno-psabi -I. -I$T/../.. -o $W/sample ideas/medical-imaging/sample.c -lm; clang -O3 -msse4.1 -Wno-psabi -I. -I$T/../.. -o $W/longest_full ideas/medical-imaging/longest_full.c -lm
mkdir -p $W/out $W/all/out; cd $W
for i in 0 1 2; do ./sample in 0 1 81 out/wf.$i p $i 3 & ./sample in 0 0 81 out/wt.$i p $i 3 & done; wait                   # then: longest.py, each_place.py, hours.py, two_readers.py W wf wt
python3 $OLDPWD/ideas/medical-imaging/service_by_day.py $W/all                                                              # areas whose week is thinner than their weekend: seconds, no search
# for one country: legs_by_day.py FOLDER (country-data/<country>/built), legs_by_day.py --plant FOLDER, two_timetables.py FOLDER, one_area.py FOLDER lat,lon,0.05
python3 $OLDPWD/ideas/medical-imaging/legs_by_day.py $W/in $W/all@49.8,-11,61,1.9                                          # Germany; the British Isles out of all countries
for f in wf wt; do python3 $OLDPWD/ideas/medical-imaging/golden_order.py $W $f & python3 $OLDPWD/ideas/medical-imaging/settled.py $W $f & done; wait       # idea 5b
# population.bin for residents_without.py: export_inputs.mjs without its timetable part, writing { population: Int32Array.from(tiles.population) } of the loaded tiles
python3 $OLDPWD/ideas/medical-imaging/residents_without.py $W/in --plant; python3 $OLDPWD/ideas/medical-imaging/residents_without.py $W/all 49.8,-8.2,61,1.9
# small-tiles (idea 5c): blocks of neighbouring tiles, 8 places in Germany and 7 of all countries, from (1) and to (0)
for d in 0 1; do ./sample in 0 $d 13 g$d p 0 12 1 0 4096; ./sample all 0 $d 37 w$d all/p 0 5 1 0 4096; done
clang -O3 -msse4.1 -o trial $OLDPWD/ideas/medical-imaging/small-tiles/trial.c -lm; ./trial g1 8 3 0.04 1.5 0.015 each; ./trial w1 7 3 0.04 1.5 0.015 each
clang --target=wasm32 -O3 -nostdlib -ffreestanding -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--strip-all -o small.wasm $OLDPWD/ideas/medical-imaging/small-tiles/small.c
node $OLDPWD/ideas/medical-imaging/small-tiles/page_check.mjs small.wasm g1 8
# idea 5d: the three areas from Göttingen; the best hour against the mean
python3 $OLDPWD/ideas/medical-imaging/chosen_time.py $W 51.5367,9.9239 chosen_time.png; python3 $OLDPWD/ideas/medical-imaging/mismatch.py g1 8
python3 $OLDPWD/ideas/medical-imaging/gain_picture.py $W 51.5367,9.9239 gain_picture.png
# idea 5e: from tile 415836 (Göttingen); one folder of inputs per blocked station
mkdir -p occ; echo 415836 > occ/k; python3 $OLDPWD/ideas/medical-imaging/block_station.py $W $W/occ; ./sample in 0 1 81 occ/base occ/k 0 1
for h in occ/*/; do h=$(basename $h); ./sample occ/$h 0 1 81 occ/$h.out occ/k 0 1; done; python3 $OLDPWD/ideas/medical-imaging/supply_areas.py $W $W/occ supply_areas.png
# idea 5f (needs the Python package h3; g1, g0 from small-tiles above); the straight line of section 6
python3 $OLDPWD/ideas/medical-imaging/small_town_big_tile.py $W g1 8; python3 $OLDPWD/ideas/medical-imaging/small_town_big_tile.py $W g0 8; python3 $OLDPWD/ideas/medical-imaging/straight_line.py $W straight_line.png
# idea 5g: 12 departure minutes an hour, laid on top of each other
gcc -O2 -w -o bundles $OLDPWD/ideas/medical-imaging/bundles.c -lm; for m in $(seq 0 300 3300); do SHIFT=$m ./bundles $W 415836 bundles.$m; done
python3 -c "import glob, numpy as np; t = np.dtype([('a', '<i4'), ('b', '<i4'), ('kind', '<i4'), ('load', '<f8')]); r = np.concatenate([np.fromfile(f, t) for f in glob.glob('bundles.*0')]); r['load'] /= 12; r.tofile('bundles_all')"
python3 $OLDPWD/ideas/medical-imaging/bundles_picture.py $W bundles_all 51.5367,9.9239 bundles.png
# idea 5h (W/p: the tile numbers of the list, one per line)
gcc -O2 -w -o together $OLDPWD/ideas/medical-imaging/together.c -lm; python3 $OLDPWD/ideas/medical-imaging/together_groups.py $W ./together; BUNDLE=group ./together $W $W/p 49 14 415836
python3 $OLDPWD/ideas/medical-imaging/bundles_picture.py $W group 51.5367,9.9239 together.png 48 'A group from 47 places travels to Göttingen, there by 2 pm:|the thicker, the more of them sit in the same train'
# idea 5i (W/p: tile numbers, first the list)
for m in $(seq 0 5 55); do LAST=24 LIST=$W/p SHIFT=$((m*60)) ./bundles $W 415836 /dev/null home$m; done; head -49 $W/p > list; python3 $OLDPWD/ideas/medical-imaging/way_home.py $W home 415836 way_home.png list
# idea 5j
python3 $OLDPWD/ideas/medical-imaging/pull_one.py $W
# idea 5k and the hours that differ (from the folder of the programs)
(cd $OLDPWD/ideas/medical-imaging; python3 hear_map.py $W hear_map.html; python3 hours_that_differ.py $W)
# idea 5l, and the power mean of section 6
(cd $OLDPWD/ideas/medical-imaging; python3 late_for_distance.py $W 415836 51.5367,9.9239 "From Göttingen" late.png; python3 late_everywhere.py $W; python3 equal_dose.py $W)
# idea 5m (needs scipy)
(cd $OLDPWD/ideas/medical-imaging; python3 touch_map.py $W 415836 51.5367,9.9239 $W/touch.stl touch.png)
# idea 5n: the ranking from a sample (build like sample.c above)
for p in rank_truth rank_sample; do (cd $OLDPWD && clang -O3 -msse4.1 -Wno-psabi -I. -I$T/../.. -o $W/$p ideas/medical-imaging/$p.c -lm); done; R=$OLDPWD/ideas/medical-imaging; mkdir -p rank; (cd $R; python3 rank_draw.py $W $W/rank)
for i in 0 1 2 3; do (./rank_truth in 0 rank/judged rank/truth.$i $i 4; for k in golden chance; do ./rank_sample in 0 rank/judged rank/$k rank/$k.$i $i 4; done) & done; wait; (cd $R; python3 rank_check.py $W $W/rank)
seq 0 81 1619097 > rank/map_tiles; head -256 rank/golden > rank/g256; for i in 0 1 2 3; do ./rank_sample in 0 rank/map_tiles rank/g256 rank/map.$i $i 4 & done; wait; (cd $R; python3 rank_map.py $W $W/rank ranking.png)
# 5n, the local measures with a stop, and all countries (rank_local is built like rank_truth)
(cd $OLDPWD && clang -O3 -msse4.1 -Wno-psabi -I. -I$T/../.. -o $W/rank_local ideas/medical-imaging/rank_local.c -lm); for i in 0 1 2 3; do ./rank_local in 0 rank/judged rank/l120.$i $i 4 120 1 & done; wait; python3 $OLDPWD/ideas/medical-imaging/rank_local_check.py $W $W/rank l120
python3 $OLDPWD/ideas/medical-imaging/rank_lists.py $W; for l in 120 45; do for i in 0 1 2 3; do ./rank_local in 0 rank/blocks_in rank/b.$i $i 4 $l 128 & done; wait; ./rank_local all 0 rank/blocks_all rank/b 0 1 $l 128; done
for i in 0 1 2; do (./rank_truth all 0 rank/judged_all rank/at.$i $i 3; ./rank_sample all 0 rank/judged_all rank/golden_all rank/ag.$i $i 3) & done; wait; python3 $OLDPWD/ideas/medical-imaging/rank_check_all.py $W/rank
# idea 5o (after 5n: rank/map.0..3)
(cd $OLDPWD/ideas/medical-imaging; python3 growth_chart.py $W $W/rank growth.png 1606450=Frankfurt 415836=Göttingen 774886=Berlin 174531=Greifswald)
# idea 5p
(cd $OLDPWD/ideas/medical-imaging; python3 window.py $W window.png Aachen=1114072 Berlin=774886 Munich=1056262 Hamburg=527915 Dresden=704341)
# idea 5q, and "bedtime" (dropped)
(cd $OLDPWD/ideas/medical-imaging; python3 homunculus.py $W 415836 Göttingen homunculus.png 774886 Berlin 1056262 Munich 527915 Hamburg 1606450 Frankfurt 704341 Dresden 174531 Greifswald; python3 bedtime.py $W 415836 Göttingen $W/bedtime.png)
# fewer trips on frequent lines (dropped): thin INPUT GAP_IN_SECONDS OUT LIST_OF_TILES, built like rank_truth; gaps tried 0, 420, 720, 960, 1260, 2460
# one test for a whole pool (dropped), built like rank_truth: ./pooled in 415836 774886 1606450 174531
# idea 5s: every_tile INPUT 1 OUT TILE..., built like rank_truth; the 49 places in three parts: every/from.0 = places 0, 3, 6 ..., from.1 = 1, 4, 7 ..., from.2 = 2, 5, 8 ...; needs the Python package h3
(cd $OLDPWD/ideas/medical-imaging; python3 stand_in.py $W; python3 stand_in.py $W stand_in.png)
# idea 5s, all countries. F = a working folder; U = a folder with docs, web, engine of the branch claude/equal-countries-ui and export_fine.mjs beside them; every_fine = every_tile.c built with U's engine
(cd $U; node --max-old-space-size=11000 export_fine.mjs docs $F tiles; node --max-old-space-size=11000 export_fine.mjs docs $F); python3 ideas/medical-imaging/pick_places.py $F
# per line "WAY TILE" of F/jobs: every_fine F WAY F/every/TILE.WAY TILE (about 16 s and 3 GB each); then
python3 ideas/medical-imaging/well_connected.py $F places        # areas not reached; 12 places were added to "ref" in picked.json and calculated in both ways:
# 10675577 11123515 11572530 11670485 11770172 9025052 11211964 9042600 10619609 11772932 11162927 6306910
python3 ideas/medical-imaging/well_connected.py $F list $F/list; python3 ideas/medical-imaging/well_connected.py $F test; python3 ideas/medical-imaging/well_connected.py $F test ,3
node ideas/medical-imaging/read_list.mjs $U/docs/trial/regions-0b75b1a2bafd101b-e915d8f1 $F/list/well-connected-7.bin
# idea 5t: node station_places.mjs PAGE_FOLDER W/strip; W/strip/goe = the row of Göttingen (place 17) in every/from.2, then
(cd $OLDPWD/ideas/medical-imaging; python3 straight_strip.py $W $W/strip $W/strip/goe Göttingen straight_strip.png "Göttingen" "Kassel Bahnhof Wilhelmshöhe" "Fulda Bahnhof" "Frankfurt (Main) Hauptbahnhof" "Karlsruhe Hauptbahnhof" "Offenburg Bahnhof" "Freiburg Hauptbahnhof" "Basel Bad Bf")
# idea 5u (needs every/from.0 to .2 of 5s and W/strip of 5t)
(cd $OLDPWD/ideas/medical-imaging; python3 this_or_that.py $W $W/strip)
# idea 5v (built like sample.c; $W/p lists the 96 places)
for i in 0 1 2; do $W/scoutb $W/in 1 30 $W/scout/f.$i $W/p $i 3 $W/strip & done; wait
(cd $OLDPWD/ideas/medical-imaging; python3 scout.py $W $W/scout/f $W/strip)
# idea 5v, both ways and other countries (scoutc = scout_country.c, built like sample.c; F as in 5s, with ranges.json; C.xy.npy = km north and km east of the tiles in C.tiles, then of the places)
python3 $OLDPWD/ideas/medical-imaging/scout_places.py $F sweden scout/c/sweden.places     # first and last tile, every 59th: 4732021 5903062 59; Spain 10531087 11980711 73; Germany (W/in, places W/p) 0 1619098 81
for i in 0 1 2; do ./scoutc $F 4732021 5903062 59 30 scout/c/sweden.places scout/c/sweden $i 3 & done; wait            # BONES=60 in front: with the long-distance buses
python3 $OLDPWD/ideas/medical-imaging/scout_country.py scout/c/sweden
# idea 5w (after 5v); the runs with 60 km: BONES=60 ./scoutc $F ... 60 scout/c/sweden.places scout/c/sweden_b60 ...
python3 $OLDPWD/ideas/medical-imaging/scout_sure.py scout/c/sweden_bones; python3 $OLDPWD/ideas/medical-imaging/scout_why.py scout/c/sweden_bones
# idea 5x (needs every/from.0 to .2 of 5s and W/strip of 5t)
(cd $OLDPWD/ideas/medical-imaging; python3 known_trips.py $W $W/strip known_trips.png)
# the other day from the finished one (dropped); W/p one tile per line in days/p
for k in 1 2 3; do for d in 0 1; do for i in 0 1 2; do ./sample in $k $d 81 days/k$k.d$d.$i days/p $i 3 & done; wait; done; done; (cd $OLDPWD/ideas/medical-imaging; python3 other_day.py $W $W/days)
# peak and end (dropped; about 22 minutes on 4 cores); whole.tiles: 2,400 tiles drawn by residents, one per line
gcc -O2 -w -o whole_trip $OLDPWD/ideas/medical-imaging/whole_trip.c -lm; mkdir -p whole; for t in 415836 $(head -49 days/p | sed -n '1~6p'); do for i in 0 1 2 3; do ./whole_trip $W $t whole/$t.$i $i 4 10 12 14 16 18 20 < whole.tiles & done; wait; done; python3 $OLDPWD/ideas/medical-imaging/peak_end.py whole
# idea 5y (needs every/from.0 to .2 of 5s)
(cd $OLDPWD/ideas/medical-imaging; python3 ten_people.py $W ten_people.png Frankfurt:1606450 Göttingen:415836 München:1056262 Berlin:774886 Greifswald:174531)
# idea 5z (W/strip of 5t)
gcc -O2 -w -o which_way $OLDPWD/ideas/medical-imaging/which_way.c -lm; for x in goe:415836 fra:1606450 ber:774886; do ./which_way $W ${x#*:} 25 7 8 9 10 11 12 13 14 15 16 17 18 > way.${x%:*}; done
python3 $OLDPWD/ideas/medical-imaging/which_way_picture.py $W $W/strip which_way.png Göttingen:415836:way.goe Frankfurt:1606450:way.fra Berlin:774886:way.ber
# idea 5za (W/whole.tiles, whole_trip and W/strip from above)
mkdir -p pull; for x in goe:415836 fra:1606450 ber:774886; do POINTS=pull/${x%:*}.pts ./whole_trip $W ${x#*:} pull/${x%:*}.0 0 4 12 18 < whole.tiles; done
python3 $OLDPWD/ideas/medical-imaging/where_time_goes.py $W $W/strip whole.tiles 415836 pull/goe.pts 1606450 pull/fra.pts 774886 pull/ber.pts
python3 $OLDPWD/ideas/medical-imaging/where_time_goes_picture.py $W $W/strip whole.tiles 415836 pull/goe.pts Göttingen where_time_goes.png
# idea 5zb (needs every/from.0 to .2 of 5s, W/strip of 5t)
(cd $OLDPWD/ideas/medical-imaging; python3 picked_up.py $W $W/strip; python3 picked_up_picture.py $W $W/strip picked_up.png)
# idea 5zc (W/strip of 5t); way/p47: the 49 places without the two that occur twice; way/six: Köln, Berlin, Hamburg, München, Freiburg, Dresden
mkdir -p way; head -49 p | awk '!x[$0]++' > way/p47; ./sample in 0 1 0 way/hours way/p47 0 1; ./sample in 0 1 0 way/f way/six 0 1 1 1; ./sample in 0 0 0 way/t way/six 0 1 1 1
(cd $OLDPWD/ideas/medical-imaging; python3 stop_on_the_way.py $W $W/way/hours; python3 stop_on_the_way_picture.py $W $W/way/hours $W/strip $W/way stop_on_the_way.png)
# idea 5zd (needs out/wf of idea 2)
(cd $OLDPWD/ideas/medical-imaging; python3 thumb.py $W; python3 thumb_picture.py $W thumb.png)
# a place as a disc (dropped; needs every/from.0 to .2 of 5s)
(cd $OLDPWD/ideas/medical-imaging; python3 discs.py $W $W/discs.png)
# the pin is moved a little (dropped): W/moved.12 = 12 random places by residents, one tile number per line
(cd $OLDPWD; clang -O3 -msse4.1 -Wno-psabi -Wno-misleading-indentation -I. -I$T/../.. -o $W/moved2 ideas/medical-imaging/moved_pin.c -lm; for d in 1 0; do $W/moved2 $W/in 0 $d $W/moved.12 $W/moved.$d; done; python3 ideas/medical-imaging/moved_pin.py $W)
# idea 5ze (needs whole/ of "peak and end")
python3 $OLDPWD/ideas/medical-imaging/undisturbed.py $W/whole
# an hour's appointment (dropped; W/p = places, out/ from above)
(cd $OLDPWD/ideas/medical-imaging; clang -O3 -w -I. -o $W/appointment appointment.c -lm; $W/appointment $W $W/p $W/appointment.out 81 60 8 10 12 14 16 18; python3 appointment.py $W)
# half a scan (section 6; needs out/wf, out/wt and days/ from above)
python3 $OLDPWD/ideas/medical-imaging/half_scan.py $W
# idea 5zf (needs out/wf, out/wt and days/ from above)
python3 $OLDPWD/ideas/medical-imaging/week_strip.py $W $OLDPWD/ideas/medical-imaging/week.png
# idea 5zg (needs out/wf, out/wt and days/ from above)
python3 $OLDPWD/ideas/medical-imaging/only_the_unusual.py $W
# section 6, small spots (needs out/wf, out/wt)
python3 $OLDPWD/ideas/medical-imaging/small_spots.py $W
# idea 5zh, the grain of the country (about 7 minutes on 4 cores)
mkdir -p $W/grain; for i in 0 1 2 3; do seq $((270 + 540 * i)) 2160 1619097 > $W/grain/p.$i; $W/appointment $W $W/grain/p.$i $W/grain/o.$i 243 0 9 13 17 & done; wait
python3 $OLDPWD/ideas/medical-imaging/grain.py $W grain.png
# idea 5zi, the right section of the map (needs out/wf, out/wt); the pictures come from the page itself with the trial of opening.patch
python3 $OLDPWD/ideas/medical-imaging/right_section.py $W
# idea 5zj, all places at once: SITE is a folder with the page in trial/, REPOSITORY a checkout of the page's branch
for MOST in "" 1; do MOST=$MOST node $OLDPWD/ideas/medical-imaging/all_at_once_check.js $SITE $REPOSITORY laptop 3 5 8; done
# idea 5zk, one limit changed at a time (here: three search helpers on phones, all places at once); idle.js: the next step after 5 s of rest
NAME=three EDITS='[["regionmap.js","helpers: 2","helpers: 3"],["settings.js","severalMostPlaces: 12, severalMostPlacesOnPhones: 6","severalMostPlaces: 1, severalMostPlacesOnPhones: 1"]]' node $OLDPWD/ideas/medical-imaging/limits.js $SITE $REPOSITORY phone 1 5
NAME=kept EDITS='[["regionmap.js","idleMilliseconds: 1500","idleMilliseconds: 60000"]]' node $OLDPWD/ideas/medical-imaging/idle.js $SITE $REPOSITORY phone
# not finer than the screen shows (dropped): PAGE is the folder docs of the checkout
for NARROWEST in 1.9 3; do NARROWEST=$NARROWEST node $OLDPWD/ideas/medical-imaging/finer_than_the_screen.js $PAGE $REPOSITORY laptop 7 8.4; done
# does a new day start from nothing?
node $OLDPWD/ideas/medical-imaging/new_day.js $PAGE $REPOSITORY laptop 10
# the slider's knob before the first result: the page needs first_knob.patch applied to docs/trial as well as to web
for WORD in before after; do for FILTER in 0 120; do node $OLDPWD/ideas/medical-imaging/first_knob.js $PAGE $REPOSITORY $WORD $FILTER; done; done
# where the map stands after a place was added, and what one Enter does
for SIZE in laptop phone; do for WORD in before after; do node $OLDPWD/ideas/medical-imaging/after_adding.js $PAGE $REPOSITORY trial/ $SIZE $WORD; done; done
node $OLDPWD/ideas/medical-imaging/enter_key.js $PAGE $REPOSITORY trial/
# same setting, same map: random presses while calculating; then two quick presses at the start
cp $OLDPWD/ideas/medical-imaging/same_setting_check.js $REPOSITORY/checks/site/ && node $REPOSITORY/checks/site/same_setting_check.js $PAGE both 18
for WORD in today repaired; do node $OLDPWD/ideas/medical-imaging/two_quick_presses.js $PAGE $REPOSITORY $WORD 100; done
# the tapped tile on the colour scale (after legend_mark.patch in web/ and docs/trial/)
mkdir -p legend_mark && node $OLDPWD/ideas/medical-imaging/legend_mark.js $PAGE $REPOSITORY legend_mark
# does the receiver of a link see the sender's map? (before and after handed_over.patch in web/ and docs/trial/)
node $OLDPWD/ideas/medical-imaging/handed_over.js $PAGE $REPOSITORY
# does the legend count to the end? every change of the line while a list with two places on one tile is calculated
node $OLDPWD/ideas/medical-imaging/counted_to_the_end.js $PAGE $REPOSITORY
# an outline with a dot beside each search result (after result_maps.patch in web/ and docs/trial/): pictures into $PICTURES, and what it costs
node $OLDPWD/ideas/medical-imaging/result_maps.js $PAGE $REPOSITORY $PICTURES
node $OLDPWD/ideas/medical-imaging/result_maps_cost.js $PAGE $REPOSITORY
# does every control answer when it is pressed? (laptop or phone, places to add first; OUT keeps the pictures for the count)
node $OLDPWD/ideas/medical-imaging/does_it_answer.js $PAGE $REPOSITORY laptop Halle,Jena
OUT=$PICTURES node $OLDPWD/ideas/medical-imaging/does_it_answer.js $PAGE $REPOSITORY phone Halle,Jena; python3 $OLDPWD/ideas/medical-imaging/does_it_answer.py $PICTURES
# what the heading of the panel says after each setting (before and after panel_says.patch)
node $OLDPWD/ideas/medical-imaging/panel_says.js $PAGE $REPOSITORY phone
# how long the page does not listen, step by step (4: computer slowed four times)
node $OLDPWD/ideas/medical-imaging/how_long_deaf.js $PAGE $REPOSITORY 4 Halle,Jena
# every step of the filter slider, before and after slider_table.patch: time and fingerprint of the picture (size, slowness, places, zoom, "Longest")
node $OLDPWD/ideas/medical-imaging/slider_steps.js $PAGE $REPOSITORY $PICTURES/steps.json phone 4 Halle,Jena
# "Play" and the memory of the page's process around sixty steps of the slider (three places, phone size; Linux only)
node $OLDPWD/ideas/medical-imaging/slider_play_memory.js $PAGE $REPOSITORY
# Zooming out: empty part of the screen after a rest; cost of one painting by sharpness; zooming and dragging at the sharpness of a phone (one after the other, never two at once)
REST=3000 node $OLDPWD/ideas/medical-imaging/zooming_out.js $PAGE $REPOSITORY 4 Halle,Jena 3 3
node $OLDPWD/ideas/medical-imaging/painting_cost.js $PAGE $REPOSITORY
node $OLDPWD/ideas/medical-imaging/moving_picture.js $PAGE $REPOSITORY 4 3
# The connection goes in the middle of a visit and comes back
node $OLDPWD/ideas/medical-imaging/connection_drill.js $PAGE $REPOSITORY
# Typing: busy time per letter without an answer of the address search; and whether every answer stays the same (some minutes)
node $OLDPWD/ideas/medical-imaging/typing.js $PAGE $REPOSITORY 4 no
node $OLDPWD/ideas/medical-imaging/same_letters.js $PAGE $REPOSITORY
# A tunnel of 40 s in which the browser still says "connected"; then one file (part of its address) that stays broken
node $OLDPWD/ideas/medical-imaging/tunnel.js $PAGE $REPOSITORY 40 50
BROKEN=tiles/b-831f node $OLDPWD/ideas/medical-imaging/tunnel.js $PAGE $REPOSITORY 330 5
# Does "about N min left" come true? Every state line with its time, for lists of 8 and 20 places
node $OLDPWD/ideas/medical-imaging/countdown.js $PAGE $REPOSITORY 1 8 20
# Short forms of town and station names, typed while the address search is silent (some minutes)
node $OLDPWD/ideas/medical-imaging/short_forms.js $PAGE $REPOSITORY
# Two places of one name: in the list, after loading again, in a saved list and in the words of the saved picture (with name_alert.patch; about two minutes)
LIST=1 node $OLDPWD/ideas/medical-imaging/namesakes_in_list.js $PAGE $REPOSITORY
# The legend without and with the trial "legendunits" (web/ and docs/trial with legend_units.patch): do the words fit? A folder at the end gets the pictures
node $OLDPWD/ideas/medical-imaging/legend_units.js $PAGE $REPOSITORY
# What "Back" does today with a card open; and the trial "backcloses" (web/ and docs/trial with back_closes.patch)
node $OLDPWD/ideas/medical-imaging/back_now.js $PAGE $REPOSITORY
node $OLDPWD/ideas/medical-imaging/back_closes.js $PAGE $REPOSITORY
# How big the buttons are on a phone and what lies beside them
node $OLDPWD/ideas/medical-imaging/button_sizes.js $PAGE $REPOSITORY 360 '#trials=1'
# Which legend shade does a tile look like, with the street map shining through and other colours around it? (argument: a web folder)
node $OLDPWD/ideas/medical-imaging/surroundings.mjs $REPOSITORY/web
# Which notes does the same visitor see again on each of five visits?
node $OLDPWD/ideas/medical-imaging/notes_seen.js $PAGE $REPOSITORY
# A second place 20 s after the first on a phone: the search let go after 1.5 s (today) or kept for a minute; the last number slows the processor
for k in 1500 60000; do for s in 1 4; do node $OLDPWD/ideas/medical-imaging/second_place.js $PAGE $REPOSITORY $k 20000 $s; done; done
# idea 5zzf: other hours for each place of a list; the same together with the golden order
for f in wf wt; do python3 $OLDPWD/ideas/medical-imaging/different_hours.py $W $f; python3 $OLDPWD/ideas/medical-imaging/golden_and_hours.py $W $f; done
# section 6: a few places searched to the end, the others only near
for f in wf wt; do python3 $OLDPWD/ideas/medical-imaging/near_and_far.py $W $f; done
# section 6: is it quicker a short way off? (needs every/from.0 of idea 5s)
python3 $OLDPWD/ideas/medical-imaging/quicker_next_door.py $W
# idea 5zzg: known walks as bounds for the direct walk (W/strip from station_places.mjs, see idea 5t); then on the map, HOMES = tile numbers
for a in 0 240; do python3 $OLDPWD/ideas/medical-imaging/known_walks.py $W $a; done
(cd $OLDPWD && clang -O3 -msse4.1 -Wno-psabi -w -I. -I$T/../.. -o $W/known_walks_map ideas/medical-imaging/known_walks_map.c -lm); $W/known_walks_map $W/in 0 $HOMES
# the same in other countries: F from export_fine.mjs (tiles, then days weekday)
for c in netherlands norway france; do python3 $OLDPWD/ideas/medical-imaging/known_walks.py $W 240 $F $c 12000; done
# old and new walks of a delivered country: D/old/COUNTRY and D/new/COUNTRY with the files named in known_walks_new.py; PREP = folder prep of claude/always-on-timetables
python3 -I $OLDPWD/ideas/medical-imaging/known_walks_new.py $D $PREP luxembourg slovenia belgium; for c in luxembourg slovenia belgium; do for v in old new; do python3 $OLDPWD/ideas/medical-imaging/known_walks.py $W 240 $D/$v/$c $c 12000; done; done
# the direct walks of two pages against real paths: OLD, NEW = export_fine.mjs (tiles) of both pages; G, ST = border_strip.py unpack, tile_starts.py unpack
python3 $OLDPWD/ideas/medical-imaging/walks_two_pages.py $OLD $NEW $G/netherlands $ST/netherlands/tile_starts.bin $W/walks_between_homes 80 netherlands
# from home to home: G = border strips of claude/always-on-timetables and claude/always-on-tiles, unpacked with walking/border_strip.py, two countries joined with walking/merge_walk_graphs.py
(cd $OLDPWD && gcc -O2 -o $W/walks_between_homes ideas/medical-imaging/walks_between_homes.c); python3 $OLDPWD/ideas/medical-imaging/walks_between_homes.py $F $G/nl-be $W/walks_between_homes 200 netherlands,belgium
# the patch in a page: apply known_walks.patch to web/ and engine/, and its web part to docs/trial (git apply --directory=docs/trial -p2); P = that working copy
(cd $P && node $OLDPWD/ideas/medical-imaging/known_walks_page.js docs $PWD $W/same to && node --max-old-space-size=11000 checks/site/full_search.mjs docs $W/same/questions.json $W/same/answers.json && node $OLDPWD/ideas/medical-imaging/known_walks_same.mjs $W/same/page.json $W/same/answers.json && node $OLDPWD/ideas/medical-imaging/known_walks_list.js docs $PWD && node $OLDPWD/ideas/medical-imaging/known_walks_cost.js docs $PWD 7)
# the trial "company" of 5h: P = a working copy of claude/equal-countries-ui c44c3b41 with card_trials_c44c3b41.patch and company.patch, their web part also in docs/trial (git apply --directory=docs/trial -p2)
# X = export_fine.mjs of the days and tiles of that page's docs, with a link "in" to itself
(cd $P && python3 -I prototype/trains_per_station.py docs docs/trial && node checks/site/company_page_check.js docs trial/ laptop 5,12,49 out=$X/company.json)
gcc -O2 -o $X/company_recount $OLDPWD/ideas/medical-imaging/company_recount.c; python3 $OLDPWD/ideas/medical-imaging/company_recount.py $X $X/company_recount $X/company.json
