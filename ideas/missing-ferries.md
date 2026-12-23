# Missing ferries

Found through the [hidden borders](hidden-borders.md): the costliest border in Germany was a ferry that is not in the timetable. Question: how many are missing, and does it matter? Programs: `trials/missing-ferries/`. 23 December 2026.

## What came out

The street map (OpenStreetMap) has 843 usable ferry lines in Germany that take people on foot. 121 of the car ferries among them have no counterpart in our timetable. Most are small and lie far from a stop on one side; 6 are closed on a winter weekday. 48 are left, and these were put in as links between the stops within 1.5 km of both landings: crossing time plus half the interval.

Times between 788 places within 30 km of such a ferry, pairs up to 60 km apart, mean of three times on a weekday:

- **99.7% of the 99,800 pairs change by less than 5 minutes.** 280 pairs gain 5 minutes or more, 80 gain 20 or more.
- **Nearly all of the gain comes from few ferries:**

| Ferry | Pairs 5 min or more faster | Gain in the middle, pairs under 20 km | Largest gain |
|---|---|---|---|
| Glückstadt-Wischhafen (Elbe) | 93 | 33 min | 57 min |
| Bleckede-Neu Bleckede (Elbe) | 67 | 18 min | 39 min |
| Bingen-Rüdesheim (Rhine) | 40 | 17 min | 43 min |
| Ingelheim-Oestrich-Winkel (Rhine) | 25 | 10 min | 23 min |
| St. Goar-St. Goarshausen (Rhine) | 15 | 9 min | 13 min |
| Bad Honnef-Rolandseck (Rhine) | 9 | 8 min | 23 min |
| Königswinter-Mehlem (Rhine) | 8 | 27 min | 40 min |
| Walsum-Orsoy (Rhine) | 6 | 11 min | 26 min |
| Brunsbüttel (Kiel Canal) | 5 | 23 min | 48 min |

So a short list by hand would do, about nine ferries. A person at Glückstadt sees a wrong map today; hardly anyone else notices.

## A warning

**The street map says the Bleckede ferry runs, and the county stopped it on 22 May 2026 until further notice** (from a search result; whether it runs again was not found). In January 2026 ice stopped it too. So the street map is good for finding candidates, but every ferry has to be confirmed with its operator before it goes in. Confirmed so far: only Glückstadt-Wischhafen (all year, about every 30 minutes, 20 minutes across). Bingen-Rüdesheim: two tourist pages give 5:30 to 22:00 daily.

## Limits

- The interval is a guess where the street map has none: 10 minutes on rivers, 30 on longer crossings.
- Links work at any hour in the trial; the three times tried (7:10, 11:25, 16:15) lie within the opening hours the map gives. 19 of the 48 have no readable opening hours.
- Passenger-only ferries (the other part of the 756 without a counterpart) were not tried; many run in summer only.
- One place per 9 km square: people living at the landing gain more often than the table shows.
- Only Germany.
- Straight lines for the walk to the landing.
