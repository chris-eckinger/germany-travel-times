D=eofsa; k=$1
for d in 1 0; do for i in 0 1 2 3; do ./rows in $k $d $D/$([ $d = 1 ] && echo F || echo T)$i $D/land $((i*50)) 50 $D/reps 2>&1|tail -1 & done; wait; done
for i in 0 1; do for d in 0 1; do ./rows in $k $d $D/L$d$i $D/land $((i*25)) 25 $D/fine 2>&1|tail -1 & done; done; wait
for i in 0 1 2 3; do ./rows in $k 1 $D/Q$i $D/test $((i*52)) 52 $D/fine 2>&1|tail -1 & done; wait; echo done
