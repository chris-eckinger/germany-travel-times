cd "$(dirname "$0")"; P=$1; R=$2; K=${4:-3 4 5}; S=..
for run in $3; do for x in "frankfurt 8.663,50.107" "lyon 4.835,45.76" "stockholm 18.06,59.33" "praha 14.42,50.087"; do for d in "laptop 5.6" "phone 4.6"; do for k in $K; do set -- $x $d
mkdir -p out/v$k-$R-$run; node $P/serve_slow.js $S/e$k 874$k $R & pid=$!; sleep 1; V=v$k-$R-$run timeout 250 node bytes.js 874$k $1 $2 $4 $3 | head -1 | sed "s/^/$R run $run e$k /"; kill $pid; wait $pid 2>/dev/null; done; done; done; done
true
