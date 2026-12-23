# Ideas from the checking of weather stations

Weather services receive readings from thousands of stations, some of them wrong. Before use, each reading is compared with what is physically possible, with the same station a little earlier, and with its neighbours. Our bus stops and timetables can be checked the same way. Tried on the timetable files of 23 December 2026.

## 1. There and back: a stop in the wrong place (works, adds to the existing check)

**Principle.** A thermometer that jumps up by ten degrees and back down within minutes is broken, even if ten degrees more would be possible. So one looks at the way there and back together, not at one step.

**Here.** A bus goes A, B, C. If A-B-C needs more than 100 km/h, A-C directly less than 60, and the way by B is more than 2 km longer, then B probably stands in the wrong place. `weather-stations/there_and_back.py`, seconds to half a minute per country.

**Test.** Up to 1,000 stops per country were moved on purpose. Found by this test / by a simple limit of 150 km/h between two stops from 3 km on (the main rule of `checks/wrong_stations_live.py`, rebuilt here, not that program itself) / by one of the two:

| Country | moved by 3 km | moved by 6 km |
|---|---|---|
| Finland | 62 / 30 / 74% | 87 / 95 / 96% |
| Portugal | 58 / 28 / 69% | 88 / 98 / 100% |
| Denmark | 35 / 8 / 40% | 73 / 82 / 88% |
| Netherlands | 34 / 19 / 41% | 78 / 91 / 95% |
| Czechia | 12 / 3 / 14% | 74 / 71 / 87% |
| Latvia | 5 / 2 / 7% | 32 / 32 / 44% |

At 3 km it finds more than the simple limit in nearly every country, at 6 km mostly fewer. It belongs beside the limit, not in its place. Stops moved by 1.5 km are hardly found by either.

**Real suspects.** 64 stops: Germany 33, France 17, Great Britain and Estonia 3 each, Lithuania and the Netherlands 2, Finland, Spain, Ireland and Czechia 1, none in the other countries tried. France's own note already knows two of them. 20 of Germany's 33 belong to one company, Verkehrsgesellschaft Mecklenburg-Vorpommern, which points to a cause in its file rather than 20 single mistakes. None was looked up at the source. A time that is rounded or set wrongly looks the same, so this is a list to look through.

**Where the comparison breaks down.** A weather station has neighbours all round. A stop has only the one before and the one after, and the first and last stop of a line cannot be checked at all.

**Confirmed at the source so far:** France: two of three stops stand right, but the order of calls in the one line looks wrong; the third is uncertain; nothing changed. Ireland and Great Britain, all three reports right and repaired: a stop near Bailieborough 11 km east of its line, two stops in Corby on one and the same spot 2 km away, and lines 22 and X22 in Willaston naming the wrong one of two stops called Hadlow Road. Czechia, line 207 in Česká Lípa: the stop had the place of another one with nearly the same name, repaired. Spain, Segart: the place is right, the time is wrong; the bus turns off to the village only on request, and the file gives it one minute. So a stop served on request ("a demanda") on a detour looks like a wrong place. The same in Estonia, line 95B ("Nõudepeatus"): right place, time of the stop before. Lithuania, line R39: a wrong place, already repaired; line B62 looks wrong too, not decided. Finland, line 91B: not decided.

## 2. Two days added up (works; it found an error nobody knew)

**Principle.** Stations with two observers sometimes report the sum of both. It is seen by comparing with the days on which only one of them reported.

**Here.** A holiday or Saturday timetable that is marked valid on a normal day lies on top of the normal one, and buses seem to come more often than they do. `medical-imaging/summed_days.py` looks for lines whose timetable on one kind of day is that of two other kinds of day together.

**Result.** 23 countries with company names. Great Britain, where the fault was known: 141 lines. In the other 22: none in 19, one line in Finland, two in Germany, seven in Spain. The three single lines are 10 to 12 trips each and may be chance.

