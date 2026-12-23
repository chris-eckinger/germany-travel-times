# Extending the map to other countries: what was found out

Collected on 22 December 2026, before the first neighbour was built. Kept because the order of countries, the sources and the limits will be needed again. Where this file and `TECHNICAL-NOTES.md` differ, `TECHNICAL-NOTES.md` is right: it describes what was built.

**Checked or not.** The marks below are kept from the research: **[checked]** means the source was opened or the file measured that day; everything marked **[search]**, **[estimate]** or **[own knowledge]** is not checked. A licence that is only marked [search] or "not stated" has to be read on the publisher's own page before anything made from that data is published. Later findings:

- Luxembourg: CC BY for the timetable and free second-class travel are confirmed on the official pages.
- Denmark: confirmed. The owner opened the official Rejseplan Labs page (labs.rejseplan.dk) in a browser on 22 December 2026: the data is under CC BY 4.0, and the static file may also be used commercially. The conditions to respect are in `TECHNICAL-NOTES.md`, "Neighbouring countries".


**Part 2, further down, covers all of Europe and replaces Part 1 where they differ:** the order of countries (section 6), and the figures for Belgium, Czechia, France, Poland and Great Britain.

Marks: **[checked]** = I opened the source or measured the file today. **[search]** = seen only in a search result, not on the page itself. **[estimate]** and **[own knowledge]** mean what they say.

## 1. Timetables

How the daily figures were made: from each file's table of contents, its trips and calendars, the trips running on Wednesday 13 January 2027 (the date the German Monday-Thursday table uses) were counted and multiplied by the feed's average number of stops per trip. A "stop event" is one ride from one stop to the next. Germany, from its finished table: 15.9 million in 831,323 trips, 246,940 stations.

| Country | Complete, with local transport? | Zip size | Valid | Licence, registration | Trips / stop events on 13 Jan | Stations in the file |
|---|---|---|---|---|---|---|
| Switzerland | Yes, one national file, 460 operators; includes Liechtenstein and border lines | 139.5 MB | 13 Dec 2026 to 11 Dec 2027 | Free reuse with source named, no registration for files; must be updated as often as the source (see below) | 207,000 / 3.2 M | 35,118 |
| Netherlands | Yes, one national file (bus, tram, metro, rail, ferry) | 212.7 MB | 21 Dec 2026 to 11 Dec 2027 | CC0 (lines on the map ODbL), none | 122,000 / 2.1 M | 44,237, mostly single platforms |
| Luxembourg | Yes, one national file | 17.8 MB | 16 Dec 2026 to 2 July 2027 | CC BY, none | 15,300 / 0.3 M | 2,816 |
| Denmark | Yes, one national file | 52.1 MB | 14 Dec 2026 to 10 Mar 2027 | CC BY 4.0 [search]; the file downloads without login | 43,900 / 0.9 M | 37,235, single platforms |
| Austria | Yes, but as nine files (eight regional, one railway) that must be merged | about 410 MB together | 13 Dec 2026 to 11 Dec 2027 (Linz to 12 Sept) | Reuse, change and publication allowed with credit; account and accepting the licence by hand are required | 142,000 / about 2.3 M | about 75,000, mostly single platforms |
| Belgium | Yes, four operators' files | 215 MB together | shortest file ends 17 Jan 2027 | three of four listed as CC BY 4.0; the railway's licence not found | 75,500 / 2.0 M | about 37,000 |
| Czechia | Nearly; ready-made conversions exist | about 100 MB | mostly to Dec 2027 | listed as CC0 (rail) and CC BY 4.0 (buses) | about 2.7 M, Prague's share estimated | 25,000 or more |
| France | Uneven; 505 public transport datasets, several regional collections | 1.5 GB in 531 processed files | differs per file | Licence Ouverte (324) or ODbL (162) | not measured; 8 to 12 M guessed from population | not measured |
| Poland | No; rail complete, local transport from 154 city and operator files, some lapse | 378 MB processed | rail to 21 Jan 2027 | per operator | rail only 0.14 M | rail 3,177 |
| Great Britain | Buses nationally by region; rail and Northern Ireland in ready-made files | about 1 GB | not looked at | Open Government Licence; rail has its own licence | not measured | not measured |

