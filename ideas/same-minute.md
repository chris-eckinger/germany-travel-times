# Ten stops in the same minute

From genetics: a cheap test reads only some places of the DNA, and the rest is filled in from people read completely ("imputation", [review of 2018](https://doi.org/10.1146/annurev-genom-083117-021602), abstract read, found through PubMed). Here: some timetables give real times only for a few stops. The stops between get the last known time. Can other trips on the same stretch fill them in?

**Example** (Great Britain, morning bus towards Canterbury): Cranmer Close 9:04, then nine more stops over 5 km, all 9:04, then the bus station 9:25. The map lets people arrive at the last of these stops about 19 minutes too early, and asks those who board there to be at the stop far too early.

## How often

Finished files, weekday. A gap: 3 km or more in no time at all.

| Country | Gaps | Trips with a gap that has a later time | Too early by, middle / most | Gaps with 5 min or more |
|---|---|---|---|---|
| Germany | 6,460 | 4,047 of 847,506 | 2.6 / 33 min | 533 |
| Great Britain | 512 | 350 of 435,118 | 7.0 / 19 min | 350 |
| Netherlands | 216 | 208 of 122,561 | 3.2 / 3 min | 0 |
| Norway | 47 | 38 of 73,747 | 1.5 / 6 min | 15 |
| Spain | 37 | 27 of 63,682 | 6.1 / 14 min | 16 |
| France | 30 | 30 of 321,122 | 0.9 / 7 min | 2 |
| Estonia | 22 | 22 of 16,263 | 0.8 / 2 min | 0 |
| Finland | 20 | 19 of 59,136 | 0.9 / 18 min | 1 |
| Sweden | 18 | 16 of 130,192 | 3.2 / 5 min | 0 |

Ireland 3, Lithuania 2, Cyprus and Latvia 1 each; none in Belgium, Czechia, Denmark, Iceland, Luxembourg, Slovakia, Slovenia, South Tyrol-Trentino. "Too early by" is an estimate by the filling below, not a known truth.

## Does the filling work?

Test on up to 20,000 good stretches per country (six hops, 3 km or more): times hidden, only start and end kept. Largest error on the stretch, middle case:

| | Germany | Great Britain | Spain | Sweden |
|---|---|---|---|---|
| left as it is (all stops at the start time) | 8.0 min | 8.2 | 11.5 | 7.0 |
| spread by distance | 1.0 | 0.9 | 1.3 | 1.1 |
| **from other trips on the same stretch, else by distance** | **0.2** | **0.4** | **0.2** | **0.5** |

In 95 of 100 cases the last way is within 1.1 to 2.1 minutes (Germany 1.1).

## What to make of it

- Filling works very well, but under 0.5% of trips in Germany need it, and under 0.1% in Great Britain. **A small repair for the build, not urgent.** Filled times are estimates and would have to be named as such.
- **Not every gap is a mistake.** In Rinteln a whole district has 19:25 and the next one 20:05: this looks like a call-taxi that is due somewhere in that span (not checked with the operator). Many German gaps lie in rural northern Hesse and may be of the same kind. Such trips should not be filled. A possible sign: hardly any stop of the trip has a time of its own.
- Useful at once as a **check at every update**: count the gaps per country. A sudden rise means that a source has stopped giving times between its main stops. The numbers above are the starting point.

## Limits

One weekday. Distances in a straight line. The good stretches of the test are ordinary lines; the lines with gaps may be harder: in Germany 30% of their hops had no other trip and were spread by distance, in the Netherlands 82%. Smaller gaps (under 3 km) are not counted. Effect on whole journeys not calculated. No example was compared with the operator's own table.