**Spain, Friday.** Three Basque companies carry the weekend on top of the weekday timetable: Ekialdebus 1,178 trips Monday to Thursday and 1,535 on Friday, Bilman 300 and 425, Tolosa Buruntzaldea 700 and 843. Of the extra trips between 6 and 22 h, 93 to 100% are in the weekend timetable to the minute. Looked up for one line: the [timetable of BI02](https://ekialdebus.eus/es/linea-bi02-hondarribia-donostia/) is one and the same from Monday to Friday, with 24 and 21 trips. Our Friday has 32 and 29, and the additional ones are the weekend's times. The published page has the same file. The other two companies were not looked up.

**Limits.** It misses a holiday timetable that is on none of the other three days, and one that is on all four. For the first, the program also names companies whose week and Friday differ by more than a fifth. In Great Britain it named lines with 4,368 trips too many; the company totals point to about 13,000. So it says that something is wrong, not how much. Cyprus and part of France have no company names, and South Tyrol was left out; they were not checked.

**Where the comparison breaks down.** A Friday with extra late trips is normal. That is why both timetables have to be in the day whole.

## Idea 3: a company whose Friday does not fit its neighbours

**Principle.** A station that shows a jump while its neighbours stay calm is doubted. A station already found wrong no longer counts as a neighbour in the next round, otherwise several faulty ones side by side hide each other.

**Here.** `weather-stations/odd_days.py` divides each company's trips on Friday by those on a weekday and compares with its 15 nearest companies. Tried on 23 December 2026:

| Country | Companies compared | Listed | What they are |
|---|---|---|---|
| Great Britain, before its repair | 268 | 19 | all with far more trips from Monday to Thursday than on Friday: 12 companies of First, West Midlands, Blackburn, Burnley and others. The cause already reported is a Christmas timetable on top; it was not looked up again for each one |
| Spain | 71 | 3 | two of the lines with a doubled Friday (idea 2), one not looked at |
| France | 324 | 2 | Le Mans (evening on-demand lists), the Grenoble cable car (longer on Fridays) |
| Germany, Sweden, Finland | 464 | 3 | long-distance coaches, which do run more on Fridays |
| Eleven more countries | 323 | 0 | |

- **The second round matters:** without it First York and Harrogate stayed hidden among their faulty neighbours.
- **The neighbours matter less than hoped:** in every country ordinary companies run 100% to 103% on Fridays. A plain limit of 25% would find almost the same. The comparison would be worth more for Saturdays and Sundays, where regions differ; not tried.
- **Where it breaks down:** small changes stay hidden (Keighley with 80% just missed the limit), a fault on all days alike is invisible, and countries with fewer than 8 larger companies cannot be compared.

**Verdict:** literal method, useful as a quick check of each rebuild beside `medical-imaging/summed_days.py`, which works line by line.

## Idea 4: store only what differs from a forecast (for a smaller download)

**Principle.** A weather service does not start from nothing: it has a forecast, and a reading only corrects it. The errors at stations nearby correct the forecast further. And nobody writes down a temperature to a thousandth of a degree.

**Here.** The walks from tiles to stations are among the largest parts of the tile files. The storage session had already stored them as the difference to an estimate from the straight line (`STORAGE-RESEARCH.md` on its branch: 633 to 491 KB for one German file). New here: correcting that estimate with neighbouring tiles, and rounding. `weather-stations/walk_forecast.py`, two German files of 60,000 tiles each, sizes in KB:

| Walks stored in steps of | Straight line | And tiles nearby | And the station before |
|---|---|---|---|
| 1 second (as now: 633 and 609 without any forecast) | 504 / 490 | 491 / 476 | 488 / 473 |
| 5 seconds | 385 / 376 | 373 / 363 | 370 / 360 |
| 10 seconds | 336 / 329 | 324 / 316 | 321 / 313 |
| 20 seconds | 293 / 287 | 282 / 275 | 280 / 272 |

- **Neighbours: hardly worth it,** 2 to 5%, although 87 to 89% of the walks have the same station at a tile read before. Detours change from one tile to the next.
- **Rounding: a third less.** Steps of 10 seconds move a walk by 5 seconds at most. Walking 4.7 instead of 4.8 km/h changes a walk of ten minutes by 13 seconds and leaves 99.2% of the colours the same (`medical-imaging.md`, idea 4). The effect of the rounding itself on the colours was not measured.
- **What a visitor would gain:** about 0.3 MB for each file of 1.6 MB against today's walks, 0.17 MB of it from the rounding. The page that is being built loads 3.8 MB of tiles for a first view of part of Germany; if its walks have the same share, that is about 0.7 MB or half a second at 10 Mbit/s. An estimate, not a measurement.

**Verdict:** forecast from the straight line plus steps of 10 seconds is worth having the next time the tile format is touched, not a reason to touch it. The correction by neighbours failed.

## What the blind test teaches

Errors were hidden in climate series, and 25 attempts tried to find and correct them without knowing where they were.

- **Finding errors well and making the data better are two things.** The two scores agreed only modestly. For us: also measure how much a fault changes the map, not only whether a check finds it.
- **Some corrections made the data worse,** mostly through slips in programs that repeat their own steps, and in the one attempt that used no neighbours. For us: after every repair compare again, with the state before and with the companies around, as `medical-imaging/legs_by_day.py` and its relatives do.
- **Start from the raw data each time,** not from data corrected earlier.

## Open

- **A break in the series.** When a station is moved, its readings jump and its neighbours' do not; pairs of stations are compared to find out which one moved ([Menne and Williams 2009](https://doi.org/10.1175/2008jcli2263.1), abstract). For us: each new build against the last one, company by company, beside the neighbouring companies.
- **Coordinates against several sources.** A world collection of rain stations found wrong or incomplete places or heights for 12% of its stations with the help of height maps and neighbours ([Castellanos-Acuña and Hamann 2020](https://doi.org/10.1002/gdj3.88), abstract).

## Map of the reading

| Branch | Read | What it gave |
|---|---|---|
| Checks against neighbours | [TITAN, Norway 2020](https://doi.org/10.5194/asr-17-153-2020) (search summary only) | a row of tests, several of them by neighbours: idea 1 |
| German practice | [description of the daily station data](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/BESCHREIBUNG_obsgermany-climate-daily-kl_de.pdf) (search summary only) | automatic tests, then people look; each value carries the level of checking it has passed |
| Chinese practice | [three levels of checks, Jilin 2021](https://xuebao.jlu.edu.cn/xxb/CN/Y2021/V39/I4/470) (search summary only) | possible, then steady in time, then in line with the neighbours |
| Breaks in long series | [blind test of 25 contributions 2012](https://doi.org/10.5194/cp-8-89-2012) (results on detection and conclusions read in full text) | see "What the blind test teaches" |
| The neighbour test in detail | [description of the program titanlib](https://github.com/metno/titanlib/wiki/Spatial-consistency-test) (summary of the page) | what the neighbours lead one to expect against what is reported; what is thrown out no longer counts as a neighbour in the next round; too few neighbours, no verdict |
| Japanese practice | [guide to the statistics, chapter 3](https://ds.data.jma.go.jp/stats/data/kaisetu/shishin/shishin_3.pdf) (search summary only) | five classes from normal to missing, "doubtful" is one of them |
| French and Chinese work on long series | [guidelines of the World Meteorological Organization in French](https://dgm-meteo.github.io/wmo-clino/), [humidity at 746 stations in China 2020](https://doi.org/10.1007/s00376-020-9180-0) (search summaries only) | 92% of the Chinese stations had a break, many when observing became automatic: a new way of recording looks like a change in the weather. For us: a new file format or source can look like a change in service |
| Private stations | [Bell and others 2015](https://doi.org/10.1002/wea.2316) (abstract) | not yet used |
| Not yet looked at | full texts of the rows marked otherwise; Russian; radar and rain gauges; how doubtful values are shown | |
