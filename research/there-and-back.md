# There and back: does it matter which way the map counts?

Research note, 24 December 2026. The page starts with times **from** the places. Would somebody who overlooks this, or never switches, choose badly? Nothing was built.

**In short:** the map can stay as it is. The best spot for a group is nearly always the same in both directions. But **the way home can be much longer for somebody who lives in the country**, because the last bus leaves in the late afternoon. That is worth a line on the card, on request.

## Measured

60 homes in Germany drawn by residents, 20 each in large cities, in between and in the country; Monday to Thursday, the page's usual hours by day; all inhabited tiles, both directions, with the page's own engine.

| Home | Spots 25 to 100 km away: typical difference between the directions | One resident in ten lives where it is at least |
|---|---|---|
| city | 3 min | 11 min |
| in between | 4 min | 15 min |
| country | 12 min | 39 min |

**Does a group choose a worse spot?** Hardly. 300 random groups of three, homes within 300 km of the first: taking the best spot by the times "from" costs each person 0 minutes there and back in the typical group and at most about 1 in nine groups of ten (most: 25).

**Does somebody get a surprise on the way home?** At that best spot, for one person at least, the way back is 30 minutes or more longer than the way there:

| Homes | 30 min or more | 60 min or more |
|---|---|---|
| all in cities | 0% of groups | 0% |
| mixed | 20% | 11% |
| all in the country | 41% | 17% |

**Why:** four country homes with a clear difference, by the hour of leaving. Typical minutes to and from spots 25 to 100 km away, leaving between 16:00 and 20:00:

| Home (rounded point) | There | Back home |
|---|---|---|
| 48.5, 11.4 | 171 | 228 |
| 49.7, 9.4 | 292 | 360 |
| 53.5, 12.3 | 232 | 308 |
| 52.8, 7.5 | 448 | 378 |

In the morning and at midday the two directions differ by 15 minutes at most. My reading: whoever arrives late in the afternoon finds no bus for the last part, and the wait counts. In the fourth home it is the other way round: getting away in the evening is the hard part.

## Would a visitor notice it, and miss it?

In cities no. In the country yes: for them it decides whether a meeting works at all. The page can already show it (direction "to", and "Evening"), but nobody will look who does not suspect it, and on a phone the switch lies behind the bar. One of the people quoted in [real-use.md](real-use.md) was surprised that there and back differ.

## Proposal

A quiet button on the card of a tapped spot: **"And the way back?"** It answers with one line, for leaving between 16:00 and 20:00: "Back, leaving 16:00 to 20:00: 3 h 10 on average, longest for Lena (5 h 08)" (invented numbers).

- **Effort:** one calculation from the tapped spot, however many places there are, as one search gives the times to everywhere. About 3 s here, longer on a phone; that is why it waits for a tap. Speed on a phone not measured.
- **Against it:** the card is already long, its wording is with the owner, and a line that only helps country homes is one more thing for everybody else. A button is easy to overlook, too.
- **One feature, not two:** "last trip", an idea already put aside, answers part of the same question. If either is built, it should cover both. The proposal goes to the owner after the card's wording is settled; nothing is built now.
- **Not to be shared:** it names one person's time ([rules](after-the-spot.md#rules-for-everything-that-is-shared)).
- **Not proposed:** a map of there and back together. It would hardly change which spot is best.

## Limits

Germany only, one timetable, Monday to Thursday. 60 homes; the four in the last table were picked for their clear difference, so they show the reason, not how common it is. Groups were drawn from the same 60 homes. Nobody was asked. No literature search: the question was about our own numbers.

Scripts: [`both_directions.py`](there-and-back/both_directions.py), [`meeting_spots.py`](there-and-back/meeting_spots.py); the times come from [`times_to_spots.mjs`](after-the-spot/times_to_spots.mjs), run once with "to" and once with "from".
