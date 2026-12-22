# Sweden

Stands alone; not joined to any neighbour yet. Build it again: `countries/sweden/build.sh` (all steps, about 25 minutes on 4 cores with 15 GB of memory).

## Sources (read at the source on 22 December 2026)

| What | File | Licence |
|---|---|---|
| Timetable | GTFS Sverige 2, edition of 20 December 2026: https://data.samtrafiken.se/trafiklab/gtfs-sverige-2/2026/12/sweden-20261220.zip (public archive, no key; 52,395,656 bytes, SHA-256 a64e402ef3959aa4de330cc3458088372e46da4d3464f90e8cde33bee19d6ac6) | CC0 1.0, stated at https://www.trafiklab.se/api/gtfs-datasets/gtfs-sverige-2/ . No credit is required; Samtrafiken / Trafiklab is named all the same. No penalty, liability or update duty |
| Residents | Kontur Population Sweden, 1 December 2026 (`kontur_population_SE_20261201.gpkg.gz`) | CC BY 4.0 |
| Walking paths, coast, outline | https://download.openstreetmap.fr/extracts/europe/sweden-latest.osm.pbf , 21 December 2026 | ODbL |
| Counties, for one check only, nothing of it is delivered | Kontur Boundaries Sweden | ODbL |

One timetable file covers the whole country, so nothing had to be merged. Everything here comes from a cleared source; there is no second, complete version. Nothing for the owner to accept or to click.

The calendar runs from 17 December 2026 to 17 December 2027 and thins out from the middle of June 2027.

## Dates

| | Trains | Buses, trams, underground, ferries |
|---|---|---|
| Monday to Thursday | 7 January | 14 January |
| Friday | 8 January | 15 January |
| Saturday, Sunday | 2 and 3 January | the same |

- `check_closures.py` passes all four train dates: 0.97%, 0.99%, 0.73% and 0.67% of the train calls missing. The limit is 1%, so there is little room.
- **Short on the train dates:** no trains at all Monday to Friday at Ytterby, Kode and Stora Höga, two thirds at Stenungsund (works north of Göteborg, on every weekday looked at in January). About half of the local trains Göteborg – Alingsås. At the weekend two thirds at Enköping.
- Buses on 7 and 8 January still follow the school holidays in several counties (Uppsala, Dalarna, Kalmar, Västerbotten and others), so they come from a week later. Two and three January are normal for weekend buses.

## What was built

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 130,192 | 133,944 | 72,150 | 63,556 |
| Rides from stop to stop | 2,775,966 | 2,859,910 | 1,531,016 | 1,338,246 |
| Double trips left out (each is fully contained in another) | 228 | 219 | 58 | 39 |

48,279 stations, 618 of them with trains, 113 abroad.

- **Platforms:** the source names none. It gives one stop per stop area and no `parent_station`. Only 68 stops with the same name were joined into 34 stations.
- **Change times:** the source gives its own for every stop area, so the table of `change_scheme.py` is hardly used: 5 minutes at 92% of them, 10 at Lund, Uppsala and Hässleholm, 15 at Göteborg and Malmö, 20 at Stockholm Central.
  - **The engine holds at most 13.5 minutes.** 91 stations have more and are cut to that, among them Stockholm Central, Göteborg, Malmö, Stockholm södra, Arlanda Central (2 hours in the source) and Örebro Södra (90 minutes). There a change can be shown as possible that the source calls too short. In exchange none of the largest stations is shorter than the shared table would make it.
  - 1,348 stops have 0 minutes in the source, mostly small bus hubs (18 with trains, none of them large). That is no time a change can take, so the shared table holds there: 3 to 5 minutes.
  - The source also promises connections between certain pairs of trips (0 seconds) and forbids others. As everywhere, neither is used.
- **"S" plus a number** does not occur. Stockholm's commuter trains have plain numbers and count as trains.
- **Route types:** the source uses extended ones. 1501 (taxis run to a timetable, usually to be booked) was decided here: they count as buses. The original number is in the trip facts.
- **Train numbers:** the source leaves `trip_short_name` empty, so the column `train_number` is empty everywhere. For long-distance and regional trains the column `line` holds the train number instead (Öresundståg 1162, Snälltåget 306).
- **Walks between stations** the source names itself and that are longer than our 500 metres were added to `footpaths.bin`, such as Nynäshamn station – ferry terminal and Visby harbour – bus station. `link_walking.py finish` writes that file anew: when Sweden is joined, `pack_tiles.py` shows how to add them again. Without them the boat to Visby is missed.

## Abroad

- Trips are whole. Trains and coaches to Denmark, Norway, Finland, Germany, Austria, Poland and others keep every stop.
- 5,865 stops without boarding and alighting were taken out by the shared code. The frequent ones were looked at: passing times inside Sweden and county borders, no national border point.
- **Wrong positions in the source, left as they are:**

| Stop | In the source | Really about |
|---|---|---|
| Zagreb Autobusni Kolodvor | 47.064, 11.758 (Tyrol) | 45.80, 15.99 |
| Wroclaw Dworzec autobusowy | 53.615, 17.597 | 51.09, 17.03 |
| Århus H | 56.308, 10.627 | 56.15, 10.20 |
| Hamburg Airport | 53.726, 9.987 | 53.63, 9.99 |

- The file holds some FlixBus trips to Sweden's neighbours (29 on a Monday to Thursday). They can be double with the European FlixBus file.

## Ferries

- **Bornholm:** the ferry Rønne – Ystad is not in Sweden's file but in Denmark's ("Ystad Havn (færge)", 55.42683, 13.82475), four each way on a Monday to Thursday. That stop is about 55 metres from Sweden's "Ystad station" (740000028). Joining Denmark and Sweden there connects Bornholm by train through Malmö.
- **In the file:** Gotland (Nynäshamn and Oskarshamn – Visby) and the boats of the archipelagos.
- **Missing in Sweden's and Denmark's file:** Helsingborg – Helsingør and Göteborg – Frederikshavn. Also not in Sweden's: every other ferry abroad (Trelleborg, Malmö, Karlskrona, Karlshamn, Nynäshamn – Poland and Latvia, Stockholm, Kapellskär, Grisslehamn, Strömstad, Umeå, Halmstad). Their ports are in the border strip, with positions given by hand to about a kilometre; the strip reaches 25 km.

## Tiles and walks

Being calculated.

## Checks

Being run.

## Not checked

- No comparison with the official journey planner: it needs a key.
- Whether the booked buses and taxis really run without a booking.
- Works that last the whole timetable look normal to the closure check.