Sources, all [checked] unless marked:
- Switzerland: [timetable 2027](https://data.opentransportdata.swiss/en/dataset/timetable-2027-gtfs2020), always the newest at [this link](https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020/permalink); new versions about twice a week. [Terms](https://opentransportdata.swiss/en/terms-of-use/): no registration for files (clause 2); data may be processed and published (clause 1); name opentransportdata.swiss (5.1); **data "must be updated regularly and at the same frequency as the underlying raw data" (5.2)**; processed data is published under the data user's name (5.3).
- Netherlands: [file](https://gtfs.openov.nl/gtfs-rt/gtfs-openov-nl.zip), [licence](https://gtfs.openov.nl/LICENSE.TXT), [notes](https://gtfs.ovapi.nl/README): schedules change at most about daily; automated downloads are asked to identify themselves. The ticketing side files are not open; they are not needed. Saturday 19 December, used for the present German Saturday, is before this file starts.
- Luxembourg: [dataset](https://data.public.lu/fr/datasets/horaires-et-arrets-des-transport-publics-gtfs/), weekly.
- Denmark: [file](https://www.rejseplanen.info/labs/GTFS.zip). The [terms page](https://labs.rejseplanen.dk/hc/da/articles/21553298043165) refused my access; CC BY 4.0 comes from a search extract. Older sources say changes were not allowed. Read it in a normal browser before use.
- Austria: [platform](https://data.mobilitaetsverbuende.at/), [terms](https://mobilitaetsverbuende.atlassian.net/wiki/spaces/DBP/pages/185237505/Terms+of+Use), [registration rule](https://mobilitaetsverbuende.atlassian.net/wiki/spaces/DBP/pages/231145473). The licence text itself was not read. The operator asks to be told about sites that use the data. The Styrian file holds about 20,000 ski-lift trips a day, which should be left out.
- Belgium, Czechia, France, Poland, Great Britain: source and licence lists of the [Transitous project](https://github.com/public-transport/transitous/tree/main/feeds), file contents measured from [its processed copies](https://api.transitous.org/gtfs/); France counts from the [national access point](https://transport.data.gouv.fr/).

**Stable station identifiers.** Swiss, Luxembourg, Danish and Dutch files carry identifiers that look official (Swiss location numbers, for example). The German gtfs.de feed uses its own short codes that change between versions, so identifiers cannot link Germany to anyone.

**A ready-merged European feed:** none found. Transitous offers 750 or so processed files for reuse, not one merged file; it removes overlapping operators per file. [Its own page](https://transitous.org/sources/) warns that a processed file may cover less than the original and should be used with the others of the region. Its copies need no Austrian account, but the Austrian licence still applies.

**What the German feed already contains abroad** (measured, Monday-Thursday table):

| Country | Stations | Departures a day | Compared with the country's own feed |
|---|---|---|---|
| Switzerland | 229 | 6,807 | 0.2% |
| Austria | 311 | 13,164 | 0.6% |
| Netherlands | 204 | 8,703 | 0.4% |
| Luxembourg | 46 | 1,313 | 0.4% |
| Denmark | 30 | 245 | under 0.1% |
| Belgium | 118 | 3,117 | 0.2% |
| Czechia | 777 | 20,769 | about 1% |
| France | 168 | 2,429 | tiny |
| Poland | 1,105 | 37,326 | border networks |

## 2. Population

| Country | Best open grid | State |
|---|---|---|
| Switzerland | 100 m, Federal Statistical Office, yearly | Free reuse, commercial too, with source, since 15 July 2026 [checked: [notice](https://www.bfs.admin.ch/de/kommerzielle-nutzung), [terms](https://www.bfs.admin.ch/de/nutzungsbedingungen)]. Cells with 1 to 3 people are shown as 3 [search]. The current file itself was not opened. |
| Netherlands | 100 m, statistics office CBS, 2024 | CC BY 4.0 [search: [CBS](https://www.cbs.nl/nl-nl/dossier/nederland-regionaal/geografische-data/kaart-van-100-meter-bij-100-meter-met-statistieken)]. Cells under 5 people are missing, so remote farms are undercounted. |
| Austria | 100 m, Statistics Austria, 1 Jan 2025 | Exists with a download service [search: [record](https://inspire-geoportal.ec.europa.eu/srv/api/records/7767c33f-302c-11e3-beb4-0000c1ab0db6)]; licence not confirmed, some grid products cost money. |
| Denmark | 100 m, Statistics Denmark | The grid is free, the statistics on it are sold [checked: [page](https://www.dst.dk/da/TilSalg/produkter/geodata/kvadratnet)]. |
| All, as fallback | 1 km, [Eurostat Census 2021](https://ec.europa.eu/eurostat/web/gisco/geodata/population-distribution/population-grids) | [checked] Covers every country here except Great Britain, Switzerland included. |
| EU countries, as fallback | 100 m, [EU research centre](https://data.jrc.ec.europa.eu/dataset/98336641-fd1c-4992-8c7b-c470dd5eb81e) | Reuse allowed with source [checked]. Calculated from the 1 km counts and building volume, not counted. Its download is out of service until 4 January. Whether Switzerland is in it is unknown. |

France has an official 200 m grid and Great Britain only census areas [own knowledge]. For the 20-resident rule, the calculated 100 m grid is good enough; it would misplace some people inside a square kilometre.

## 3. Joining

**What the overlap looks like** (measured):
- The Swiss file also contains 4,323 stations in Germany, 3,080 in France and 1,770 in Austria. The Dutch one has 462 in Germany, the Luxembourg one 108, the Danish one 24.
- **Stations match well by position in Switzerland:** of the German feed's 229 Swiss stations, 222 have a Swiss station within 100 m and 225 share a word of the name within 500 m. Netherlands: 153 of 204 within 100 m, 180 within 500 m. Luxembourg: 26 of 46 within 100 m, 42 within 500 m. Denmark: 20 of 30 within 100 m, 25 within 500 m. Names alone fail ("Geneva" and "Genève", "Koebenhavns Lufthavn").
- **Trips match less well.** I looked for the same trip on both sides (at least two common stations, 70% of the departures within two minutes), for trips with at least two departures inside the other country:

| Trains | Found again | Of | Rest |
|---|---|---|---|
| Austria | 445 (86%) | 520 | 36 with no matching station, 26 with one common departure, 11 with other times, 2 partly |
| Luxembourg | 52 (49%) | 107 | 39 with other times, 16 with one common departure |
| Denmark | 11 (44%) | 25 | 13 with one common departure |

These rates are a lower limit: a simple rule, a coarse country border, and about 5% of the German trips come from another date. Most long-distance coaches in the German feed are not in the neighbours' feeds and must stay. **The Swiss trip match was not tested,** because its stop file is 1.8 GB unpacked.

**What duplicates do.** An exact duplicate does no harm to a travel time: the fastest trip stays the fastest, it only costs memory. Three things do harm:
1. A station that stays split in two breaks transfers.
2. A copy with outdated or different times creates a connection that does not exist.
3. A copied Intercity without the "not covered" mark slips into the Deutschlandticket view.

**Sound method:**
1. Use the same dates for all countries, in a week without holidays in any of them where possible.
2. Merge platforms into stations inside each feed (needed for Austria, Denmark and the Netherlands).
3. Match stations across feeds: same kind of transport, position within about 150 m, name as a check; then a hand-made list for the big border and long-distance stations (Basel, Schaffhausen, Zurich, Konstanz and so on). Everything beyond is linked by walking paths, not merged.
4. Each country's own feed is the authority for trips running only inside it. Leave out operators that are foreign guests in a feed, using Transitous' public list per country as a start (for Switzerland it removes, among others, DB Regio Baden-Württemberg, Südbadenbus, Verkehrsverbund Vorarlberg and SNCF).
5. For trips crossing the border, compare stations and times. If the same, keep the longer version and carry over the ticket mark. If in doubt, keep both and list them.
6. Check: count trains per border crossing before and after; compare some 30 cross-border trips with official journey planners.

**Without joining (one separate map per country):** each map is right inside its country and wrong near the border and for anything across it. From Konstanz, the German map would know only the few trains the German feed carries into Switzerland, and no Zurich tram. A group with people in Freiburg and Zurich could not use it. Goal 1 (meeting place) and goal 2 (where to live) suffer most, precisely where neighbours matter.

## 4. Deutschlandticket

[Tariff conditions, version of June 2025](https://assets.static-bahn.de/dam/jcr:227be160-8ce7-4e42-b243-0e9be259bf18/tarifbedingungen-deutschland-ticket-250625.2025-06-10-07-41-41.pdf), linked today from [Deutsche Bahn's page](https://www.bahn.de/faq/deutschlandticket-verkehrsmittel-ausland) [checked]. Rail sections abroad, on named operators only:
- **France:** Lauterbourg, Wissembourg.
- **Netherlands:** Venlo, Hengelo, Enschede, Arnhem.
- **Austria:** Salzburg main station, Kufstein, and the Vils-Reutte-Ehrwald line (only to and from Germany).
- **Poland:** Świnoujście, Zgorzelec, Krzewina Zgorzelecka.
- **Switzerland:** Basel SBB, the line through Schaffhausen, Jestetten-Schaffhausen.
- **Denmark:** Tønder. **Czechia:** Hrádek nad Nisou, Vejprty, Varnsdorf.
- **Luxembourg:** covered only to the border at Igel. Public transport within Luxembourg is free in second class [own knowledge].

Buses follow the rules of each regional association, so they are not in one list. Today's switch marks regional trains as covered along their whole length, also abroad. That known fault becomes visible once a neighbour is on the map.

Options: **(a)** the ticket view counts only trips and sections really covered, the rest abroad is not used; **(b)** the switch becomes "Germany with the ticket, abroad everything", assuming a second ticket is bought there; **(c)** the switch is greyed out while another country is shown; **(d)** national tickets per country (Swiss GA, Austrian Klimaticket), more work and more rules to maintain. (a) and (b) need trips to be split at the last covered station.

## 5. Size and memory

**How derived.** Tiles: the Eurostat 1 km grid was counted per country for cells with at least 27 residents (20 residents on 0.74 km²), scaled so that Germany gives its known 180,582 split tiles; unsplit tiles by area. This reproduces Germany's 1,621 thousand by construction; for others the error is perhaps 10 to 15%. Tile and walking files grow with tiles (47 MB for Germany), timetables with stop events (16.9 MB for the four days), engine memory with stop events (370 to 460 MB for 15.9 M), ready-made lists with tiles (550 MB for Germany).

| Country | Tiles, thousand | of Germany | Stop events | Engine memory added | First download added | Site: data | Site: if lists cover it too |
|---|---|---|---|---|---|---|---|
| Germany | 1,621 | 100% | 15.9 M | 370 to 460 MB in all | about 58 MB in all | about 60 MB | 550 MB |
| Switzerland | 168 | 10% | 3.2 M | 75 to 95 MB | 7 MB | 9 MB | +57 MB |
| Austria | 332 | 20% | 2.3 M | 55 to 70 MB | 11 MB | 13 MB | +113 MB |
| Netherlands | 204 | 13% | 2.1 M | 50 to 60 MB | 7 MB | 9 MB | +69 MB |
| Luxembourg | 11 | 1% | 0.3 M | 7 to 9 MB | under 1 MB | 1 MB | +4 MB |
| Denmark | 172 | 11% | 0.9 M | 20 to 25 MB | 6 MB | 7 MB | +58 MB |
| Belgium | 202 | 12% | 2.0 M | 45 to 60 MB | 7 MB | 9 MB | +69 MB |
| Czechia | 322 | 20% | 2.5 M | 60 to 70 MB | 11 MB | 13 MB | +109 MB |
| France | 2,150 | 133% | 8 to 12 M (guess) | 190 to 350 MB | about 70 MB | about 75 MB | +730 MB |
| Poland | 1,420 | 88% | unknown | unknown | 45 MB or more | 45 MB or more | +480 MB |

| Group | Tiles | Stop events | Engine | First download | Site, lists covering all |
|---|---|---|---|---|---|
| Germany + Switzerland | 1.79 M | 19.1 M | 445 to 555 MB | 65 MB | about 675 MB |
| + Austria, Luxembourg | 2.13 M | 21.8 M | 510 to 630 MB | 77 MB | about 805 MB |
| + Netherlands, Belgium, Denmark | 2.71 M | 26.8 M | 620 to 775 MB | 97 MB | about 1,030 MB, over the limit |
| + Czechia | 3.03 M | 29.3 M | 680 to 850 MB | 108 MB | about 1,150 MB |
| + France, Poland | about 6.6 M | 40 M or more | 1 GB or more | over 220 MB | about 2.5 GB |

If the ready-made lists stay Germany-only, the site limit is no obstacle: the seven neighbours without France and Poland together add only about 60 MB of data.

**The page, not the engine, is the narrow place on a phone.** The project measured 1.6 to 2.3 GB for the page with the mixed tiles in a phone-sized browser, against 1.0 to 1.4 GB with the old tiles. That is about 550 to 830 bytes per extra tile. So Switzerland adds about 0.2 GB, Switzerland + Austria + Luxembourg 0.4 to 0.6 GB, all seven smaller neighbours up to Belgium and Denmark 0.85 to 1.2 GB [estimate]. The mixed tiles have not been confirmed on a real phone yet. My reading: Germany + one small neighbour is plausible on a phone if Germany alone is comfortable; Germany + three is doubtful; beyond that, one combined map is for laptops only.

**A hard limit in the engine.** It stores a trip's number in 20 bits, so at most 1,048,576 trips per day table. Germany's Friday has 835,715. With all 207,000 Swiss trips (Wednesday count) that is about 1,043,000: only just inside. Any further country breaks it. Loading each country as a table of its own avoids this and suits loading on demand; the engine holds at most 8 tables at once, and its speed with more tables has to be tried. Calculation time grows roughly with stop events: about +20% with Switzerland.

**Designs that avoid the problem**
1. **Countries on demand (recommended).** Germany loads as today; "add Switzerland" loads its timetable, tiles and walking files. Nobody pays for what they do not use. Needs separate files per country and station numbers that stay valid when a country is added.
2. **Limit to a radius around the places.** Saves the most, but tiles beyond it have no value, against "nothing is cut off" and "a tile map of the whole country" in the specification. Only as an owner decision.
3. **Border strip.** Only the neighbour's area near Germany. Small, but the edge gives wrong results for trips that go through the interior.
4. **Separate maps.** Simple and light, with the faults in section 3. Sensible for Great Britain.
5. **Coarser tiles abroad on phones.** Keeps coverage; Switzerland would cost 62 thousand tiles instead of 168.

**Where to keep the files** (the present rule is static, no server, free; changing that is the owner's decision)

| Place | Cost | Terms |
|---|---|---|
| GitHub Pages, now | free | [1 GB per site, soft limit of 100 GB traffic a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) [checked]. About 1,700 first visits a month at 58 MB. |
| A second GitHub repository with its own site for the extra files | free | The limits are stated per site. Same web address, so no technical barrier. GitHub's page does not address splitting a project; my reading is that it is allowed. Simplest step. |
| Cloudflare Pages | free | [20,000 files, 25 MB each](https://developers.cloudflare.com/pages/platform/limits/) [checked]; the page lists no total size or traffic limit that I saw. Our files fit. Needs an account. |
| Cloudflare R2 storage | 10 GB free; then $0.015, from 2027 $0.0185 per GB a month; traffic free | [Prices](https://developers.cloudflare.com/r2/pricing/) [checked; the 10 GB from search]. The free test address is [not meant for real use](https://developers.cloudflare.com/r2/buckets/public-buckets/), so an own domain is needed, roughly 10 to 15 euros a year [own knowledge], and probably a payment card. |
| Hugging Face | free, "best effort" | [Public storage](https://huggingface.co/docs/hub/storage-limits) [checked]; meant for the AI community, so a weaker fit. |

Every other host sees visitors' network addresses and must be named in the privacy notice.

## 6. Order and first country

1. **Switzerland.** One complete file for a whole year, no registration, best station match, open 100 m population, small in tiles, strong ties with southern Germany.
2. **Luxembourg.** Almost free in size. Trip matching needs care; population only from the European grids.
3. **Austria.** High value, but nine files, an account and a licence only the owner can accept, and one population licence to confirm.
4. **Netherlands.** Easy data, clean licence. Platforms must be merged into stations.
5. **Denmark,** then **Belgium,** then **Czechia.**
6. **France:** only the border region (the Grand Est collection plus the national railway) is reasonable. **Poland:** not yet. **Great Britain:** separate map, if wanted.

**Steps for Switzerland**
1. Settle the update duty and whether the mixed tiles run on the owner's phone.
2. Download, choose dates (the German feed covers one month, the Swiss one a year, so Germany dictates the dates), leave out guest operators.
3. Match stations, remove duplicate trips, review the leftovers.
4. Build Swiss tiles and residents, and walking tables on Swiss paths, including paths across the border. German tiles near the border must be recalculated because they gain Swiss stops.
5. Split the files per country; teach engine and page to add one; extend ticket marks, search, outline, credits.
6. Check: Germany alone gives exactly today's values; cross-border trips against official planners; memory and time on a real phone.

**Effort:** a guess of two to four hours if Claude does it in one session, most of it waiting for builds and checks: Germany's timetable build took minutes and its walking tables under an hour. Rebuilding ready-made lists for the larger area comes on top. Later countries should be quicker, except Austria and Belgium.

**Largest risks:** page memory on phones; the Swiss update duty; phantom connections from imperfect trip matching; the trip limit; monthly refresh work growing with every country.


---

# Part 2: all of Europe

The owner decided that every country comes in full. Values stay everywhere: where a bus is missing from the data, the time shown is still an upper limit. The question here is how, and in which order.

## 7. Table

**Method.** Same as in Part 1: trips running on Wednesday 13 January 2027 (or the nearest usable Wednesday) times the average number of rides per trip, from the files [Transitous](https://api.transitous.org/gtfs/) keeps. These are its processed copies, so file sizes differ from the originals. Marks: **m** = measured, **e** = estimated. Tiles are estimates everywhere, from the [Eurostat 1 km census grid](https://ec.europa.eu/eurostat/web/gisco/geodata/population-distribution/population-grids) scaled to Germany; Great Britain, Northern Ireland and Iceland are not in that count and are rough guesses. "Rides per 1,000" = stop events a day per 1,000 residents. It is a rough clue to completeness, not proof: the Netherlands is complete and still low.

| Country | Timetable | Zip size, form | Valid until | Licence; registration | Stop events | Rides per 1,000 | Tiles, thousand | Verdict |
|---|---|---|---|---|---|---|---|---|
| Germany | complete | 300 MB, one file | 18 Jan 2027 | CC BY 4.0; none | 15.9 M m | 194 | 1,621 | base |
| Luxembourg | complete | 18 MB, one | July 2027 | CC BY; none | 0.31 M m | 484 | 11 | being built |
| Netherlands | complete | 213 MB, one | Dec 2027 | CC0; none | 2.1 M m | 121 | 204 | being built |
| Denmark | complete | 52 MB, one | Mar 2027 | CC BY 4.0 (search); none for the file | 0.91 M m | 157 | 172 | being built |
| Switzerland and Liechtenstein | complete | 140 MB, one | Dec 2027 | free with source, update duty; none | 3.2 M m | 364 | 169 | group 1 |
| Belgium | complete | 215 MB, four | shortest 17 Jan 2027 | three CC BY 4.0; railway: own licence to accept (search) | 2.0 M m | 169 | 202 | group 1 |
| Austria | complete | 410 MB, nine | Dec 2027 | own licence; account needed | 2.3 M m | 257 | 332 | group 1 |
| Czechia | near complete | 100 MB, seven live | mostly Dec 2027 | CC0 and CC BY for the two national files, others not listed | 2.7 M (1.9 m, rest Prague e) | 255 | 322 | group 1 |
| France | good, uneven | 1.5 GB, 530; regional collections cover much | Paris 19 Jan 2027, others months to years | Licence Ouverte, ODbL; none | about 10 M e (6.0 m on half the data) | 153 | 2,150 | group 2 |
| Poland | rail complete, cities good, country buses thin | 378 MB, 154, of which 127 live | rail 21 Jan 2027 | CC0, MIT, CC BY; none seen | 2.5 M m | 68 | 1,420 | group 2 |
| Sweden | complete | 50 MB, one | Dec 2027 | CC0 (search; another page says CC BY); free key | 2.7 M m | 259 | 876 | group 2 |
| Norway | complete | 475 MB, one; official version without line shapes 113 MB | long | Norwegian open licence (search); file answers without login | 2.0 M m | 365 | 719 | group 2 |
| Great Britain | complete for buses, rail as converted file; Underground not confirmed | about 1 GB, 13 | mostly Oct 2027 | Open Government Licence; rail: own terms, to read | 20 M e (13.0 m in 4 of 11 bus files; about 24 before removing copies) | about 308 | about 975 | group 3 |
| Northern Ireland | buses separate file; trains expired on 13 Dec 2026 | 25 MB, one | not read | CC BY 4.0, also Open Government Licence (read at the source, `countries/ireland.md`) | 0.20 M m | - | about 80 | group 3 |
| Ireland | complete | 139 MB, one | Dec 2027 | CC BY 4.0, not share alike (read at the source on 22 Dec 2026, `countries/ireland.md`); none | 0.86 M m | 169 | 296 | group 3 |
| Italy | rail, big cities and several regions; gaps in others | 750 MB, 62, of which 44 live | very mixed, Rome 27 Jan | mixed, half not stated | 5.5 M e (4.2 m, plus files ending just before 13 Jan) | 93 | 1,205 | group 3 |
| Slovenia | national file plus cities | 53 MB, 15 | mostly Dec 2027 | CC BY-SA 4.0; national file refused direct access | 0.23 M m | 110 | 96 | group 3 |
| Hungary | near complete: rail, national coaches, local buses, Budapest | 78 MB, 90 | Budapest 1 Feb, coaches 19 Mar 2027 | partly CC0/CC BY, many not stated | 2.2 M m | 225 | 283 | group 3 |
| Slovakia | rail, Bratislava, regional bus firms; some cities missing | 48 MB, 24 | Mar to Dec 2027 | rail listed as CC BY, others not stated | 0.36 M m | 67 | 160 | group 3 |
| Croatia | rail, Zagreb, some coastal cities; country buses missing | 27 MB, 21, of which 15 live | mixed | mixed; some forbid commercial use | 0.38 M m | 97 | 186 | group 3 |
| Spain | rail, cities, most regions; gaps in country buses | 459 MB, 152, of which 110 live | very mixed | mostly not stated; whether the national portal needs an account was not confirmed | 5 M e (5.7 m, includes copies) | 105 | 1,154 | group 4 |
| Portugal | rail, Lisbon, Porto, Algarve; interior missing | 186 MB, 26 | June to Dec 2027 | CC0, CC BY, others not stated | 1.7 M m | 163 | 324 | group 4 |
| Finland | complete, plus finer files for Helsinki and Tampere | 511 MB original, one | not read | CC BY 4.0; none for the file | 1.5 M e | 273 | 626 | group 4 |
| Estonia | complete, by county | 55 MB, 25 | Feb 2027 to 2031 | CC0; none | 0.40 M m | 308 | 91 | group 4 |
| Latvia | complete, one file | 39 MB | Dec 2027 | CC0; none seen | 0.32 M m | 168 | 131 | group 4 |
| Lithuania | national file plus cities | 72 MB, 12 | Dec 2027 or open | not stated; none for the file | 0.87 M m, some copies | 311 | 158 | group 4 |
| Romania | rail complete, 30 or so cities; country buses missing | 52 MB, 34 | Bucharest 5 Jan, rest mixed | mostly open, some share alike | 1.5 M m | 78 | 776 | group 4 |
| Bulgaria | Sofia, rail, a few cities | 20 MB, 14, of which 7 live | rail 20 Jan | not stated | 0.40 M m, about 0.55 with lapsed files | 85 | 259 | group 4 |
| Greece | rail, Athens, Thessaloniki; long-distance and island buses missing | 52 MB, 5 | Thessaloniki 23 Dec; Athens buses had no usable day | not stated | 0.39 M m, about 0.9 with Athens buses | 86 | 337 | group 4 |
| Cyprus | complete by district (the Republic) | 10 MB, 7 | Mar 2027 | not stated | 0.12 M m | 133 | 25 | group 5 |
| Malta | no file found | - | - | - | 0.1 M e | - | 2 | group 5 |

**Residents data.** All EU countries, Norway and Switzerland: the Eurostat 1 km census grid [checked, all listed countries are in the file]. EU countries also have the calculated 100 m grid of the EU research centre. National 100 m counts are known for Germany, Switzerland, the Netherlands and (licence open) Austria. For the UK there is a [1 km grid](https://www.data.gov.uk/dataset/076cef76-337c-4e5f-8123-ef660e53a836/uk-gridded-population-at-1-km-resolution-for-2021-based-on-census-2021-2022-and-land-cover-2021) with the Open Government Licence, and 100 m squares for Northern Ireland [both search]. National 250 m grids for Finland and similar for the other Nordic countries exist [own knowledge, partly search]. A 1 km count spread evenly would mark empty land beside a village as inhabited, so the 100 m version is preferable.

**Others with usable data, one line each** (measured):
- **Iceland:** one file (11 MB, to March 2027), 0.08 M stop events; no land link.
- **Serbia:** Belgrade, Niš, Novi Sad and others, 0.9 M; lapsing files, no national one.
- **Ukraine:** Kyiv, Lviv, Odesa and intercity buses, 1.2 M; war conditions make timetables unreliable.
- **Turkey:** 27 city files (119 MB), several from 2024; no national file seen.
- **Moldova:** Chișinău, 0.16 M. **Bosnia:** Sarajevo and four other cities, 0.13 M. **Albania:** Tirana, 0.06 M.
- **North Macedonia, Montenegro, Kosovo:** almost only trains. **Andorra, Monaco:** small bus files exist. **Belarus:** one file, not looked at.

**Earlier view, confirmed or corrected**
- **Confirmed:** Sweden, Finland, Norway and Ireland (one complete file each); Lithuania (national plus capital); Croatia, Bulgaria and Greece poor; Italy, Spain and Portugal patchy in country buses.
- **Corrected:** Estonia is complete but comes as 25 county and city files. Latvia is one file; no separate one for Riga is needed by Transitous (whether Riga's city transport is in it was not checked). Hungary is far better than "national plus capital": about 90 files, near complete. Slovenia has a national file. Romania's cities and rail are decent; only the country buses are missing.
- **Belgian rail:** the operator's site describes a royalty-free licence that has to be accepted and aims to prevent passing on raw data [search; the page blocked me]. One catalogue labels the same file CC BY 4.0. Our packed timetable is a transformed copy that every visitor downloads, so this must be read before use.

## 8. Patchy countries: how much too long, and how to say it

**The upper-limit argument holds** under one condition: the trips that are in the data really run. A lapsed file kept alive can make a time too short. So an expired file is left out or renewed, never stretched. Wrongly merged stations are the other way to get times that are too short.

**How much too long** [reasoned, not measured]. The engine has no walking limit, so a place without its bus walks to the nearest known stop at 4.8 km/h, 12.5 minutes per kilometre:

| Where | Extra time, each way |
|---|---|
| City with its own file, or place beside a railway station | about none |
| Town with a station but without its city bus, 2 to 3 km across | 10 to 30 minutes |
| Village 5 km from the nearest known stop | up to about an hour |
| Village 10 to 15 km away, or valley without rail | two to three hours; the walk replaces the bus |
| Island without its ferry in the data | no connection at all |

Mostly affected: rural Poland, Romania, Bulgaria, Greece, Croatia, inland Portugal, parts of Slovakia, southern and north-eastern Italy, inland Spain. The error is one-sided, so the map draws such areas darker than they are, and in the ranking they fall behind areas with full data. In most of these areas real country buses are rare, so waiting is long anyway and the true gap is often smaller than the walk suggests.

**A light way to say it:** one sentence per country in the notes and once on the map when such a country is in view, for example "Romania: many country buses are not published. Times there can be shorter in reality." No change to values or colours. An optional extra: the name and date of the data per country in the same place.

**What a full version would take:**
- **Poland:** the city files plus county bus operators, which mostly publish no open file.
- **Italy:** the national access point collects regional data in another format; converting it could close much of the gap [search; coverage unknown].
- **Spain:** the ministry's portal, plus regions one by one. It holds the same city several times.
- **Romania, Bulgaria, Greece, Croatia:** country and long-distance coaches are run by private firms without open files. It stays missing unless they publish. Copying timetables from their websites would raise rights questions.
- **Slovakia:** some city files (Košice, for example) are not in the collection used.

## 9. Order for one connected map

| Group | Countries | Why now | Stop events, tiles added up |
|---|---|---|---|
| Now | Germany, Luxembourg, Netherlands, Denmark | being built | 19.2 M, 2.0 M tiles |
| 1 | Switzerland, Belgium, Austria, Czechia | full data, land borders, closes the ring around southern Germany | 29.5 M, 3.0 M |
| **Change of design here** (section 10) | | | |
| 2 | France, Poland, Sweden, Norway | biggest neighbours; Sweden over the Øresund bridge from Denmark, Norway through Sweden | 46.7 M, 8.2 M |
| 3 | Great Britain, Northern Ireland, Ireland, Italy, Slovenia, Hungary, Slovakia, Croatia | tunnel or ferry; south-east by rail through Austria | 76 M, 11.5 M |
| 4 | Spain, Portugal, Finland, Estonia, Latvia, Lithuania, Romania, Bulgaria, Greece | connected through group 2 and 3 | 89 M, 15.3 M |
| 5 | Cyprus, Malta, Iceland | no usable land link | about the same |

Belgium comes early because it lies between the Netherlands, Luxembourg and France. Its railway licence must be settled first. Austria needs the owner's account. If either waits, the others need not.

**Joined only by tunnel, bridge or ship**
- **Great Britain:** Eurostar has its own open file in the French collection [checked]. Channel ferries: files for Dieppe-Newhaven and Brittany Ferries exist [checked]; Dover-Calais, Hook of Holland-Harwich and IJmuiden-Newcastle were not seen.
- **Ireland:** no complete set of ferries to Great Britain or France seen. The Irish extra file mixes ferries, cable cars and flights; flights must be left out. Belfast-Dublin by train is in the Irish data [own knowledge].
- **Denmark-Sweden:** trains over the bridge; the Danish file reaches 51 stops in Sweden.
- **Finland:** by land only through northern Sweden; ferries from Stockholm and Tallinn were not found as separate files. Without them Finland would be cut off, or reached with a journey through the far north. This is a gap where a missing file makes a whole country wrong, so it needs a hand-made ferry timetable.
- **Poland-Sweden:** a file for one Baltic ferry line exists. **Corsica, Sardinia, Balearics, Canaries:** some ferry files exist, some have lapsed.
- **Cyprus, Malta, Iceland:** practically air only. They would be correct within themselves and unreachable from elsewhere.

**Time zones.** Timetables use local time. Great Britain, Ireland and Portugal are one hour behind Germany; Finland, Estonia, Latvia, Lithuania, Romania, Bulgaria, Greece and Cyprus one hour ahead; Iceland one hour behind in winter and two in summer. The engine should run on one clock (Germany's) and every file be shifted on reading. For the visitor, hours should mean the local time at the chosen place. For a list with places in two zones, one rule has to be chosen: each place by its own clock is the natural one.

## 10. Totals, and where the present way ends

| | Now (4 countries) | + group 1 | All |
|---|---|---|---|
| Tiles | 2.0 M | 3.0 M | about 15.4 M |
| Stop events a day | 19 M | 30 M | about 90 M |
| Timetable files | 20 MB | 31 MB | about 95 MB |
| Tile and walking files | 58 MB | 88 MB | about 445 MB |
| Stations and footpaths | 7 MB | 11 MB | about 30 MB |
| Ready-made lists, if extended over all tiles | 680 MB | 1.0 GB | 5 GB |
| Engine memory, everything loaded | 450 to 555 MB | 690 to 855 MB | 2.1 to 2.6 GB |
| Extra page memory for tiles, against Germany | 0.2 to 0.3 GB | 0.8 to 1.2 GB | 8 to 11 GB |

**Correction, 22 December 2026: the tile estimates are about 40% too low.** Built since then: the Netherlands 305,000 tiles (estimate 204,000), Denmark 235,000 (172,000), Luxembourg 15,000 (11,000); the residents of Kontur are spread wider than the census grid the estimate used. Everything below and above that follows from tiles (files, page memory, lists) grows with it. A tile takes about 25 bytes on the site.

Derived with the per-tile and per-event factors of section 5. Good to perhaps 15% for group 1 and 25 to 30% for everything.

**Build time on one machine** [estimate from the project's own runs: Germany's graph 2 minutes, 3.76 million fine tiles 13 minutes]: walking tables for all of Europe about 1.5 to 2 hours, timetables about an hour, plus downloads of roughly 35 GB of map data [own knowledge]. The walking step needs 9 GB of memory for Germany alone, so countries must be built one after another with an overlap at the borders. This machine has 25 GB of free disk, so map data has to be deleted country by country.

**Refresh work.** The shortest files set the rhythm: Barcelona ends 25 December, Bucharest 5 January, Brussels 17 January, Germany 18 January, Paris 19 January, Polish rail 21 January, Rome 27 January. So a full map needs a monthly refresh, by an automatic job. No single normal week suits every country; each country should use its own normal week, and cross-border trips come from one side only. Around 800 to 1,000 source files means some fail every month: the job must keep the last good version, drop expired files and report. That steady upkeep, not computing, is the real running cost.

**Where the present way stops carrying**
1. **Trip limit in the engine: lifted on 22 December 2026** (8.4 million trips, `TECHNICAL-NOTES.md` 14.3). Before that: A day table holds at most 1,048,576 trips. Germany's Friday (835,715) plus Luxembourg, the Netherlands and Denmark (181,400) makes about 1,017,000, 97% of the limit. It fits, but Switzerland no longer does. One table per country is the simplest cure, at most 8 tables in one engine; or wider numbers.
2. **Phones: at about the four countries being built,** and only if Germany's mixed tiles already run well there.
3. **Laptops: at about group 1.** The page used up to 2.5 GB for Germany with mixed tiles; group 1 brings it to 3.5 to 4 GB, near what browsers allow one page [limit: own knowledge]. France alone would exceed it.
4. **GitHub Pages:** the data for all of Europe, about 570 MB, would fit into one site of 1 GB. It does not fit beside 550 MB of ready-made lists. The free traffic limit of 100 GB a month is reached sooner the more each visitor downloads.

**Sound designs beyond that, all static and without a server**

**A. Regions plus a network of long-distance trips (recommended).**
- Europe is cut into regions of roughly a German state or a small country.
- Every trip that crosses a region border, and all long-distance trains, coaches and ferries, go into one shared table that is always loaded. Everything else stays in its region's table.
- A calculation runs in the place's region, then over the shared table, then in the regions the visitor is looking at. Other regions follow in the background and are released again.
- Changes inside a region passed through (Gare du Nord to Gare de Lyon in Paris) need local connections as well. They are prepared as a small table of transfers between that region's main stations.
- If that table misses a detour through local buses, the time is too long, never too short.
- **Measured on 22 December 2026, and worse than thought here ("a little too long"):** with Germany cut down to long-distance trips, times between Utrecht and Denmark (6 to 22 h) grew by a median of 183 minutes towards Utrecht and 104 minutes towards Denmark with trains and city rail only, 143 and 20 with every trip of 60 km or more as well, 40 and 0 with every trip of 25 km or more (but a tenth of those values by 66 minutes or more). Much of it is the local transport at the borders and in the evening. So a country or region that a trip passes through has to be loaded in full; a shared table alone does not carry it. Side countries hardly matter: with only trains left in the Netherlands, Berlin–Denmark and Berlin–Luxembourg did not change at all.
- Memory depends on what is in view, not on the size of Europe. Phones and laptops use the same way.
- Price: a real rebuild of engine flow and data preparation, with a check against the present full calculation for Germany. The size of the shared table is not measured.

**B. Fewer tiles far away.** Results outside the view are kept only for coarse tiles; the fine ones are calculated when the visitor zooms in. Uninhabited land gets large tiles: Sweden would fall from 876,000 to about 340,000, Norway from 719,000 to 200,000 if empty land were not counted at all. Any tile would still be a possible place. It touches the wording on tile size in the specification, so it is the owner's decision. Goes well with A and helps already for group 1.

**C. Precomputed long-distance connections.** For some thousand main stations, the best connections to all others are stored as files and fetched per place. Very fast on phones. But hourly averages cannot be chained correctly, so real departure lists are needed. Rough size for 3,000 stations with hourly values only: 9 million pairs × 24 hours × 4 kinds of day × 2 bytes = 1.7 GB before packing. Useful later as a speed-up for A, not as the base.

**Storage for any of them:** split over several GitHub sites, one for the program and lists and one or two for data. Free; the addresses count as the same site for the browser. If traffic grows beyond the free limit: Cloudflare Pages (free, account needed), or Cloudflare storage (first 10 GB free, then $0.0185 per GB a month from 2027, traffic free; 5 GB would cost nothing beyond an own domain of roughly 10 to 15 euros a year).

**Ready-made lists** cannot grow over all of Europe for every list. Sensible: each list covers the countries that matter for it, or is stored in coarser tiles outside its own country.

**Recommended path:** build the four countries now with one table per country and files per country, because design A needs exactly that split. Add group 1 the same way, with countries loaded on demand. Build A and B before France.

## 11. Not verified in Part 2

- Tiles for all countries except Germany; stop events marked e; everything in section 8's time table.
- Licences marked "search" or "not stated". Transitous' list is a pointer, not a legal source.
- Whether the Great Britain files contain the Underground; Finnish, Irish and Baltic ferries were looked for by file name only.
- Copies between overlapping files in Spain, France, Great Britain and Lithuania were not counted.
- Memory beyond Germany, and the speed of design A.
