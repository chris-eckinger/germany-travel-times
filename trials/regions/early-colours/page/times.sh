# times.sh <page> <out> <runs> <rates> <devices> <early choices>
cd "$(dirname "$0")"; P=../../page-patches; mkdir -p out/$2
for r in $4; do node $P/serve_slow.js $1 $((8700+r)) $r & pid=$!; sleep 1
 for i in $(seq $3); do for d in $5; do z=5.6; [ $d = phone ] && z=4.6; for c in $6; do timeout 200 node early_view.js $((8700+r)) out/$2/$d-$r-$c-$i $c $d 8.663,50.107 from $z 10.3,51.2 2>&1; done; done; done; kill $pid; done
