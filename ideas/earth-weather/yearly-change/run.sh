cd "$(dirname $0)"
for k in $*; do F=${D:-c}/$k; python3 two.py $F || exit 1; echo $F/live_weekday $F/live_friday $F/new_weekday $F/new_friday | tr ' ' '\n'; done > jobs.raw
grep '^[cb]/' jobs.raw | xargs -P 4 -I{} sh -c 'F=$(dirname {}); ./csa $(cat $F/N) {}.con $F/walks $F/orig {}.out && rm {}.con'
grep -v '^[cb]/' jobs.raw
