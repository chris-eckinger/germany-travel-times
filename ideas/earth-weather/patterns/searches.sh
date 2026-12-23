D=eofeu
for d in 1 0; do for i in 0 1 2 3; do ./rows all 0 $d $D/$([ $d = 1 ] && echo F || echo T)$i $D/land $((i*80)) 80 $D/reps 2>&1|tail -1 & done; wait; done
for i in 0 1; do for d in 0 1; do ./rows all 0 $d $D/L$d$i $D/land $((i*20)) 20 $D/fine 2>&1|tail -1 & done; done; wait
for i in 0 1 2 3; do ./rows all 0 1 $D/S1$i $D/test $((i*25)) 25 $D/reps 2>&1|tail -1 & done; wait
for i in 0 1 2 3; do ./rows all 0 1 $D/Q$i $D/test $((i*38)) 38 $D/fine 2>&1|tail -1 & done; wait; echo done
