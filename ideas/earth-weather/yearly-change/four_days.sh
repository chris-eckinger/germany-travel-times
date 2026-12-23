# four.sh REPO REF OUT : Germany on REF against the live page, four kinds of day
set -e; cd "$(dirname $0)"; mkdir -p $3/live $3/new
python3 - $1 $2 $3 <<'P'
import subprocess,json,sys
R,N,O=sys.argv[1:];g=lambda x:subprocess.run(['git','-C',R,'show',x],capture_output=True,check=True).stdout;L='origin/claude/stoic-hawking-4248ij';m=json.loads(g(L+':docs/manifest.json'))
for f in('stations','weekday','friday','saturday','sunday'):
    a=g(L+':docs/'+(m['stations'] if f=='stations' else m['days'][f])['file']['file']);b=g(f'{N}:country-data/germany/built/'+(f if f=='stations' else 'service-day-'+f)+'.bin');open(f'{O}/live/{f}.bin','wb').write(a);open(f'{O}/new/{f}.bin','wb').write(b);print(f,'same' if a==b else 'different')
P
python3 two_four_days.py $3; for e in live new; do for k in weekday friday saturday sunday; do echo $3/${e}_$k; done; done | xargs -P 4 -I{} sh -c 'F=$(dirname {}); ./csa $(cat $F/N) {}.con $F/walks $F/orig {}.out'
