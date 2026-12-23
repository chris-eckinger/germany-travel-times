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
