# Instead of asking when people leave: how late can everybody leave and still be there on Friday evening? python3 leave_by.py <folder of weekend_places.py> <prefix of weekend.c>
from weekend_read import *
late = load('leave', 3, np.int32) / 3600; HOURS = (12, 14, 16, 17, 18)
if __name__ == '__main__':
    for c, h in enumerate(HOURS): a = friday[:, :, c]; ok = a < NEVER; print(f'check at {h}:00: "arrives by 22" and "can leave at {h} or later" disagree in {100*np.mean(((a <= 22*3600) & ok) != (late[:, :, 1] >= h)):.3f}% of the values')
    r = np.random.default_rng(4)
    for size, far in ((3, 700), (3, 900), (3, 1200), (5, 900), (5, 1200)):
        G = groups(size, far, 300, r); rows = []; moves = []
        for g in G:
            avg, top, fair = rules(g); L = late[g][:, :, 1]; m = L.min(0); i = avg.argmin(); j = np.lexsort((avg, -np.round(m, 2)))[0]; rows.append((m[i], m[j], m[top.argmin()], avg[j] - avg[i], L[:, j].max() - L[:, j].min(), np.mean(L[:, j] - L[:, j].min() > 1)))
            t = np.where(friday[g] < NEVER, friday[g], 4 * 86400).max(0) / 3600; pick = [np.lexsort((avg, t[:, c]))[0] for c in range(5)]                    # the place with the earliest "all there", for each leaving time
            moves.append([[t[pick[a], b] - t[pick[b], b] for b in range(5)] for a in range(5)])
        x = np.array(rows); q = np.median(x, 0); M = np.array(moves)
        f = lambda v: 'none' if v < 0 else f'{int(v)}:{int(v % 1 * 60):02d}'
        print(f'{size} within {far} km, {len(G)} groups | all there by Friday 22:00 if the first leaves by: best average {f(q[0])}, best place for this {f(q[1])}, shortest longest trip {f(q[2])}; {q[3]:.0f} min more on average; the last may leave {q[4]:.1f} h after the first')
        print('    possible when leaving at 14 or later: best average %.0f%%, best place %.0f%%; at 16 or later: %.0f%%, %.0f%%' % tuple(100 * np.mean(x[:, k] >= h) for h in (14, 16) for k in (0, 1)))
        print('    place chosen for 16:00, used when leaving at 12, 14, 17, 18: everybody there later than at the best place by over 1 h in', ', '.join(f'{100*np.mean(M[:, 2, b] > 1):.0f}%' for b in (0, 1, 3, 4)))
    print('how much does the hour of arrival matter? 20, 22 or 24')
    r=np.random.default_rng(4)
    for size,far in ((3,700),(3,900),(3,1200),(5,900),(5,1200)):
        G=groups(size,far,300,r); P=[];V=[]
        for g in G:
            avg,_,_=rules(g); M=[late[g][:,:,k].min(0) for k in range(3)]
            p=[np.lexsort((avg,-np.round(m,2)))[0] for m in M]
            V.append([[M[k][p[a]] for k in range(3)] for a in range(3)]); P.append([M[k][avg.argmin()] for k in range(3)])
        V=np.array(V);P=np.array(P)
        print(size,far,'best place by 20/22/24:',[f(np.median(V[:,k,k])) for k in range(3)],'best average:',[f(np.median(P[:,k])) for k in range(3)])
        print('  gain over 1 h against best average, by 22: %.0f%%; over 2 h: %.0f%%; exactly 0: %.0f%%'%tuple(100*np.mean(x) for x in ((V[:,1,1]-P[:,1])>1,(V[:,1,1]-P[:,1])>2,(V[:,1,1]-P[:,1])<=.01)))
        for k in (0,2): print('  chosen for 22 but wanted',(20,22,24)[k],': loses median %.0f min, over 1 h in %.0f%%'%(60*np.median(V[:,k,k]-V[:,1,k]),100*np.mean(V[:,k,k]-V[:,1,k]>1)))
