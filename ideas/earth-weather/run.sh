# run KIND DIR : exact in 3 processes, then control searches, then 12 and 16 chosen places in 3 processes
cd $(dirname $0); S=$PWD; L=($(cut -d' ' -f1-49 places.txt)); cut -d' ' -f1-49 places.txt > p49
for i in 0 1 2; do ./full in $1 $2 out/e$1$2$i $(for j in $(seq $i 3 48); do echo ${L[$j]}:0.0204081633; done) 2>&1 | grep ^T | sed "s/^/exact $1$2 /" & done; wait
C=($(python3 -I plan.py $S plan $1 $2 12 16))
for i in 0 1 2; do AT=p49 ./at in $1 $((1-$2)) 1 out/c$1$2$i $(for j in $(seq $i 3 15); do echo ${C[$j]}; done) 2>&1 | grep places | sed "s/^/control $1$2 /" & done; wait
for k in 12 16; do s=$(date +%s.%N); python3 -I plan.py $S fit $1 $2 $k 16 > w$1$2$k; echo choosing took $(echo "$(date +%s.%N)-$s" | bc); W=($(cat w$1$2$k))
for i in 0 1 2; do ./full in $1 $2 out/q$1$2$k$i $(for j in $(seq $i 3 $((k-1))); do echo ${W[$j]}; done) 2>&1 | grep ^T | sed "s/^/quick k=$k $1$2 /" & done; wait; done
