# Latvia

State: 23 December 2026. Ready with the cleared sources, standing alone; the city buses of eight cities are missing (see Gaps). Built with `CLEARED_ONLY=1 countries/finland-baltics/build.sh latvia`; files in `country-data/latvia/`.

## Sources

| What | Address | Licence |
|---|---|---|
| Trains: Pasažieru vilciens (Vivi) | `https://vivi.lv/uploads/GTFS.zip` | CC0 1.0 (data.gov.lv) |
| Regional and long-distance buses: Autotransporta direkcija | <https://data.gov.lv/dati/lv/dataset/autobusu-kustibas-saraksts-starppilsetu-un-vietejas-nozimes-marsrutos> | CC0 1.0 |
| Bus, tram and trolleybus in Riga: Rīgas satiksme | <https://data.gov.lv/dati/lv/dataset/marsrutu-saraksti-rigas-satiksme-sabiedriskajam-transportam> | CC0 1.0 |
| Walking paths, outline, water | OpenStreetMap, Europe file of 21 December 2026, cut to the three Baltic states | ODbL, "© OpenStreetMap contributors" |
| Residents | Kontur Population, Latvia | CC BY 4.0, name Kontur |

All fetched on 22 December 2026.

## Days

Thursday 7, Friday 8, Saturday 2, Sunday 3 January 2027 for all three. `prep/check_closures.py`: 0.00% of the train calls missing on all four.

**The line Rīga–Jelgava closes from 14 January** (works, announced by the operator). In the published file 55 of 332 trains a day then disappear: all trains Rīga–Jelgava and the one to Liepāja. The map shows the normal timetable, with these trains.

**Calendars that end at New Year** (repaired on 23 December): the narrow-gauge train Gulbene–Alūksne, two trips each way every day, is shown with its December times. What was added, left out and checked: `countries/finland-baltics/YEAR-END.md`. The old station numbers stay; new stops stand at the end.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 13,003 | 13,107 | 7,957 | 7,380 |
| Trains | 332 | 334 | 270 | 272 |
| Regional buses | 4,719 | 4,821 | 3,002 | 2,423 |
| Narrow-gauge train | 4 | 4 | 4 | 4 |
| Riga city | 7,948 | 7,948 | 4,681 | 4,681 |

- 6,405 stations, 147 of them with trains. 173,997 tiles on the map (95,163 large, 78,834 small), 1,824,408 residents.
- 20,743 tiles have neither residents nor a stop within an hour's walk. 63,953 people live more than an hour's walk from any stop in these files.
- **42 stops on land**, the train station Āraiši among them, lay 500 m to 1.7 km from the path network and could not be reached on foot. Since 23 December they have a link of 1.25 times the straight line. All stops are reachable now.
- Latvia has no islands with homes. 12 tiles at the Russian and Belarusian border (2 residents) lost a wrong walk on 23 December; 16 tiles (27 residents) have no walk to a stop.
- **Next update** (evening of 23 December): lines that run on another weekday or end before Christmas, and walks to stops that a tile lacked. Figures and checks: `countries/finland-baltics/YEAR-END.md`. The walks below are those of the state before.
- **Walks chosen by line** (23 December, `walking/README.md`). Besides the nearest stops, a tile now also has walks to farther stops where other lines call: 1,031,100 walks instead of 977,059. Changes on foot between stops: 8,876 instead of 3,282. No walk to a stop in use is gone, none is longer.
- **Impossible times** (repaired on 23 December): one bus had 2 minutes for the 9.7 km from Sārnate to Vecarāji. The minutes are now shared by distance between the stops around them (`even_out.py`): 2 trips on Monday to Friday and on Sunday, 1 on Saturday. All arrive at their last stop when the file says.
- Together 25 MB, of which `border-strip.bin` 16 MB.

**Clock.** The sources use Latvian time (Europe/Riga); the finished files use the German clock, one hour earlier. One or two trips per kind of day start before 01:00 and moved to the day before. `timetable.zip` keeps Latvian times.

**Platforms and change times.** The train file has one point per station and names no platforms (Rīga: 1 point, about 350 trains). So no station counts as large and a change from train to train takes 5 minutes everywhere, in Rīga too. The sources give no change times.

## Gaps

- **City buses and trams of Daugavpils, Liepāja, Rēzekne, Jelgava, Jūrmala, Jēkabpils, Valmiera and Ventspils.** Their timetable files exist, but none states a licence, so nothing made from them is here. Trains and regional buses serve these cities. When the licences are clear: set `cleared` in `countries/finland-baltics/sources.json` and build again.
- **Beyond the border.** The trains to Vilnius end at the border station Turmantas ("Turmanta"), those to Tallinn and Tartu at Valga, because the operator's file ends there. The rest must come from the neighbours' files. Estonia's file has the Tartu–Rīga train right through, so the joining must not count it twice.
- Buses to the border have points named "Lietuvas robeža" and "Igaunijas robeža" (border), which are no real stops. They lie at the border, where they should.
- International coaches and ferries (Ventspils–Nynäshamn, Liepāja–Travemünde) are in no cleared source.

## Checks

- Every trip was compared with the published files by a separate program (`check_trips.py`): all are there with the same times. 16 trips of Riga's file that stood twice are in once.
- Trains against the operator's announcement of the winter timetable (vivi.lv, 9 December 2026): Rīga 07:01–Daugavpils 09:47, Rīga 18:20 to Liepāja, Rīga 11:45–Valga 14:05, and the trains to Aizkraukle at minutes 9 and 39 all agree.
- Trips near 14 towns are plausible and fewer at weekends (Rīga 9,078 on a weekday, Ogre 349, Cēsis 253, Kuldīga 117).
- `checks/wrong_stations_live.py`: 0 open. `walking/check_tables.py`: no problems. New walks against the plain search in Python: 200 tiles with 961 walks and 200 stations with 260 changes on foot, no difference.
- No tile can get slower through the new walks: every old walk to a stop in use is still there with the same time. Not measured on the page itself.

Not checked: buses against an official planner.

## Links

**To make the links of the Baltic states again** (`LINKS.md`):

- **Germany with Latvia and with Estonia** need the whole Baltic path network, not the border strip: the coach stops of Germany's file in Rīga, Tallinn and Pärnu lie far from any border and would get no walks. It is `country-data/latvia/paths/baltic.bin` on the branch `claude/country-finland-baltics` (64bbb03). Unpack it with `walking/border_strip.py unpack` into `data/<country>/work/walk_graph` after the first run, add the empty file `strip_only`, and run the pair again.
- **Estonia with Latvia and Latvia with Lithuania:** nearer stops push 849 and 342 walks of the old link out (50 minutes to 17 hours long). `countries/finland-baltics/keep_link_walks.py <old link> <new link>` puts them back; run it last. This holds only while station numbers stay.
- Estonia with Lithuania: no station, walk or trip in common, so there is no link.
