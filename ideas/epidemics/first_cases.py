# From the times to a few tiles, forecast the times to all others.   python3 first_cases.py <folder of workplaces.c>
# Learnt from 800 starts, judged on 400 others. Only tiles over 60 km from the start are judged.
import sys, numpy as np
P = sys.argv[1]; H = np.load(P + '/homes.npy'); J = np.load(P + '/jobs.npy'); M = np.empty((len(J), 60000), np.float32)
for k in range(4): M[k::4] = np.fromfile(f'{P}/m.{k}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(4); hs = r.choice(60000, 6000, False); X = np.minimum(M[:, hs], 1440).astype(float); H = H[hs]; s = r.permutation(1200); A, B = s[:800], s[800:]
D = np.hypot((J[:, None, 0] - H[None, :, 0]) * 111.2, (J[:, None, 1] - H[None, :, 1]) * 70); far = D[B] > 60; mu = X[A].mean(0); Z = X[A] - mu; W = X[B] - mu
def greedy(k):                      # the tile that explains most of what is still open, one after the other
    R = Z.copy(); out = []
    for _ in range(k):
        g = R.T @ R; v = np.diag(g); s_ = (g ** 2).sum(0) / np.maximum(v, 1e-6); s_[v < .02 * Z.var(0).mean() * len(A)] = 0; s_[out] = 0; j = int(s_.argmax()); out.append(j); u = R[:, j] / np.sqrt(v[j]); R -= np.outer(u, u @ R)
    return out
def judge(c):
    G = Z[:, c]; beta = np.linalg.solve(G.T @ G + 800 * 25 * np.eye(len(c)), G.T @ Z); e = np.abs(W - W[:, c] @ beta)[far]; t = X[B][far]; return np.median(e), np.quantile(e, .9), 100 * (e < .1 * t).mean()
best = greedy(100); hub = X[A].mean(0).argsort()
print('tiles known | best chosen: middle error, worst tenth from, within 10% | drawn at random | the best-linked ones')
for k in (1, 3, 5, 10, 20, 50, 100):
    q = [judge(best[:k]), np.mean([judge(r.choice(6000, k, False)) for _ in range(8)], 0), judge(hub[:k])]; print(k, '|', ' | '.join(f'{a:.0f} min, {b:.0f}, {c:.0f}%' for a, b, c in q))
print('the first ten chosen (lat, lon, average minutes):', [(round(float(H[j, 0]), 2), round(float(H[j, 1]), 2), int(mu[j])) for j in best[:10]], '; middle of all', int(np.median(mu)))
