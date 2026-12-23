# Residents per tile: what is wrong, and a proposal

23 December 2026. A proposal: no country's files are changed yet. `SPEC.md` ranks above this note.

**In short:** the residents abroad come from an estimate, Kontur Population, and it puts people into harbours, airports and industrial areas. In the 20 countries abroad about 9.2 million people stand in neighbourhoods that have a third as many or fewer. Spain is the worst. Germany is not affected: its figures are a census count. The repair takes the official census per square kilometre. Every country keeps its total.

![Now and after the repair: Amsterdam, Copenhagen, Barcelona](now-and-repaired.png)

## Cause

- **It is in the source, not made by us.** For Spain, the Netherlands and Slovakia every large tile holds exactly Kontur's figure. The Netherlands and Spain use its version of November 2023.
- The latest version (December 2026) and the one of 2022 have the same fault, so an update does not help.
- **Likely reason:** Kontur says that it shifts people from cells that are too dense to neighbouring ones, and that it takes buildings as a sign of residents. Both put people into the port next to the town. Not proven cell by cell.
- **Ours, and smaller:** a large tile's residents are spread evenly over its seven small ones, as nothing finer is known.

## Size

Compared with the census, scaled to the same total. "Neighbourhood": a tile and its six neighbours, about 5 km². "Far too many": people in neighbourhoods with at least three times too many and at least 1,500 too many. "Far too few" is the same the other way round.

| Country | Residents | In the wrong neighbourhood | Far too many | Far too few |
|---|---|---|---|---|
| Spain | 45,283,316 | 30% | 5,647,395 | 3,895,006 |
| Netherlands | 17,406,920 | 20% | 932,659 | 148,335 |
| Denmark | 5,910,940 | 17% | 538,476 | 0 |
| France | 64,756,958 | 12% | 538,091 | 1,337 |
| Slovakia | 5,795,300 | 18% | 304,297 | 35,407 |
| Czechia | 10,495,372 | 18% | 282,276 | 51,618 |
| Belgium | 11,900,368 | 15% | 258,198 | 22,976 |
| Lithuania | 2,719,223 | 35% | 236,284 | 540,869 |
| Estonia | 1,314,590 | 36% | 221,257 | 354,738 |
| Sweden | 10,587,215 | 18% | 85,898 | 66,635 |
| Latvia | 1,824,408 | 28% | 77,260 | 120,706 |
| Finland | 5,458,335 | 21% | 50,740 | 104,635 |
| Norway | 5,471,098 | 17% | 35,719 | 36,585 |
| Cyprus | 1,271,405 | 13% | 26,238 | 1,662 |
| Slovenia | 2,119,634 | 10% | 6,698 | 0 |
| Luxembourg | 653,338 | 11% | 3,301 | 0 |
| Ireland | 7,045,495 | 7% | 0 | 1,995 |
| South Tyrol Trentino | 1,086,304 | 6% | 0 | 0 |
| Great Britain | 65,766,471 | 4% | 0 | 24,592 |
| **All, with Iceland** | 267,241,939 | | **9,244,787** | 5,407,096 |

The three rectangles in which the fault was noticed (`ideas/medical-imaging.md`; real villages and edges of districts lie inside):

| | Now | Repaired |
|---|---|---|
| Port of Amsterdam | 121,118 | 1,349 |
| Port west of Rotterdam | 78,852 | 13,483 |
| Docks of Antwerp | 78,671 | 5,935 |

- **Great Britain, Ireland and South Tyrol** are good already.
- **Iceland** is in neither census grid: not checked, stays as it is. The same for the north of Cyprus.
- Travel times are not affected. Wrong are the residents in a tile's card, "Residents within ...", and every ranking by residents.

## Repair

`repair_residents.py`: the census says how many live in each square kilometre. Inside the square Kontur decides which tile they belong to. Then every country is scaled to today's total, in whole numbers. It takes about a minute and a half for all countries.

**Tested on Germany**, where the truth is known from the census in squares of 100 m (`test_on_germany.py`):

| | In the wrong tile | In the wrong neighbourhood | Too many, where there are three times too many |
|---|---|---|---|
| Kontur | 22.6% | 15.0% | 1,367,726 |
| Census, spread by area | 21.6% | 6.3% | 4,559 |
| **Census, spread by Kontur** | **11.2%** | **3.6%** | **82** |

**What it does not do**
- Within one square kilometre people can still stand on the wrong side of a dock. Buildings from OpenStreetMap could help there; not tried.
- Which tiles are split into small ones stays, as that would mean building the walks again. 32,494 large tiles would now have 20 residents or more (919,000 people) and stay large; 271,417 split ones would have fewer than 20.
- The census counts 2021 (Scotland 2022). Some offices blur small numbers on purpose.
- Totals stay Kontur's, as asked. Slovakia's is 6% above the census, Latvia's and Lithuania's 3% below.

## Sources and licences

| Source | Licence | What the page has to say |
|---|---|---|
| [Eurostat, Census grid 2021, version 3](https://ec.europa.eu/eurostat/web/gisco/geodata/population-distribution/population-grids) | [Reuse allowed, also commercial](https://ec.europa.eu/eurostat/help/copyright-notice); its read-me repeats it. The stricter rules on that page are for the older GEOSTAT grids of 2006 to 2018 | Source: Eurostat; that we changed the figures; that Eurostat is not responsible |
| [UK gridded population 2021, 1 km](https://doi.org/10.5285/7beefde9-c520-4ddf-897a-0167e8918595) (Carnell, Tomlinson, Reis 2025) | Open Government Licence 3.0 | "Contains data supplied by UK Centre for Ecology & Hydrology.", and the citation |
| [Kontur Population](https://data.humdata.org/dataset/kontur-population-dataset), as before | CC BY 4.0 | as before |

## If the answer is yes

1. Run it on the page as it then is: `python3 -I residents/repair_residents.py docs <Eurostat parquet> <UK tif> <output>`.
2. Write the new `population` into the coarse and split files. The walks, stops and timetables in them stay byte for byte the same. The links hold no residents.
3. Add the sources to the credits, and "about" to the figure in a tile's card, as it stays an estimate below a square kilometre.
4. New countries: the same program, once they are on the page.
