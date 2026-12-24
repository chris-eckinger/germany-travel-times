# Trials for the card of a tapped spot

`card-trials.patch` holds all of them, against `claude/equal-countries-ui`, commit eabdeb21. Each is a trial of its own, off by default, with an `example` for "Show me" in the form of `claude/join-norway` (4cf5ff22).

What they share: `web/aside.js` searches another day or the other way round for the tapped spot only. It starts when the map is finished and stops when the map needs something.

## 1. Week at a glance: `#trials=1&week=on`

One row per kind of day, one field per hour, in the colours of the map; a tap on a field tells its time. Idea: `ideas/medical-imaging.md`, 5zf. Drawn by `web/week.js`, checked by `checks/site/week_check.js`.

Seconds after the card opened until each row stood (Chromium, 4 cores, no slow line). The day on the map is there at once:

| Three countries | Friday | Saturday | Sunday |
|---|---|---|---|
| Laptop size, 1 place | 2.2 to 3.0 | 3.2 to 4.7 | 4.7 to 6.4 |
| Laptop size, 3 places | 4.9 to 7.3 | 8.1 to 11.7 | 12.0 to 16.8 |
| Phone size, 1 place | 2.2 to 3.1 | 3.8 to 5.2 | 5.6 to 7.5 |
| Phone size, 3 places | 5.6 to 7.9 | 10.0 to 13.5 | 14.8 to 20.0 |

- Sweden, Denmark, Germany: 864 hours of the other days, all the same as on the map after a change to that day.
- Meanwhile the line below says for example "Working out Friday, place 2 of 3 …".
- An earlier run with places in three countries, "to the places", took 38 s, with D-Ticket 33 s.
- Loaded for the other days: 2.4 MB for a first spot, 5.7 MB more for one in another part of the country. On mobile data, where the browser tells, the other days wait for a button.

## 2. And the way back?: `#trials=1&back=on`

A button on the card, and in its place the answer: "Back: 1 h 00, about the same · last trip 23:52". Rule of the last trip: `ideas/living-navigation.md`, 27. `web/wayback.js`, checked by `checks/site/way_back_check.js`.

- Same day, same ticket, the other way round. "About the same" is up to 5 minutes, up to 2 on trips under half an hour.
- The last trip is named when the way back takes up to 3 hours. The rule was tried for up to 2; the 3 is a choice.
- Friday to Sunday, "to the places" on the map: the search does not hold the night that follows. If one still gets back before 4:00, the line says "last trip after midnight".
- Several places: the one where it is over first. With a long name the answer takes two lines.
- Answer after 0.1 to 4.1 s with one place, 0.4 to 10 s with two.
- The minutes are the same as on the map after a change of the direction (5 spots). The trips behind the last trip give the page's hourly minutes again, at most 0.6 minutes apart (10 cases of 24 hours).

Not shown, both: with more than 6 places, while comparing, for "Longest trip" and "Fairness".

Not tested: a real phone, Firefox, Safari, a slow line.
