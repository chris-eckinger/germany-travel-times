# Old travel-time maps, 1800 to 1950

What did the makers of the first travel-time maps know, and which of their tables can be set beside today? Everything "today" is from the page's own data for Thursday, 7 January 2027. Nothing on the page was changed.

**The rule for every "then and today" picture** (four of them: `three_countries.png`, `leipzig.png`, `nine_lines.png`, `epidemics/from_paris.png`):

1. **Like against like.** An old timetable is set beside today's trains from station to station, without walks and without the wait. Only Riedel's table (`leipzig.png`) counts the way to the station and the wait, so today counts them too.
2. **Cleared data only,** with the sources in the picture.
3. **Building works looked up** at the operators for every line that stands out, and named in the picture where today's time is affected. "Nothing found" is written down as such, not as "no works".
4. **No ranking of countries.**

## Decisions waiting

Four pictures are ready as stories beside the page: `three_countries.png` (section 2), `leipzig.png` (section 1), `nine_lines.png` (section 3) and `sea.png` (section 4, how long to the sea from everywhere). Whether and when to use them is the owner's choice.

## 1. Our measure is from 1911 (a find, checked in the original)

J. Riedel, a geographer in Leipzig, wrote in his [dissertation of 1911](https://archive.org/details/ldpd_6044064_000) (German, parts read in the scan; stated there: "available with no restrictions") what this page does today:

- **For every moment of the day** he took the arrival minus that moment and averaged it, and called it "mittlere Reisedauer" (pages 36 to 38). By hand: every quarter of an hour near Leipzig, every half hour or hour farther out.
- **He rejected the simple way**, ride plus half the gap between trains (page 35), because trains are not evenly spaced and slow ones are overtaken.
- **He kept the night in:** "Unser Verkehrsleben ruht ja auch in den Nachtstunden nicht, es pulsiert nur mit geringerer Stärke" (page 39). The page leaves the night out of "Overall". [Hassinger 1910](https://www.zobodat.at/pdf/Mitt-Oesterr-Geograph-Ges_53_0005-0088.pdf) in Vienna counted only 5 to 24 h (second reading by a helper). So the question is as old as the measure.
- **What surprised him** (page 71): near the centre the wait is on average longer than the ride, far away it is the other way round.
- **Maps of the fastest train** he called better suited to a timetable book than to geography (page 45).

**Then and today in the same measure** (`whole_day.c`, `leipzig.py`, picture `leipzig.png`). Pages 60 and 61 list averages for more than a hundred places from the timetables of summer 1909, starting at the market square. Same start, same average over 24 hours, 100 towns within today's Germany:

| | 1909 | today |
|---|---|---|
| Halle | 1 h 52 | 0 h 55 |
| Dresden | 3 h 30 | 2 h 08 |
| Erfurt | 3 h 55 | 1 h 39 |
| Berlin | 4 h 14 | 2 h 29 |
| Nürnberg | 7 h 39 | 3 h 28 |
| Frankfurt | 9 h 21 | 4 h 16 |
| München | 10 h 56 | 4 h 49 |

- In the middle of all towns the trip is 1.7 times as fast as in 1909. The order of the towns has hardly changed (rank agreement 0.90).
- Land within 3 hours on average: 2,240 km² in 1909 (his table, page 71), about 11,400 km² today, five times as much. Within 1 hour 158 and about 490 km², within 2 hours 571 and about 2,800 km².

**A false story avoided.** Reichenbach, Plauen, Hof, Zwickau, Werdau and Glauchau came out as hardly faster than in 1909, Reichenbach even slower. The line is closed between Gößnitz and Werdau until 20 February 2027 ([Deutsche Bahn, 16 December 2026](https://www.deutschebahn.com/de/presse/presse-regional/pr-leipzig-de/aktuell/presseinformationen/Sachsen-Franken-Magistrale-DB-nennt-neuen-Termin-fuer-Inbetriebnahme-in-Werdau-14118402)). They are not in the picture and nothing is claimed about them. Lesson: before a "then and today" story, look up building works for every town that stands out.

**Where the comparison breaks.** He starts by motor cab to the station (3 minutes for the ticket), we walk or take the tram. His time ends at the station; ours is the best tile within 2.5 km of the town's centre. He walks at 4 km/h. Areas today are tiles times the average size of a tile (0.22 km²).

**How he settled what we still argue about** (pages 39 to 60, text of the scan):

- **Nights:** counted. Without them one no longer tells main lines from branch lines, and one would not know what to do with trains just after midnight or just before six. The price, he says, is that all averages rise; he accepts it.
- **Walks:** 4 km/h on the flat, another speed in the hills, and rests on long marches (half an hour in the fourth hour, spread out so that no jump appears on the map). In larger towns 5 minutes to get off, then tram or cab at 5 minutes per kilometre, also at night. At the start the cab to each station, plus 3 minutes for the ticket.
- **Once a day:** the same measure. A ship that leaves once a day and takes 2 days counts as 2½ days, because one waits half a day on average (page 39). Trains that run only on some days are averaged over the week; for Sundays he showed that it changes little (10 minutes for Breslau) and left them out (page 43).
- **Steps:** parts of the day, because people think in days: 3, 6, 12, 24 hours. Closer than 3 hours only on special maps of a small area. Far away wider steps are allowed, if the widths can still be compared. A line that matters may be added on its own (pages 50 and 51).
- **Colours:** a must. The order of the rainbow, with one basic colour for each larger group of steps, such as four reds for the first ten days and two yellows for the next ten (page 51, a proposal by Eckert). Today's advice speaks against a rainbow; the grouping is the part worth keeping in mind.
- **Small islands around stations:** he joined them along the railway to keep the map calm, since a field between two stations matters little (page 52). We draw every tile.
- **Borders:** do not stop at them (page 53).

**What it means here.** A sentence for a page about the method or for a talk: "A geographer in Leipzig worked out such a map by hand in 1911." It also supports the choice to count waiting. Literal method, nothing to build.

## 2. Three countries, then and today (picture `three_countries.png`)

One look and one scale for France (Paris 1900), Great Britain (London 1888) and Germany (Berlin 1903), after the French map of 1888 (`epidemics.md`, section 6). Shortest trips from station to station, changes included, the wait before the start not counted.

| From | To | then | today |
|---|---|---|---|
| Paris | Nice | 17 h 28 | 5 h 46 |
| Paris | Strasbourg | 7 h 19 | 1 h 45 |
| London | Edinburgh | 8 h 30 | 4 h 06 |
| London | Plymouth | 6 h 13 | 3 h 07 |
| London | Brighton | 1 h 12 | 0 h 57 |
| Berlin | Hamburg | 3 h 27 | 1 h 49 |
| Berlin | Dresden | 2 h 44 | 1 h 30 |
| Berlin | Görlitz | 3 h 19 | 3 h 03 (works, see below) |

- **Germany:** W. Schjerning, [Studien über Isochronenkarten, 1903](https://archive.org/details/bub_gb_teABAAAAYAAJ), page 776, table 5 (public domain; every figure compared with the scan). It has eight years from 1819 to 1903. Stettin, Breslau and Königsberg are left out: no cleared timetables.
- **Great Britain:** E. Foxwell and T. C. Farrer, [Express Trains, English and Foreign, 1889](https://archive.org/details/expresstrainsen00foxwgoog) (not in copyright; the figures used were read in the scan). They are **averages of the expresses** of August 1888, so the fastest train was a little quicker than drawn. Edinburgh is the time from September 1888.
- **Coaches before the railway:** London 1750s to 1830s in W. T. Jackman, [The Development of Transportation in Modern England, 1916](https://archive.org/details/developmentoftra02jackuoft), appendix 5 (single trips; read by a helper, not checked again): Edinburgh 10 days in the summer of 1754, 45½ hours in 1836.

**Limits.** Berlin to Hannover takes 2 h 48. The line is being rebuilt from 2 October 2026 to 11 December 2027, closed in sections, and the long-distance trains go by Magdeburg, 60 to 80 minutes longer ([Deutsche Bahn, plan from 13 December 2026](https://lehrte-berlin.deutschebahn.com/verkehrskonzept/fernverkehr.html) and [start page of the project](https://lehrte-berlin.deutschebahn.com/), both without a date of their own, read on 24 December 2026). The press agency dpa wrote of a full closure for 14 months ([2 October 2026](https://www.volksstimme.de/panorama/bahnstrecke-hannover-berlin-seit-dem-morgen-gesperrt-4330412)); the railway's own page is newer and more exact, so the pictures say "building works", not "closed". For Görlitz building works were not looked up, so it should not be told as a story. The countries are not a race: each old table chose its own towns, at different distances.

**Görlitz is no story.** 3 h 03 today against 3 h 19 in 1903 looks as if nothing had happened. But the line Lübbenau to Cottbus is closed from 13 December 2026 to 11 December 2027 for a second track, and the trains go by Calau, about 15 minutes longer ([Chamber of Industry and Commerce Cottbus](https://www.ihk.de/cottbus/presse/pressemitteilungen/ersatzverkehr-und-umleiterzuege-zwischen-luebbenau-und-cottbus-7218368), no date; [Deutsche Bahn, 12 October 2026](https://www.deutschebahn.com/de/presse/presse-regional/pr-berlin-de/aktuell/presseinformationen/Deutsche-Bahn-schafft-mit-zweigleisigem-Ausbau-zwischen-Luebbenau-und-Cottbus-die-Voraussetzung-fuer-einen-Halbstundentakt-14049884)). Without the works it would be roughly 2 h 50 (my estimate): still a small gain, but not none.

**Corrected.** The first version took the page's own trips, with the walks at both ends and sometimes a change from tram to train: 10 to 20 minutes too many against the old tables, and Hamburg was taken from Spandau. `stations.c` leaves the walks out. Moments every 5 minutes, so up to 5 minutes too long. "How France shrank" (`epidemics/from_paris.png`) follows the same rule since 24 December.

## 3. Nine countries, one line each

![One line per country, 1888 and today](old-time-maps/nine_lines.png)

Part II of the same British book gives timetables of the best expresses abroad. One main line for each country with cleared data, every figure read in the scan:

| Line | 1888 | Today | Times as fast | Page |
|---|---|---|---|---|
| Paris to Bordeaux | 8:32 | 2:07 | 4.0 | 110 |
| Odense to København | 4:20 | 1:08 | 3.8 | 144 |
| Stockholm to Malmö | 13:20 | 4:25 | 3.0 | 158 |
| Berlin to Hamburg | 4:29 | 1:51 | 2.4 | 122 |
| London to Edinburgh | 8:30 | 4:03 | 2.1 | 6 |
| Praha to Brno | 4:15 | 2:10 | 2.0 | 147 |
| Oostende to Brussel | 1:55 | 1:05 | 1.8 | 100 |
| Dublin to Cork | 4:05 | 2:28 | 1.7 | 143 |
| Rotterdam to Amsterdam | 1:10 | 0:43 | 1.6 | 99 |

- **What it shows:** a new fast line (France) or a bridge in place of a ship (Denmark) makes trips four times as fast; improving an old line makes them about twice as fast.
- **Fair comparison:** both sides are one direct train, departure to arrival, without walks and without the wait. My first try used the page's shortest trip and gave 1:08 for Rotterdam to Amsterdam, "no faster than in 1888". That was wrong: 25 minutes of it were walks and a change from tram to train. **Lesson: against an old timetable, set a timetable, not a door-to-door time.**
- **Limits:** one line does not stand for a country, so no ranking of countries should be told. The French train of 1888 was a luxury train twice a week. Prices then and now are not compared. **Building works, looked up on 24 December 2026:** Denmark: [DSB](https://www.dsb.dk/trafikinformation/akutte-aendringer/laengere-rejsetid-mellem-landsdelene-og-faerre-tog-mellem-helsingor-kobenhavn-h-og-koge/?trainType=tog) announces about 15 minutes more between København, Fredericia and Aarhus until 31 January 2027; Odense lies on this line, our timetable does not seem to have it yet, so the picture says it. London to Edinburgh: only weekends found. Stockholm to Malmö: nothing in the [railway administration's selection of works](https://www.trafikverket.se/resa-och-trafik/jarnvag/aktuella-arbeten-pa-jarnvagen). Berlin to Hamburg: nothing for January found (single search). Ireland, Belgium, Netherlands, Czechia: nothing found for this day, which is no proof. France: not searched. The pages of LNER and SNCB refuse automated reading and were left alone. Sweden's data is partly of 14 January.
- **Not drawn, no cleared data:** Austria, Hungary, Italy, Switzerland, Portugal; Spain's line to Madrid and Norway's slow one (page 179) were not tried.

## 4. What they drew that nobody draws any more

![How long to the sea?](old-time-maps/sea.png)

**Find: the way to a coast, not to a town.** In 1885 the geographer F. G. Hahn proposed to start travel-time lines from the whole coast of a country instead of one city (told by Riedel, pages 10 and 74 to 76). Two small maps followed: Maenß 1890 for Germany from its northern ports, Friedrich for Asia Minor. Riedel in 1911: "eine äußerst dankbare Arbeit, die noch immer auf die allgemeine Anwendung harrt". A question everybody understands: *how long do I need to the sea?*

**Trial** (`clocks.mjs`, `sea.py`, `to_the_sea.c`, `sea_picture.py`): all 22 countries and regions of the live site in one calculation of 40 seconds, trains across the borders included. Every stop within half an hour's walk of the sea is a goal at once; each tile gets the average of a weekday from 6 to 20 h by its own clock, waiting included, as on the page.

**What counts as the sea:** every shore of the open sea, also a harbour, a fjord or a mud flat; river mouths and lagoons do not count beyond a line between two named places (23 lines in `sea.py`, e.g. Cuxhaven to Friedrichskoog, Royan to Le Verdon).

| From | to the coast, straight line | by bus and train | where it mostly ends |
|---|---|---|---|
| Paris | 149 km | 2 h 58 | bay of the Somme, Dieppe |
| **Lyon** | **252 km** | **2 h 37** | Marseille |
| Bordeaux | 41 km | 1 h 13 | bay of Arcachon |
| Madrid | 304 km | 3 h 26 | Alicante, Valencia |
| Berlin | 143 km | 2 h 56 | Wismar, Warnemünde |
| Köln | 215 km | 4 h 05 | Dutch coast, Belgian coast |
| Strasbourg | 417 km | 5 h 32 | Channel and Belgian coast |
| Birmingham | 129 km | 2 h 39 | North Wales, Cardiff, Lancashire |
| Östersund | 154 km | 3 h 35 | Sundsvall side |
| Vilnius | 260 km | 5 h 01 | Klaipėda |
| București | 201 km | 3 h 17 | the Black Sea coast |

- **Lyon is nearer to the sea than Paris,** although it lies 100 km farther away: the fast line to the Mediterranean. **The same elsewhere:** Madrid, 304 km inland, is nearer to the sea than Köln with 215 km.
- **München goes three ways:** in turn to Rostock, to Kiel and to Koper in Slovenia, depending on the hour.
- **Would a visitor notice it, and miss it?** As a picture beside the page: yes, everybody looks for their own place. As a function nobody would miss it. The same calculation answers "to the nearest airport, national park, ski lift"; choosing among places of one's own is already on another branch ("Quickest place", `astro-physics.md`).

**Checked**

- **Corrected after the first version (eight countries):** the coast ran up the rivers. Bordeaux stood 19 km from "the sea", which was the Gironde; Hamburg 23 km, which was the Elbe; Berlin's was the Oder lagoon; Birmingham ended in Newport and Flint. Hamburg now goes to Kiel (1 h 28; Kiel's station lies on the fjord), Bordeaux to Arcachon. Ireland and Great Britain were counted by the German clock.
- **City transport of Paris and Lyon is in the calculation** and has a licence of its own, the Mobility Data Licence. It is named in the picture. No joined data are stored here, only the picture and its figures. The first version, `from_paris.png`, `three_countries.png` and `nine_lines.png` had used the same data without naming it; now all name it.
- **Building works, looked up on 24 December 2026, one search each, mostly search results and not the pages themselves:** nothing found for 7 January on the ways from Paris, Lyon, Madrid, Berlin, Hamburg, Vilnius, Tampere, București, Birmingham, Praha, Luxembourg, Östersund. That is no proof. Known: between Ljubljana and Logatec buses replace trains until 14 March 2027, on the way to Koper. The Tauern line, München's way to Koper, closes [from 8 February to 9 July 2027](https://presse-oebb.at/news-oebb-zweite-bauetappe-im-tauerntunnel-von-februar-bis-juli-2027?id=241079&menueid=0&l=deutsch), after our day. Not looked up: the other towns.

**Limits**

- **Coasts of countries without timetables here are missing** (Italy, Poland, Croatia and others). So Slovakia has colours but no named town: Košice came out at 18 h 24, Bratislava at 12 h 59, which nobody should be told. South Tyrol and Trentino are left grey for the same reason (Bozen 13 h 20, by way of Germany). München (7 h 56) and Praha (8 h 42) are upper limits as well.
- **Spain has only part of its buses, Romania only trains.** Orange there, and in France, Scotland and the north, often means: no bus in the data, or hardly any.
- Winter timetable; summer trains to the beach are missing. No ranking of countries.

**The other forgotten kinds** (Riedel's last chapter, pages 63 to 78, read in the text of the scan; Galton 1881 and Banse 1912 read in the original):

| Kind of map | Who | Here |
|---|---|---|
| time from a whole coast | Hahn 1885 | this section |
| faster or slower than usual for its distance ("Isochronanomalen") | Schjerning 1903 | found again as "Late for its distance", `medical-imaging.md` |
| two cities, whose land is whose, shade = lead | Riedel, for Leipzig and Halle | "Quickest place" (`astro-physics.md`) has the border; the shade for the lead is new |
| the parting line between two routes: round Cape Horn or round Africa; it lies elsewhere on the way home | Schott 1895, Paulus 1907 | near to "Which way out?" (`medical-imaging.md`); outward and homeward side by side: not drawn |
| a basin: land reached equally late from all sides ("Isochronenkessel"), such as inner Iran from Cairo | [Banse 1912](https://www.zobodat.at/pdf/Mitt-Oesterr-Geograph-Ges_55_0127-0145.pdf) | the last places reached, `epidemics.md` |
| how many times better than on foot, one number for a district (Leipzig 1.7) | Schjerning, Riedel page 72 | not drawn; the reader has no use for it at once |
| before and after a new canal | Riedel's "ideal task", Suez or Panama | what a new line changes; needs two timetables |
| time for news: cable first, then the messenger on foot | Lorenz 1908 | nothing |
| lines of equal price, for grain, coal, freight | Engelbrecht 1903, 1908 | needs fares, which we do not have |
| travel times over the open sea, like a weather chart | [Galton 1881](https://zenodo.org/records/2096271) | nothing |

Galton took the idea from the weather chart in the newspaper and already named the use: "for the convenience of tourists".

## 5. Other ideas of the old makers

Read by a helper in the texts, not checked again unless marked above.

| Maker | Idea | Here |
|---|---|---|
| Schjerning 1903 | one map for four years: land within 5 hours in 1819 white, land added later in darker reds | good form for a map with time in it; needs old values everywhere, which we lack |
| Schjerning 1903 | a train opens land only in points, each station starts a new walk | what the page does |
| Riedel 1911, pages 76 and 77 | two cities on one map: blue where Leipzig is sooner, red where Halle is, the shade shows the lead | the comparison of two places; look at the existing trials before proposing it |
| Galton 1881 | waiting left out on purpose, "friends have prepared everything" | the opposite choice |
| Paullin 1932 | land beyond six weeks stays without lines: "No effort has been made to estimate the time" | fits "say it when we do not know" |
| Hassinger 1910 | the same steps and scale for all cities, so that they can be compared | what the page does |
| several starting places on one map | rare: goods traffic 1888, all seaports 1890 (both second-hand) | our main use was hardly ever drawn |

## Map of the reading

- **Read in the original, parts:** Riedel 1911 (pages 35 to 45, 50 to 80), Galton 1881 (whole), Banse 1912 (parts), Schjerning 1903 (page 776), Foxwell and Farrer 1889 (tables of Great Britain; pages 99 to 161 for the countries of section 3).
- **Read by a helper:** Hassinger 1910, Paullin 1932 (scan CC BY-NC-SA, not to be shown), Bartholomew 1906 (the same), Jackman 1916.
- **Open:** Penck 1887, Krauske 1901, Lorenz 1908 (Königsberg 1819, 1868, 1907), a Czech map of Bohemia 1904 (originals not found); Riedel's and Schjerning's own coloured maps (missing in the scans).
- **Found nothing (single searches):** maps from Sweden, Finland, Russia, Italy; a national table for Norway, Denmark, Finland, the Netherlands or Belgium (single lines: section 3).
- **Refused automated access, left alone:** HathiTrust, Gallica, doria.fi.

## Running it

1. `three_countries.png`: inputs with Germany and Great Britain (`export_inputs.mjs`, see `fair-division.md`, "Running it"), `stations.c` (compiled like `whole_day.c`), then the three steps in the first lines of `then_and_today.py`.
2. `leipzig.png`: put `inputs.h` beside `whole_day.c`, `cc -O3 -march=native whole_day.c -lm -o whole_day`, then the steps in the first lines of `leipzig.py` (6 seconds).
3. `nine_lines.png`: inputs with the nine countries (two exports are enough), then the two steps in the first lines of `nine_lines.py` (one minute).
4. `sea.png`: `export_inputs.mjs` with `all`; `node clocks.mjs`; the coast (osmdata.openstreetmap.de), land and lakes (Natural Earth, 1:10 million); `sea.py`; `to_the_sea.c` (compiled like `whole_day.c`; with tile numbers behind the clocks it prints which coast each of them reaches); `sea_picture.py`. Five minutes in all.
