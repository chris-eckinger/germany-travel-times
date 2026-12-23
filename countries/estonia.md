# Estonia

State: 23 December 2026. Ready; joined with Latvia and with Finland (the ships, see `countries/finland.md`). Built with `countries/finland-baltics/build.sh estonia`; files in `country-data/estonia/`.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable, whole country | `https://eu-gtfs.remix.com/estonia_unified_gtfs.zip` (fetched 22 December 2026) | Counted as cleared, see below |
| Walking paths, outline, water | OpenStreetMap, Europe file of 21 December 2026 (Geofabrik, from the mirror `ftp5.gwdg.de`), cut to the three Baltic states | ODbL, "© OpenStreetMap contributors" |
| Residents | Kontur Population, Estonia | CC BY 4.0, name Kontur |

- Publisher of the timetable: Regionaal- ja Põllumajandusministeerium (Ministry of Regional Affairs and Agriculture), register of public transport.
- The ministry's sentence, read on 22 December 2026 at <https://www.agri.ee/regionaalareng-uhistransport/uhistransport-ja-reisimine/uhistranspordiregistri-avaandmed>: "Avaandmed on kasutamiseks vabalt kättesaadavad kõigile huvilistele" (the open data is freely available for use to everyone interested). No licence is named there. "CC0" stands only in lists made by others. No duties are stated; we name the ministry anyway.
- The national file is complete: on 7 January it has 16,118 trips, exactly the sum of the 25 single files of counties and cities. So the single files are not needed.

## Days

Thursday 7, Friday 8, Saturday 2, Sunday 3 January 2027. `prep/check_closures.py`: 0.00% of the train calls missing on all four. It only judges stations with at least 40 trains a day, so mainly the lines around Tallinn. School starts again on 4 January.

Two groups of lines use other dates, because the file ends their calendars although the lines run on:

- **Valga county** (148 lines): calendars end on 31 December. Taken from 17, 18, 19 and 20 December.
- **The two large ferry lines** Virtsu–Kuivastu and Rohuküla–Heltermaa (TS Laevad): listed until 3 January only. Thursday and Friday from 17 and 18 December; Saturday 2 and Sunday 3 January are in the file. Departures each way:

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Virtsu–Kuivastu | 24 | 25 | 17 | 21 |
| Rohuküla–Heltermaa | 6 | 8 | 6 | 9 |

**Calendars that end at New Year** (repaired on 23 December): lines 329, 755 and 6412, four trips on Monday to Friday and on Saturday, three on Sunday, are shown with their December times. What was added, left out and checked: `countries/finland-baltics/YEAR-END.md`. The old station numbers stay; new stops stand at the end.

**Impossible times** (repaired on 23 December). `checks/wrong_stations_live.py` found 22 pairs of stops with a ride between them that no vehicle can make, 0 now. Train RE34 on Sunday had the same time at Kiltsi and Tamsalu; it now needs 7 minutes (`countries/estonia-repairs.json`). For buses with full minutes that do not fit, the minutes are shared by distance between the stops around them (`even_out.py`): 18 trips on Monday to Thursday and on Friday, 7 on Saturday, 6 on Sunday. Lines 80A and 80B (Orava–Sikamäe), one trip each, have one minute for every stop however far, so they now arrive up to 14 minutes later than the file says.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 16,259 | 16,350 | 10,651 | 10,173 |
| of these trains | 219 | 219 | 195 | 195 |
| trams | 961 | 961 | 721 | 721 |
| ferries | 71 | 87 | 56 | 72 |

