# Maps for idea 14: lab/views.txt holds 47 cities and 32 random tiles in one line,
# lab/pins.txt per line a tile and three others about 0.5, 1 and 2 km away.
V=$(cat lab/views.txt)
job(){ bin/run in $1 $2 81 lab/v$1$2 $V >/dev/null 2>&1; }
pins(){ i=0; while read l; do [ $((i%2)) = $1 ] && for d in 0 1; do bin/labels pin in 0 $d 81 lab/np_${d}_$i $(echo $l | tr ' ' ',') >/dev/null 2>&1; done; i=$((i+1)); done < lab/pins.txt; }
(job 0 0; job 1 0; job 3 0) & (job 0 1; job 1 1; job 3 1) & (pins 0; pins 1) & wait; echo ready
