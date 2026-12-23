# One household with limits, all tiles (section 27).   python3 home_example.py <numbers of prepare.py> Frankfurt:45 Mainz:45 Hamburg:300
import numpy as np, sys; P = sys.argv[1]; WHO = [a.split(':')[0] for a in sys.argv[2:]]; L = np.array([int(a.split(':')[1]) for a in sys.argv[2:]])
o = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); X = T[[o.index(w) for w in WHO]]
pop = np.fromfile(P + '/residents.u32', np.uint32); live = pop > 0; can = (X <= L[:, None]).sum(0); ok = (can == len(WHO)) & live; m = np.where(live, X.mean(0), np.inf); often = np.where(live, (X * np.where(L <= 90, 5, .25)[:, None]).sum(0), np.inf)
def tell(label, i): print(f'  {label:26s} {la[i]:.3f} {lo[i]:.3f} ' + ', '.join(f'{w} {v:.0f}' for w, v in zip(WHO, X[:, i])) + f' | average {m[i]:.0f} | limits kept {can[i]} of {len(WHO)}')
print(' '.join(sys.argv[2:]), '| tiles inside', ok.sum(), 'residents there', pop[ok].sum()); tell('best average', m.argmin()); tell('best by how often', often.argmin())
if ok.any(): tell('best inside, average', np.where(ok, m, np.inf).argmin()); tell('best inside, by how often', np.where(ok, often, np.inf).argmin())