- 9,043 stations, 124 of them with trains. 97,104 tiles on the map (70,917 large, 26,187 small), 1,314,590 residents. 3,166 tiles of open water left out.
- 10,129 tiles have neither residents nor a stop within an hour's walk. 8,716 people live more than an hour's walk from any stop.
- **14 stops on land** lay 500 m to 1.9 km from the path network and could not be reached on foot. Since 23 December they have a link of 1.25 times the straight line. All stops are reachable now.
- **No walks over the sea** (corrected on 23 December). Before, 423 tiles (3,103 residents) "walked" across the water. Now 380 tiles on the map with 2,136 residents have no walk to a stop at all, mostly on Aegna, Kihnu, Prangli and Ruhnu: islands whose ships are missing in the file. Aegna's 850 residents come from the Kontur data and look too many.
- **Next update** (evening of 23 December): lines that run on another weekday or end before Christmas, and walks to stops that a tile lacked. Figures and checks: `countries/finland-baltics/YEAR-END.md`. The walks below are those of the state before.
- **Walks chosen by line** (23 December, `walking/README.md`). Besides the nearest stops, a tile now also has walks to farther stops where other lines call: 578,088 walks instead of 513,803. Changes on foot between stops: 14,658 instead of 5,346. None is gone or longer. The tiles and walks grow from 2.2 to 2.4 MB.
- Together 24 MB, of which `timetable.zip` 9 MB and `border-strip.bin` 8 MB.

**Clock.** The file uses Estonian time (Europe/Tallinn). The finished files use the German clock, one hour earlier (`german_clock.py`). One trip per kind of day starts before 01:00 and moved to the day before. `timetable.zip` keeps the Estonian times.

**Platforms and change times.** The file has one stop per direction and names no platforms: Tallinn's main station has 2 stops for 214 trains. So no station counts as large, and a change from train to train takes 5 minutes everywhere. The file gives no change times of its own.

## Gaps

- **Ferries to small islands.** Harbours of several are in the file, but no ships. With ships: Manilaid, Abruka, Vilsandi. Without: Vormsi (Rohuküla–Sviby), Kihnu, Ruhnu, Saaremaa–Hiiumaa (Triigi–Sõru), Piirissaar, Prangli, Naissaar, Aegna.
- **Ferries abroad** (Tallinn–Helsinki, Tallinn–Stockholm) are in Finland's file and reach the stops at Tallinn's Terminals A and D, Paldiski–Kapellskär in neither.
- **International coaches** are missing. Lux Express is in with its lines inside Estonia.
- Flights to Kuressaare and Kärdla are left out on purpose.

## For the joining

- Trains to Latvia are whole: Tartu–Valga–Riga with the stops Valmiera, Cēsis, Sigulda, Zemitāni and Riga. Names there are Estonian ("Riia raudteejaam"). Latvia's own file may hold the same trains.
- The walking paths used here go on into Latvia, so walks across that border are already right for Estonian stops.

## Checks

- Every trip of the finished files was compared with the published file by a separate program (`check_trips.py`): all are there with the same times. 20 trips that stood twice in the file are in once.
- Trains Tallinn–Narva and Tallinn–Tartu on a weekday against the operator's printed timetable (elron.ee, valid from 7 December 2026): the times looked up agree, among them Narva 06:51–Tallinn 09:28, Tallinn 06:47–Narva 09:19, Tallinn 10:22–Narva 12:31.
- Trips at the 15 county towns: plausible sizes (Tallinn 9,921 on a weekday, Tartu 1,619, Pärnu 1,021, Kärdla 36), and nowhere more at weekends than on weekdays.
- `walking/check_tables.py`: no problems.
- New walks against the plain search in Python (`check_against_plain_search.py`): 20 tiles with 118 walks and 28 changes on foot, no difference.
- `slower_tiles.js`, the same days with the walks of before and of now, from Tallinn and Tartu on a weekday and to them on a Sunday: no tile slower.

Not checked: buses against an official planner; whether the missing island ferries run in January.

## Joined with Latvia

- The link lies in `country-data/latvia/link-estonia`; build it again with `PARTNERS=estonia ./build_country.sh latvia joining walking`.
- The two trains a day between Tartu and Rīga stand whole in the Estonian file: Rīga 6:45 to Tartu 9:59 and Tartu 15:56 to Rīga 19:48, German clock. Two more Latvian trains a day end at Valga in the Latvian file.
- No trip had to be put together out of both files. 25 stations count as the same, among them Rīga, Valga, Valmiera, Sigulda and Cēsis. Valka bus station and its Estonian stops are joined by six footpaths of 1.5 to 5.5 minutes, each both ways.
- 1,351 walks over the sea were left out between Finland and Estonia, 72 between Estonia and Latvia.
