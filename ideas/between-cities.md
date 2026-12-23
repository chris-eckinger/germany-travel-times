# Between two cities

From genetics: "admixture" describes each person as a mixture of a few origins instead of putting them in one box ([guide of 2022](https://doi.org/10.1007/978-1-0716-2573-6_21), abstract read, found through PubMed). Here: each place as a mixture of the big cities that are quick to reach from it.

![Which big city is quickest to reach](../trials/between-cities/cities.png)

Clean colours: one city is clearly quickest (Berlin, Munich, Prague). Muddy colours: two or more are about as quick (Ruhr, Netherlands). Couples with two places of work would look exactly there.

## Numbers

318 cities of 100,000 people or more, 17,578 places (one per 10 km square and country), weekday, mean of 7:10, 11:25 and 16:15, from the city to the place. Counted: places more than 6 km from their quickest city's centre and at most two hours away from it.

| Country | Places counted | The nearest city is not the quickest | ... and costs 15 min more | A second city within 15 min | One city clearly (30 min ahead) |
|---|---|---|---|---|---|
| Netherlands | 337 | 22% | 10% | **44%** | 27% |
| Belgium | 225 | 23% | 14% | 34% | 38% |
| Great Britain | 954 | **25%** | **15%** | 29% | 45% |
| Finland | 141 | 16% | 4% | 28% | 56% |
| Germany | 2,249 | 20% | 12% | 25% | 53% |
| Spain | 278 | 18% | 10% | 20% | 67% |
| Sweden | 507 | 8% | 5% | 9% | 75% |
| France | 1,116 | 12% | 9% | 8% | 80% |
| Denmark | 238 | 11% | 6% | 7% | 74% |
| Czechia, Lithuania | 278, 112 | 3% | 2-3% | 1-3% | 90-93% |
| Norway, Ireland, Latvia, Estonia | 58 to 172 | 0% | 0% | 0% | 99-100% |
| Slovakia | 58 | 12% | 12% | 0% | 100% |
| **All** | 6,961 | **16%** | **10%** | **19%** | 63% |

Luxembourg, Slovenia and South Tyrol-Trentino had 50 places or fewer. Cyprus and Iceland are not in the merged tables. "Country" is the country of the timetable file; some of its stops lie abroad.

**"Take the nearest city" is a poor rule.** Examples from the list of largest differences:

- North of Durham (England): Sunderland is 19 km away and takes 63 minutes, Newcastle 22 km and 24 minutes.
- Near Huntingdon (England): Cambridge 25 km, 99 minutes; Peterborough 27 km, 38 minutes.
- Upper Rhine near Müllheim: Mulhouse 23 km, 123 minutes; Freiburg 27 km, 61 minutes. The border again (`ideas/hidden-borders.md`).
- North of Copenhagen the table says that Helsingborg is far. That is partly our own gap: the ferry from Helsingør is missing (`ideas/missing-ferries.md`).

## What it could be for

Suggestions for the owner, nothing is built:

- One map as an **example at the start**: it explains without words that distance and travel time are different things.
- With several addresses, the page could mix the colours of the addresses by who has it shorter: a fair place shows as an even mixture. **Not tried**, and mixtures of more than two colours are hard to read.

## Limits

A city is the point given by GeoNames, with all stops within 1 km; a main station farther out gets a walk or is missed. Only 100,000 people and more, whatever their size: Moers counts as much as London. Work on Chinese cities weighs time against city size instead ([2017, on China's city hinterlands](https://doi.org/10.18306/dlkxjz.2017.06.002), in Chinese, English abstract read); there a large city wins over a nearer small one. Six colours for 318 cities, so colours repeat. Longest journeys over three hours are cut.
