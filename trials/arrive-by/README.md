# "Arrive by" for the whole map

"Arrive by" in the trip picker with real values, and one line on the card. The first part, Monday to Thursday, has been taken into `claude/research-walks-tiles`. `arrive-by.patch` is the second part, on commit c39ada76 of that branch: Friday to Sunday, and less memory. Link: `#trials=1&when=on&leaveby=on`, then press "Arrive by". `arriving=7-9` in a link works together with a list of places, like `leaving=`.

Only scripts change in the second part, no data and no engine.

## What the time means

For every moment of the chosen hours: how long before it one has to leave, with the latest trip that is still there in time. Then the mean, at most 24 hours. Waiting at the goal counts, waiting before leaving does not.

| Frankfurt, Amsterdam and Praha to Hamburg, Monday to Thursday, 7:00 to 10:00 | Leave | Arrive by |
|---|---|---|
| Average | 5 h 40 | 6 h 43 |

In the morning "Arrive by" is often longer: whoever wants to be there at 7:00 may have to leave the evening before.

## What works

- Every kind of day, both directions, all trains or D-Ticket only, Paris and Lyon included.
- Up to 12 places on a laptop, 3 on a phone (`arrivingMostPlaces` in `web/settings.js`; for 6 see "Memory").
- Average, longest trip, one place alone, fairness and "Show tiles" all use the new values.
- **Not yet: longer lists.** The button then says so in one sentence. Values for leaving never stand under "Arrive by".
- While "Arrive by" is on, the card leaves out what speaks of leaving: good hours, the week, the way back, long walks, "if everyone checks the timetable".

## Friday to Sunday

Whoever wants to be there on Saturday morning may leave on Friday evening. So from Friday to Sunday every place needs a second search, for the day before. The page starts it when "Arrive by" is pressed, and keeps it like any other search. Going back to "Leave at" costs no new search.

The evening before a Friday is a Thursday: a day with the timetable of Monday to Thursday, after which Friday comes. It gets a search of its own ("thursday" in `daysAround`), as with the plain Monday to Thursday search 12 of 489 hours came out differently, by up to 39 minutes. It needs no files that Friday does not load anyway.

## The line on the card: `leaveby=on`

"All there by Friday 22:00: leave by 15:26 at the latest (first: Malmö)". Idea: `ideas/fair-division.md`, 20. It needs no further search and works on all days, for "from the places".

- Each clock time is that of the place where it happens. If the places have different clocks, the line says so: "(first: Köln, clock there)".
- Friday to Sunday the evening before is not known. The line then says who has to leave the day before, without a time.

## Checked

| Against a plain search in the bare timetable | Trips | Hours | Different |
|---|---|---|---|
| Monday to Thursday, all trains | 408 | 1,224 | 0 |
| Monday to Thursday, D-Ticket only | 408 | 1,224 | 0 |
| Friday, all trains | 204 | 612 | 0 |
| Saturday, all trains | 204 | 612 | 0 |
| Sunday, all trains | 204 | 612 | 0 |

- 12 places and 17 spots in 14 countries, both directions, villages with few buses among them. More than half of the journeys with all trains, and half of those with the D-Ticket, begin the day before.
- The search (`checks/arrivals_recount.c`) shares no code with the page. It was wrong twice at first, not the page: the walks to neighbouring stations at the end of a trip, and trips of about 24 hours.
- The values for leaving are the same as before in three views, 311 million bytes compared.
- In the page: `checks/site/arrivals_check.js` (both sizes; D-Ticket on laptop size) and `checks/site/arrivals_modes_check.js` (both sizes). They, the recount and the timings ran on earlier states of the picker's branch. On a61d2603 with the patch ran: `arrivals_check.js` for Friday "from the places" with its recount, the modes check for Saturday, the example of "Show me", all on laptop size, and `when_check.js` without its part about the start map (113 checks). All passed.
- Not recounted: D-Ticket only from Friday to Sunday. Not tried: a real phone, Firefox, Safari, a slow line.

## How long the map takes

Seconds to work out the view anew, when the times at the stations are there already (Chromium, 4 cores):

| | Germany: arrive | leave | Hamburg: arrive | leave |
|---|---|---|---|---|
| Laptop, 1 place | 1.7 to 2.1 | 1.6 to 1.9 | 0.6 to 0.9 | 0.5 to 0.8 |
| Laptop, 6 places | 8.1 | 7.6 to 8.0 | not measured | not measured |
| Laptop, 12 places | 15.1 to 15.8 | 14.4 to 14.6 | 5.3 to 6.1 | 6.0 to 6.5 |
| Phone size, 6 places | 11.0 to 11.5 | 9.4 to 9.9 | 3.6 to 3.7 | 3.2 to 3.3 |

From Monday to Thursday nothing is searched or loaded again, but the first time after pressing the button, the map is worked out anew. From Friday to Sunday the second searches come on top, once. Seconds from pressing "Arrive by" to the finished map, Saturday (Sunday at phone size with 3 places):

| Places | 1 | 3 | 6 | 12 |
|---|---|---|---|---|
| Laptop | 6 | 16 to 21 | not measured | 83 to 97 |
| Phone size | 7 | 16 | 47 to 69 | not offered |

## Memory

Highest value of the page in Chromium, in GB. In the first part all work went to the workers at once, and the copies took 5.2 GB with 12 places. Now it goes in steps, at the same speed.

| | Leaving | Arriving, Mon to Thu | Arriving, Fri to Sun |
|---|---|---|---|
| Laptop, 12 places | 2.2 | 2.9 (before: 5.2) | 2.9 |
| Phone size, 6 places | 1.6 | 1.7 (before: 3.0) | 2.0 |
| Phone size, 3 places | 1.1 | 1.0 | 1.2 |

iPhones close a page at about 1.5 to 2 GB, so on phones it stays at 3 places until somebody has tried 6 on a real one.

## An error that was in the page before

With several places, some tiles around Paris and Lyon never answered when the card asked for single trips. So lines such as "last trip" stayed away. The walks to the stops of the set were known, but the page was not told. It depended on what was ready first. The colours and times of the map were right. Both patches here and in `trials/card` mend it.

## For later

Friday needs the evening of Thursday. The plan is to take the search for Monday to Thursday. Thursday's timetable may differ from that a little, so trips over the night to Friday would not be exact. Saturday and Sunday would be.

Not tested: a real phone, Firefox, Safari, a slow line, a phone with a full memory.

`arrive.c` is the first try of the calculation, kept for its timings.
