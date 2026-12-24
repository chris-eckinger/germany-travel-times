# Which city is "Hauptbahnhof Nord"?

24 December 2026. Replaces the version of 23 December, whose rule was wrong in about a quarter of the names it changed (see the end).

![Laptop: places in Munich and Stuttgart, before and after](city-names/laptop.jpg)

**In short:** many stops do not say which city they are in, so a visitor from Munich reads "Hauptbahnhof Nord" in their own list. Now the city goes in front: "München, Hauptbahnhof Nord". Of the 940,788 stops of the page, 41,503 get their city; 39 of these (0.09%) lie just outside it, none in another country.

**Would a visitor notice it, and miss it?** In the cities concerned, yes: three of three fresh readers (language-model helpers, not people) wondered about "Hauptbahnhof Nord" without being asked.

## One rule for the map and the search

`placeNameOf` in `web/search.js` names a stop for the card, for the list of places and for the search:

1. **The city goes in front if the name lacks it,** in the language of the stops: München, København, Rīga.
2. **"near …" (from "namesakes") stays only where two entries still have the same name after that.** So no entry gets both.

| asked | before | now |
|---|---|---|
| Marienplatz | Marienplatz near München Hauptbahnhof (U, Tram) | München, Marienplatz |
| Rathaus | Rathaus near Stuttgart Hauptbahnhof (tief); near Hof Hbf | Stuttgart, Rathaus; Rathaus near Hof Hbf |
| Lens, Walheim, Kehl | each with "near" | the same |

Names in saved lists and links stay: only a place still called by its coordinates is named anew, as before.

## How far a city reaches

A wrong city is worse than none, so each city has its own reach (`web/cities.json`, 9 KB compressed): London 12 km, München 6, Paris 3.4, Stockholm 2.3, Strasbourg 1.5.

- It comes from the city's area and residents in Wikidata (CC0), at most half the way to the next town of the page's list.
- Where most stops name their city anyway (Prague, Amsterdam), it is 0: a stop without the name is mostly outside.
- Where two cities overlap, or the name begins with another city, nothing is added.
- It was tested against the municipal boundaries of Eurostat, for all stops. A city with more than 1% wrong names got a smaller reach. Four failed even so and are left out: Newcastle upon Tyne, Valence, Vantaa, Waterford.

Eurostat's boundaries may be used for non-commercial purposes only and with a notice (© EuroGeographics for the administrative boundaries). They served as the test; no boundary is in the repository or the page. But the test did decide which cities got a smaller reach.

## Ten cities abroad

Stops within 4 km of the centre whose name lacks the city:

| | before | now |
|---|---|---|
| London | 94% | 0% |
| Rīga | 94% | 0% |
| Bruxelles | 89% | 0% |
| Dublin | 99% | 15% |
| Paris | 96% | 26% |
| København | 97% | 30% |
| Stockholm | 84% | 49% |
| *for comparison:* München | 97% | 0% |
| Stuttgart | 97% | 0% |
| Regensburg | 95% | 75% |

Prague and Amsterdam name their city already. **Bucharest could not be tested:** the page's data hold only 29 stops in Romania. No city there gets a name in front until the programs run again with its stops.

## What speaks against it

- **Many stops stay without their city,** above all further out: about three quarters of the nameless stops within the municipalities of the cities. That is the price of few wrong names.
- The 0.09% is measured with the same boundaries that set the reaches. New stops will do somewhat worse.
- In Great Britain and the north a municipality can be larger than the city; a village inside it counts as right here.
- `cities.json` has to be made again when countries with many new stops come in: `areas.py`, then `reach.py`. The city names in local language are kept by hand (`own.json`).
- The search does not find "München Marienplatz" by the added city: it still searches the timetable's own names.

## Built and checked

[cities.patch](city-names/cities.patch), for `4ab0d4b` of `claude/equal-countries-ui`, for everybody, no trial. It also adds `cities.json` to `prototype/pack_trial.py`. The patch of the trial "earlier" still fits on top, except its line in `checks/README.md`.

- `checks/site/cities_check.js`: 42 of 42, phone and laptop, nine of the ten cities, stops just beyond Munich, Stockholm, Strasbourg and Potsdam, the search, a kept place with its old name. A link with old names goes the same way in the code but was not tried by itself.
- `checks/search_order.mjs`: passes with the same output.
- The page's other checks have not been run with it. One name takes 0.003 ms.

## What was wrong before

The first version named the nearest city within 8 km. I had tried it only within 4 km of the centres. Against the boundaries it was wrong for 1% of the stops next to the centre and for 63% of those 7 km out: "Reims" for Bezannes, "Stockholm" for Solna, "Strasbourg" for stops in Germany.
