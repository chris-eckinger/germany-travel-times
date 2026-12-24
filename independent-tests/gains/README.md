# Why did places get quicker between two states of the timetables?

23/24 December 2026, state 5b160c4f (whole timetables as live until then) against 9ecfc044 (22 countries).

| | From Frankfurt | From Rostock |
|---|---|---|
| Tiles 10 minutes or more quicker (4,000 random tiles in Germany, mean of 72 departures, Mon-Thu) | 23.9% | 21.5% |
| Of that gain: added stops farther than 4 km on foot | 94.2% | 96.8% |
| added stops up to 4 km | 0.9% | 1.2% |
| timetable and changes on foot | 4.9% | 2.0% |
| Tiles 10 minutes or more quicker with the added stops up to 4 km alone | 0.2% | 0.3% |

- Germany alone, without its neighbours. Counted by residents, 11.8% from Frankfurt (not calculated for Rostock).
- 16 German trips followed: the walks exist on real paths (a second route planner: 14 of 16 much the same length), 45 of 46 rides were in the old timetable, the other is a new coach; of 10 last rides compared with an independent planner 9 agree to the minute.
- Czechia from Prague, 120 random tiles: 45 quicker by 10 minutes or more, 44 of them with a last walk over 4 km. France from Strasbourg, 24 random tiles: 13 and 13.

The scripts want a folder that holds `attO` and `attN`; in each of them `docs` leads to the site of that state (whole timetables) and `independent-tests/connections.mjs` is a copy:

    node --max-old-space-size=11000 shares.mjs <folder> weekday 20 out.json "Frankfurt,50.107,8.663"
    python3 table.py out.json
    node follow.mjs <folder> out.json weekday "Frankfurt,50.107,8.663" 16
    node rides.mjs <folder> <output of follow.mjs> weekday
    node abroad.mjs <folder> czechia weekday Praha 50.083 14.435
