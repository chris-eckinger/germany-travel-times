# pick.py FOLDER DIRECTION: the places to calculate, from the four files of control searches
from common import *
from longest import choose
own = list(map(int, open(S + '/p49').read().split()))
R = np.concatenate([np.fromfile(f'{S}/out/lc{sys.argv[2]}{i}', '<u2').reshape(-1, 49, 24) for i in range(4)]) @ WEIGHTS['overall']
print(*[own[i] for i in choose(R.T)])
