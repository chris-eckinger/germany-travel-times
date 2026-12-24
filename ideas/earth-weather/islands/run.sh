# run.sh SCRATCH OUT CONN (near compiled here with gcc -O3 -march=native)
seq 0 3 | xargs -P4 -I{} ./near 494479 $3 $1/upd/four/rep/walks $2/nodes $2/pr {} 4
