# "Arrive by" for the whole map

`arrive-by.patch` goes on `claude/research-walks-tiles`, commit 64c687c0. It fills the button "Arrive by" of the trip picker with real values, and adds one line to the card. Link: `#trials=1&when=on&arriving=7-9&leaveby=on`.

**The page has to be packed anew:** `prototype/tiles.wasm` changed (24 to 28 KB). `engine/engine.c` did not.

## What the time means

For every moment of the chosen hours: how long before it one has to leave, with the latest trip that is still there in time. Then the mean, at most 24 hours. Waiting at the goal counts, waiting before leaving does not.

| Frankfurt, Amsterdam and Praha to Hamburg, Monday to Thursday, 7:00 to 10:00 | Leave | Arrive by |
|---|---|---|
| Average | 5 h 40 | 6 h 43 |

In the morning "Arrive by" is often longer: whoever wants to be there at 7:00 may have to leave the evening before.

## What works

- Monday to Thursday, both directions, all trains or D-Ticket only, Paris and Lyon included.
- Up to 12 places on a laptop, 6 on a phone.
- Average, longest trip, one place alone, fairness and "Show tiles" all use the new values.
- **Not yet: Friday to Sunday, and longer lists.** The button then says so in one sentence. Values for leaving never stand under "Arrive by".
- While "Arrive by" is on, the card leaves out what speaks of leaving: good hours, the week, the way back, long walks, "if everyone checks the timetable".

## The line on the card: `leaveby=on`

"All there by Friday 22:00: leave by 15:26 at the latest (first: Malmö)". Idea: `ideas/fair-division.md`, 20. It needs no further search and works on all days, for "from the places".

- Each clock time is that of the place where it happens. If the places have different clocks, the line says so: "(first: Köln, clock there)".
- Friday to Sunday the evening before is not known. The line then says who has to leave the day before, without a time.

## Checked

| Against a plain search in the bare timetable | Trips | Hours | Different |
|---|---|---|---|
| All trains | 408 | 1,224 | 0 |
| D-Ticket only | 408 | 1,224 | 0 |

- 12 places and 17 spots in 14 countries, both directions, villages with few buses among them. More than half of the journeys with all trains, and half of those with the D-Ticket, begin the day before.
- The search (`checks/arrivals_recount.c`) shares no code with the page. It was wrong twice at first, not the page: the walks to neighbouring stations at the end of a trip, and trips of about 24 hours.
- The values for leaving are the same as before in three views, 311 million bytes compared.
- In the page: `checks/site/arrivals_check.js` (both sizes; D-Ticket on laptop size) and `checks/site/arrivals_modes_check.js` (both sizes). They, the recount and the timings ran on earlier states of the picker's branch. On 64c687c0 itself ran, all passed: the modes check and `arrivals_check.js` "from the places", both on laptop size, and the example of "Show me" on both.

## How long the map takes

Seconds to work out the view anew, when the times at the stations are there already (Chromium, 4 cores):

| | Germany: arrive | leave | Hamburg: arrive | leave |
|---|---|---|---|---|
| Laptop, 1 place | 1.7 to 2.1 | 1.6 to 1.9 | 0.6 to 0.9 | 0.5 to 0.8 |
| Laptop, 6 places | 8.1 | 7.6 to 8.0 | not measured | not measured |
| Laptop, 12 places | 15.1 to 15.8 | 14.4 to 14.6 | 5.3 to 6.1 | 6.0 to 6.5 |
| Phone size, 6 places | 11.0 to 11.5 | 9.4 to 9.9 | 3.6 to 3.7 | 3.2 to 3.3 |

Nothing is searched or loaded again. But the first time after pressing the button, the map is worked out anew.

## An error that was in the page before

With several places, some tiles around Paris and Lyon never answered when the card asked for single trips. So lines such as "last trip" stayed away. The walks to the stops of the set were known, but the page was not told. It depended on what was ready first. The colours and times of the map were right. Both patches here and in `trials/card` mend it.

## For later

Friday needs the evening of Thursday. The plan is to take the search for Monday to Thursday. Thursday's timetable may differ from that a little, so trips over the night to Friday would not be exact. Saturday and Sunday would be.

Not tested: a real phone, Firefox, Safari, a slow line, a phone with a full memory.

`arrive.c` is the first try of the calculation, kept for its timings.
