# Can "everybody there by" be read from the 24 hourly values? python3 weekend_formula.py <folder of weekend_places.py> <prefix of weekend.c>
from weekend_read import *
T = load('from', 24, np.uint16).astype(np.float64); r = np.random.default_rng(4); border = np.array([22, 24, 30, 36]) * 60
for column, hour in ((1, 14), (2, 16)):
    true = np.where(friday[:, :, column] < NEVER, friday[:, :, column] / 60, 9999)
    guess = {'value of the hour': hour * 60 + T[:, :, hour], 'between two hours': hour * 60 + (T[:, :, hour - 1] + T[:, :, hour]) / 2, 'earliest of the hours from then on': np.min([(h + .5) * 60 + T[:, :, h] for h in range(hour, 24)], 0)}
    for label, g_ in guess.items():
        rows = []
        for g in groups(3, 900, 200, r):
            a, b = true[g].max(0), g_[g].max(0); k = a < 2160; rows.append((np.median((b - a)[k]), np.percentile(np.abs(b - a)[k], 90), np.mean(np.digitize(a, border, right=True)[k] != np.digitize(b, border, right=True)[k]), np.mean((a <= 1440) & (b > 1440)) / max(np.mean(a <= 1440), 1e-9), np.mean((a > 1440) & (b <= 1440)) / max(np.mean(b <= 1440), 1e-9)))
        x = np.array(rows); print(f'leaving {hour}:00, {label}: off by {np.median(x[:,0]):+.0f} min, 9 in 10 within {np.median(x[:,1]):.0f}; another colour {100*np.mean(x[:,2]):.0f}%; of the true Friday tiles missed {100*np.mean(x[:,3]):.0f}%, of the shown ones wrong {100*np.mean(x[:,4]):.0f}%')
