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

A person at Glückstadt sees a wrong map today; hardly anyone else notices. A short list by hand is enough.

## The list, confirmed on the operators' own pages (23 December 2026)

First and last departure on a winter day; "every" is the usual gap in the daytime.

| Ferry | Mon-Fri | Sat | Sun | Every | Crossing | On foot |
|---|---|---|---|---|---|---|
| [Glückstadt](https://www.frs-elbfaehre.de/en/schedule)-Wischhafen, from Glückstadt | 5:15-23:15 | 6:45-23:15 | 6:45-23:15 | 30 min; after 20:15 only 21:45 and 23:15 | [20 min](https://www.frs-elbfaehre.de/en/on-board/faqs) | [yes, 3.40 euros](https://www.frs-elbfaehre.de/en/fahrpreise/passengers-and-vehicles) |
| the same, from Wischhafen | 4:30-22:30 | 6:00-22:30 | 6:00-22:30 | 30 min; after 19:30 (Sun 20:30) only 21:00 and 22:30 | 20 min | yes |
| [Bleckede](https://faehrbetrieb-wilhelm.com/fahrzeiten)-Neu Bleckede | 5:00-23:00 | 5:00-23:00 | 9:00-21:00 | not stated | not stated (street map: 10 min) | [yes, 1.50 euros](https://faehrbetrieb-wilhelm.com/preise/) |
| [Bingen-Rüdesheim](https://www.bingen-ruedesheimer.de/cms-data/file/Fahrplaene-Rheinfaehren.pdf) | 5:30-22:00 | 5:30-22:00 | 5:30-22:00 | "without a break"; the two sides 10 min apart | 10 min at most | yes, 2.90 euros |
| [Oestrich-Winkel-Ingelheim](https://www.frs-rheinfaehren.de/ingelheim-oestrich-winkel/fahrplan) | 5:50-20:15 | 9:00-20:15 | 9:00-20:15 | 20 min to 9:00 and 16:00-18:00, else 30 | 10 to 15 min between the two departures | probably (a local transport ticket is valid on it); not on this page |
| [St. Goar-St. Goarshausen](https://www.frs-rheinfaehren.de/faehre-loreley/fahrplan) | 5:30-21:05 | 6:20-21:05 | 7:20-21:05 | 20 min | 10 min at most | [yes](https://www.frs-rheinfaehren.de/faehre-loreley) |
| [Bad Honnef-Rolandseck](https://www.faehre-honnef.de) | 6:30-21:00 | 6:30-21:00 | 8:00-21:00 | to and fro | not stated (street map: 3 min) | yes, 1.50 euros |
| [Walsum-Orsoy](https://www.rheinfaehre-walsum.de/) | 6:15-20:00 | 8:00-18:00 | 10:00-18:00 | 20 min to 8:00, then 5 to 10 | about 4 min | yes, 2.20 euros |
| [Brunsbüttel](https://www.wsa-nord-ostsee-kanal.wsv.de/Webs/WSA/WSA-Nord-Ostsee-Kanal/DE/1_Wasserstrasse/2_Tunnel-Bruecken-Faehren/3_Faehren/Faehren_node.html), Kiel Canal | day and night | day and night | day and night | not stated (the town: 10 min) | not stated (street map: 2 min) | yes, free |
| Königswinter-Mehlem | **not confirmed** | | | | | the operator's page did not answer; a forum post gives 5:45-21:45, weekends from 7:45 |

Notes:

- The pages of Bingen, Ingelheim and St. Goar are headed 2026; no 2027 table was online yet. Glückstadt's is for 2 January to 31 March 2027. It stops for about 14 days from 1 March 2027.
- Walsum-Orsoy is on holiday from 24 December to 3 January. So on our Saturday and Sunday tables (2 and 3 January, fill days) it does not run, on 7, 8 and 13 to 17 January it does.
- Bleckede stood still from May 2026 and has run again since 23 November 2026. Ice stopped it in January 2026. The operator has a separate table for high water.
- The nearby ferry Godesberg-Niederdollendorf announces a stop from 14 December 2026 while the same page says "running". Not on this list, but worth a look if it is in our timetable.
- The other canal ferries run day and night too and are free, but change nothing in the trial except Kudensee a little.

## Other countries

The same comparison with the merged timetable of all countries (one weekday; 7:10, 11:25 and 16:15; places up to 60 km apart, in the neighbourhood of the ferries tried). Only car ferries that the street map says take cars. "Tried" are those with stops within 1.5 km of both landings, no direct trip between them, and at most 90 minutes of crossing.

| Country | Car ferries on the street map | A ship or bus already does it | Too far from stops | Tried | What is left |
|---|---|---|---|---|---|
| **Denmark, Sweden** | 50 and 65 | 11 and 24 | 22 and 26 | 15 and 13 | **Helsingør-Helsingborg**, far ahead of all others; then Hundested-Rørvig and Hvalpsund-Sundsøre |
| Norway | 340 | 238 | 41 | 56 | a few island ferries north of Stavanger, one to three pairs of places each; most look like further branches of lines we have |
| Great Britain | 59 | 42 | 5 | 11 | Troon-Brodick, which does not sail from 19 January to 25 March 2027. Arran's main ferry from Ardrossan is in our data |
| Ireland | 10 | 6 | 2 | 2 | nothing for January (Rathmullan-Buncrana: one pair of places; season not checked) |
| Netherlands | 54 | 9 | 27 | 18 | only Eemshaven-Borkum, with a guessed interval of 30 minutes; the real ship is much rarer, so the gain is overstated. The river ferries change nothing |
| Finland | 80 | 22 | 56 | 2 | nothing |

(The columns do not always add up: a few were closed at the hours tried or cross for longer than 90 minutes.)

**Helsingør-Helsingborg** was already known to be missing (note on Sweden in `countries.json`). New is the size: **1,054 of the 24,700 pairs of places tried get at least 5 minutes faster, half of these by more than 45 minutes, up to 132.** Today the map sends people from Helsingør to Helsingborg round by the bridge at Copenhagen. This one ferry matters more than all German ones together.

Hours on the operators' own pages (23 December 2026):

| Ferry | Hours | Every | Crossing | On foot |
|---|---|---|---|---|
| [Helsingør-Helsingborg](https://www.oresundslinjen.dk/) | **hours not readable** on the [timetable page](https://www.oresundslinjen.dk/fartplan); morning to night | 20 min | [20 min](https://www.oresundslinjen.com/timetable) | [yes, 59 kroner in 2027](https://www.oresundslinjen.dk/priser) |
| [Hvalpsund-Sundsøre](https://hvalpsund-sundsoere.vesthimmerland.dk/sejlplanen), winter table to 30 June | from Sundsøre Mon-Fri 5:45-20:15, Sat 7:45-21:15, Sun 8:15-21:15; from Hvalpsund 15 min later | 30 min | not stated (street map: 11 min) | not stated |
| [Hundested-Rørvig](https://hundested-roervig.dk/en) | **not readable**, the table is shown week by week | half-hourly in summer; winter not stated | 25 min | not stated |

## Limits

- The interval is a guess where the street map has none: 10 minutes on rivers, 30 on longer crossings.
- Links work at any hour in the trial; the three times tried (7:10, 11:25, 16:15) lie within the opening hours the map gives. 19 of the 48 have no readable opening hours.
- Passenger-only ferries (the other part of the 756 without a counterpart) were not tried; many run in summer only.
- One place per 9 km square: people living at the landing gain more often than the table shows.
- Straight lines for the walk to the landing.
- Other countries: long ferries without a stated interval were given 30 minutes, too often for most, so their gain is overstated. Longer journeys (over 60 km) and night ships were not looked at.
