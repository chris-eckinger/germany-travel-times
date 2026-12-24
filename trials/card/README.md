# Trials for the card of a tapped spot

Each is off by default. Patches against `claude/equal-countries-ui`, commit eabdeb21, in the order of this list.

## 1. Week at a glance: `week-at-a-glance.patch`

Switch: `#trials=1&week=on`. Idea: `ideas/medical-imaging.md`, 5zf (branch `claude/ideas-medical-imaging`).

- **What to do:** Add a place and tap a town: one row per kind of day, one field per hour, in the colours of the map. Tap a field for its time.
- **Example:** from Dresden Hauptbahnhof (51.0403, 13.7320), spot in Kyritz (52.944, 12.397): "Saturday: 17 min longer than Mon–Thu."
- **How:** `web/aside.js` searches the other days for this one spot only, after the map is finished, and stops when the map needs something. The way back and the ticket comparison can use the same file. `web/week.js` draws.
- **On mobile data** (where the browser tells) the other days wait for a button, "Load the other days". Tried with a browser that was told so: nothing starts before, all rows 5.5 s after.

Measured in Chromium, 4 cores, no slow line:

| | Laptop size | Phone size |
|---|---|---|
| One place: all four rows after the tap | 5.8 to 8.0 s | 7.5 to 9.5 s |
| Three places, first spot | 17 to 38 s | not measured |

- The times after the tap include 0.7 s that the check itself waits.
- Loaded for the other days: 2.4 MB for a first spot, 5.7 MB more for one in another part of the country.
- `checks/site/week_check.js`: 288 hours at each size are the same as on the map after a change to that day. By hand also three places from and to, and D-Ticket: 288 hours, none different.
- With more than 6 places, for a comparison, "Longest trip" and "Fairness" the grid is not shown.

Not tested: a real phone, Firefox, Safari, a slow line.
