# Kept detail: new picture = new coarse picture + (old picture - old coarse picture). Coarse: one real tile per cell of resolution 7.
#     python3 kept-detail.py FOLDER_WITH_FOLDERS
# Expects the folders ber ham muc koe lei fra rue (places), sun (Berlin, Sunday) and bto (towards Berlin), each filled by tile-values.js.
# Read as: region, right colour with the coarse picture alone > with kept detail (middle error / 9 of 10 below, minutes). Only tiles that are not coarse ones count.
import json, sys
import numpy as np
NAMES = ('Berlin', 'Magdeburg', 'Hamburg', 'Munich', 'Prague', 'Utrecht')
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440], float)
colour = lambda value: np.searchsorted(BORDERS, value, side='right')
held = {}
def picture(place, name):
    if (place, name) not in held:
        classes = json.load(open(f'{sys.argv[1]}/{place}/{name}.json'))
        rows = np.array([row for one in classes for row in one['rows']], float)
        kind = np.concatenate([[number] * len(one['rows']) for number, one in enumerate(classes)])
        cell = rows[:, 0].astype(int) >> 6; order = np.argsort(cell[kind == 0]); at = np.searchsorted(cell[kind == 0][order], cell)
        held[place, name] = rows[:, 1], rows[kind == 0][order][at, 1], kind > 0
    return held[place, name]
def score(exact, coarse, detail, counted):
    guess = coarse + detail; good = counted & ~(np.isnan(exact) | np.isnan(guess)); off = abs(guess - exact)[good]
    right = lambda values: 100 * (colour(values[good]) == colour(exact[good])).mean()
    return right(coarse), right(guess), np.median(off), np.percentile(off, 90)
def line(title, one): print('%-26s' % title, ' '.join('%s %.0f>%.1f (%.1f/%.0f)' % ((name[:3],) + score(*one(name))) for name in NAMES))
detail = lambda place, name: picture(place, name)[0] - picture(place, name)[1]
for title, old, new in (('Hamburg from Berlin', 'ber', 'ham'), ('Munich from Berlin', 'ber', 'muc'), ('Munich from Hamburg', 'ham', 'muc'), ('Rostock from Berlin', 'ber', 'rue'), ('Cologne from Berlin', 'ber', 'koe'), ('Leipzig from Berlin', 'ber', 'lei'), ('Frankfurt from Cologne', 'koe', 'fra'), ('Sunday from weekday', 'ber', 'sun'), ('towards from away', 'ber', 'bto')):
    line(title, lambda name: (picture(new, name)[0], picture(new, name)[1], detail(old, name), picture(new, name)[2]))
LIST = ['ham', 'muc', 'koe', 'lei', 'fra', 'rue']; print('Mean of six places, all of them coarse, with the detail of:')
for title, some in (('Berlin, not in the list', ['ber']), ('1 of the list', ['lei']), ('2 of the list', ['ham', 'fra']), ('3 of the list', ['ham', 'muc', 'lei'])):
    line(title, lambda name: (np.mean([picture(p, name)[0] for p in LIST], 0), np.mean([picture(p, name)[1] for p in LIST], 0), np.mean([detail(p, name) for p in some], 0), picture('ham', name)[2]))
