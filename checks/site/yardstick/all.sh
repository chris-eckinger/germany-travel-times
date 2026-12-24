cd "$(dirname "$0")"; rm -f results.jsonl; unset SHOTS
for r in 1 2 3; do export TURN=$r   # every other round starts with the live page
 for s in laptop phone; do
  timeout 400 node run.js $s fast one 1; timeout 300 node run.js $s fast move 1; timeout 300 node run.js $s fast whole 1
  if [ $r -lt 3 ]; then timeout 500 node run.js $s fast 3 1; timeout 900 node run.js $s fast 8 1; fi
  if [ $s$r = laptop1 -o $s$r = laptop2 -o $s$r = phone1 ]; then timeout 2400 node run.js $s fast list49 1; fi
 done
 timeout 700 node run.js phone mobile one 1
done; echo ALL DONE
