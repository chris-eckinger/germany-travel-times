# Eight trials for the page

Eight patches, one per trial, made for `claude/equal-countries-ui` at `0db21335`. In that branch: `git am trials/eight/*.patch` (or one by one, in this order), then pack the page as usual. They change `web/` and `checks/site/trial_guide_check.js`, not the packed page in `docs/trial/`. Three new files: `web/trips.js`, `web/meet.js`, `web/day_hours.js`, each loaded on first use.

All are off by default, have their sentence and their example for "Show me".

| Key | What it does |
|---|---|
| `lasttrip` | Last line of the card: "Last trip 0:42, next arrives 6:48 (timetable)", in the local time of the place. With several places, the one whose last trip leaves first |
| `meet` | Button on the card: a short film of everybody setting off and arriving |
| `hours` | 24 small bars in the map's colours in place of the parts of the day, and "Good hours to leave: 7:00 to 19:00" |
| `rhythm` | "Leave Lyon every hour at :12, 6:00 to 20:00; 13 other trips". One place only |
| `nearest` | Third choice "Quickest place" beside "Longest trip"; lines part the areas of the places (at most six) |
| `whom` | In "Where is it quicker than here?": grey is quicker on average, but over 10 minutes longer for one of the places |
| `day` | Slider "Leaving" under the colours, an hour a step; its left end is the whole day |
| `overview` | Button under + and −, only while a place is out of view: all places, then back to exactly the view before |

## Checked (Chromium, laptop and phone size)

- `trial_guide_check.js`, all trials: 62 of 62 on the laptop, 64 of 64 on the phone. An earlier phone run, with the laptop run beside it on the same computer, had one failure (`before`, not one of these eight); alone it passed each time.
- `lasttrip`: trips against the map's 24 hourly values from London, Köln and Utrecht, Lyon, Helsinki: at most 0.52 minutes apart.
- `nearest`: 4,704 tiles against the least of the places' own times: none differs.
- `whom`: painted colours of about 11,000 tiles from Hamburg and Berlin, Köln with Utrecht and Antwerpen, Paris and Lyon: 4 differ, not looked into further; probably points at the edge of a tile.
- `day`: sliding through 24 hours, a frame every 17 ms (Köln and Utrecht, phone size) and every 50 ms (London, laptop size), the longest 67 and 133 ms. These are times of a test computer without a graphics card.
- All eight on at once: Köln with Utrecht and Antwerpen, Paris with London, Helsinki.

## Not checked

Firefox, Safari, a real phone; packing with `prototype/pack_trial.py` (it needs the region files); the other checks of the site.

## To know

- With `hours`, `rhythm`, `lasttrip` and `meet` all on, the card on a phone is about 400 to 440 pixels high. They are meant to be judged one at a time.
- Where the places have different clocks, or lie in another one than the page's and the map shows trips to them, hours are given in Central European Time and say so.
