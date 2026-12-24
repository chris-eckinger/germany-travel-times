# "Week at a glance" for lists

Trial `weeklist`, off at first. A patch on top of `trials/page-words/page-words.patch`; apply that one first, then `git apply trials/week-list/week-list.patch`. Link: `#trials=1&weeklist=on`.

The box "Week at a glance" for seven places or more, and by the longest trip from two places on. It stands where the box for fewer places stands: on the card, behind "More". Nothing is searched before "More" is pressed.

## One search for each day

The trips between the tapped spot and all places come from **one** search that has the spot as its place and goes the other way round. An hour still means the hour of leaving, whoever leaves. So the other three days are three searches, for 8 places as for 49. The day on the map needs none: it comes from the map, so the box and the card show the same number.

- `listweek.js`: the searches, one day after the other, only after "More" is pressed and when the map is finished. Of each search only the times at the stops beside the places are kept.
- `tileworker.js`: `atPlaces`, the 24 hours of every place in one go.
- `main.js`: `weekOfList`, `rowOfList` (weights, the longest trip and hours without a trip by the rules of the map), `rowOfMap`.
- `trialguide.js`: a guide may name a ready-made list (`list`). "Show me" takes ESN East, 8 places, and a spot near Ilmenau.

On mobile data the other days wait for "Load the other days", as with fewer places.

## Does it agree with the map?

`checks/site/week_list_check.js` reads the box, then chooses that day on the map and compares every hour and the average, as shown, to the minute. The table is from the state of the page before (1b816bc2 and 93c1e8db); on 58eebc7c two of the rows were run again with 4 and 3 spots, also without a difference.

| List | Size | Spots | Days compared | Hours | Different |
|---|---|---|---|---|---|
| 49 places | laptop | 10 | Sunday | 240 | 0 |
| 49 places | phone | 4 | Sunday | 96 | 0 |
| 10 places | laptop | 10 | Friday, Saturday, Sunday | 720 | 0 |
| 10 places, longest trip | laptop | 4 | Friday, Sunday | 192 | 0 |
| 8 places in 6 countries, different weights, "to the places" | laptop | 5 | Saturday, Sunday | 240 | 0 |

The method alone, place by place (up to 10 places, 10 spots, Monday to Thursday and Sunday): largest difference 1 minute in a single hour, mostly 0.

## How long it takes

From the tap, 49 places, 4 spots, box shown at once (before it moved behind "More"), on a machine with four cores; the phone is only the phone's page at a phone's size, a real one is slower.

| | First other day | All four days, middle | Longest |
|---|---|---|---|
| Laptop | 3 to 6 s | 11 s | 13 s |
| Phone size | 4 to 12 s | 14 s | 19 s |

The day on the map stands there within a second. About 3 to 5 s go by per day. Loaded for the first spots: 7 to 9 MB.

## Could follow in the same way (not built)

- **Best hour to leave:** stands on the card already for the day on the map (seen with 8 places). For the other days the hours are there, no search needed.
- **"And the way back?":** one more search, about as long as one day.
- **Last trip:** from the search of the way back, for each place. For a list the useful answer is the last hour at which everybody still gets home.
