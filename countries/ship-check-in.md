# Check-in of long ferries for people on foot

Sea crossings of about 45 minutes and more in the finished files. Operators' own pages read on 23 December 2026; "not known" where the site refuses automated reading or no time was found.

**No file contains the waiting time.** All give the public departure, and the change times at the terminals looked at are 1.5 to 7.5 minutes.

## Put into the data (`ship-check-in.json`, `prep/ship_check_in.py`)

Ships a day: Monday to Thursday / Friday / Saturday / Sunday, one direction.

| Route | Operator | Ships | Check-in closes before departure | Source |
|---|---|---|---|---|
| Helsinki–Tallinn | Tallink | 9/9/9/9 | 30 min | [Tallink](https://en.tallink.com/mariehamn-terminal) |
| Stockholm–Åland–Turku/Helsinki, Tallinn–Stockholm | Tallink Silja | about 1 per route | 30 min, Mariehamn 15 | the same page |
| Nynäshamn–Visby, Oskarshamn–Visby | Destination Gotland | 2/2/1/2 and 1/1/0/1 | 20 min | [terms](https://www.destinationgotland.se/en/terms-and-conditions/travel/) |
| Rønne–Ystad | Bornholmslinjen (Mols-Linien) | 4/3/3/3 | 10 min | [getting on board](https://bornholmslinjen.com/practical-information/getting-on-board) |
| Dieppe–Newhaven | Transmanche Ferries (DFDS) | 2/2/1/2 | 45 min | [DFDS](https://www.dfds.com/en-gb/passenger-ferries/passenger-information/check-in-and-boarding) |
| Bergen–Stavanger–Kristiansand | Fjord Line | 1/0/1/1 | 60 min; Bergen–Stavanger 30 with a ticket bought before. The data takes 30 in Bergen and Stavanger (Risavika), 60 in Kristiansand and Hirtshals | [Fjord Line](https://customerservice.fjordline.com/en/support/solutions/articles/103000263639-opening-and-closingtimes-for-check-in) |
| Coastal route Bergen–Bodø–Båtsfjord | Hurtigruten | with Havila 1 a day | be ready 15 min before, Bergen 30 | [Hurtigruten](https://www.hurtigruten.com/en-gb/help/check-in-embarkation) |
| the same | Havila | see above | "generally" 15 min | [Havila](https://www.havilavoyages.com/faq/check-in-and-boarding/check-in-and-embarkation) |
| Holyhead–Dublin | Stena Line; Irish Ferries assumed the same (one name in the file) | 6 | 40 min | [Stena Line](https://www.stenaline.co.uk/customer-service/at-the-port/how-long-before-departure-do-i-need-to-check-in) |
| Fishguard–Rosslare, Cairnryan–Belfast | Stena Line | 2 and 1 | 30 min | the same page |
| Harwich–Hoek van Holland | Stena Line | 2 | 45 min | the same page |
| Paris, Lille, Brussels, Amsterdam and others–London, both ways (train) | Eurostar | 20/21/18/20 | 30 min in Standard; counts only for boardings across the Channel, and at stops on the way only within the stay | [help centre](https://help.eurostar.com/faq/uk-en/question/When-should-I-arrive-for-my-train), read through search results; it asks people to come 45 to 75 min before |

## Assumed, not stated by the operator: put in as well

Rather slightly too long than too short; marked `"assumed": true` in the settings.

| Route | Operator | Ships | Taken | Why |
|---|---|---|---|---|
| Helsinki–Tallinn | Viking Line | 2/3/2/2 | 30 min | as Tallink; site refuses automated reading |
| Stockholm–Åland–Turku/Helsinki | Viking Line | 1 to 3 per route | 30 min, Mariehamn 15 | the same |
| Marseille–Ajaccio, Bastia, L'Île-Rousse, Propriano, Tunis | Corsica Linea | about 1 per route every other night | 90 min | the operator's [guide for travellers with reduced mobility](https://www.corsicalinea.com/app/uploads/2026/03/2023_Guide_PersonnesAMobiliteReduite.pdf): on foot at the latest 1 h 30 before (international 2 h); for all others the time on the ticket counts |
| Caen, Cherbourg, Saint-Malo, Bilbao, Santander to Portsmouth, Poole, Rosslare | Brittany Ferries | about 1 per route, Caen up to 3 | 45 min | as Dieppe–Newhaven; page gives no readable text |

## Only asked to come early: unchanged

| Route | Operator | The operator's words |
|---|---|---|
| Emden–Borkum | AG EMS | about 30 min before |
| Cuxhaven–Helgoland | Cassen Eils | "please" 45 min before at the latest: the nearest to a deadline |
| Bensersiel–Langeoog | Langeoog | 60 min if possible; luggage until 10 min before |
| Harlingen–Terschelling/Vlieland | Doeksen | 30 min; on board 5 min before |
| Holwert–Ameland, Lauwersoog–Schiermonnikoog | Wagenborg | 30 min |
| Quiberon–Belle-Île, Groix, Hoëdic | Compagnie Océane | 30 min; no boarding in the last 5 |

## No check-in time for people on foot found: unchanged

Dagebüll–Föhr/Amrum (W.D.R.: 15 min for cars and bicycles only), Norderney and Juist (Frisia), Yeu, Ouessant/Molène/Sein (Penn ar Bed, site refuses), Læsø, Ærø, Samsø (page not reachable), Heltermaa–Rohuküla (site refuses), Finferries. Not looked up: Wangerooge, Hiddensee, Konstanz–Friedrichshafen, the Danish isles off Svendborg, Ireland's islands, Waxholmsbolaget, Norway's public ferries and fast boats.
No such ships in the files of Spain (Bilbao and Santander are in France's), Portugal, Iceland, Latvia and Lithuania.

## Trains and buses timed for a ship

Rule: if the operator's own connecting bus or train arrives inside the check-in time, that ship takes its passengers, and the check-in is shortened to fit. **No such case was found, so nothing is shortened.** Looked at: every arrival within 900 m, straight line, that catches the ship today and would miss it with the check-in.

| Port | What still fits | What is lost (all public lines, none the ferry operator's) |
|---|---|---|
| Ystad (10 min) | trains, 16 min before the ship | buses 190 (7 to 8 min before), 301 (5), 6 (12) |
| Nynäshamn (20) | the operator's boat bus, [about an hour before](https://www.destinationgotland.se/en/all-about-the-trip/before-the-trip/water-bus/); it is not in Sweden's file | the last suburban train 43 before the ship, 12 to 29 min before with 8 min on foot; the one before it runs 30 min earlier |
| Oskarshamn (20) | bus 160, 40 min before (Monday to Thursday) or 80 (Sunday) | bus 160, 15 to 20 min before. Not timed for the ship: it calls at the station at the same minutes all day, not at the ferry terminal. The operator's own boat bus runs there [in summer only](https://www.destinationgotland.se/en/all-about-the-trip/before-the-trip/connections-to-the-gotland-ferry/) |
| Rønne (10) | most town and island buses, 16 to 30 min before | single buses: 1 (11 min before 16:30), 3 (10 before 14:30 on Friday), 3 and 4 before 06:30 |
| Newhaven (45) | earlier trains | trains to Newhaven Harbour 17 to 47 min before |
| Portsmouth (45, assumed) | earlier buses | town buses; National Express 030, 5 to 20 min before |
| Bergen, Stavanger, Helsinki, Tallinn, Stockholm, Turku and others | the services before | ordinary town services and coaches |

Holyhead belongs to Great Britain's file and is not looked at here.

## How it is put in

`rebuild_all.py` does it in the step "days", on a copy of the delivery, which has its repairs already, and before the joining. Alone:

    python3 -I prep/ship_check_in.py <country> <built folder> <output folder>

It needs the trip facts. A delivery without them (Finland's in country-data/ at the time of writing) is left as it is, and `rebuild_all.py` warns.

The ship leaves earlier in the file by the check-in, and its first ride is longer by as much. Arrivals, trip numbers and station numbers stay. The alternative, a boarding place of its own reached by a footpath as long as the check-in, needs a new station, a new footpath and new walks from the doors around, since someone living beside the harbour also has to check in. Moving the departure covers both cases without them. Its price: a journey's list shows the ship leaving when check-in closes, unless the page says so.

Known limits: on the way (Hurtigruten, Havila, Fjord Line) the check-in counts only as far as it lies within the ship's stay. A ship leaving just after midnight gets only the minutes since midnight, since a trip cannot start before its day: 11 departures over the four kinds of day (Tallink 2, Viking Line 4, Brittany Ferries 5).

## Checked

- All five countries, four kinds of day: only ships of these operators changed, every arrival at every stop the same, `stations.bin` identical. A second run on the same files is refused.
- The native engine, before and after, all stations to Tallinn, Visby and Newhaven, weekday and Saturday: nothing faster. Helsinki terminal to Tallinn from 6 to 7 o'clock: 198 minutes before, 288 after. Done before Viking Line, Brittany Ferries and Fjord Line's 30 minutes were added. This run has no change times and leaves out rides over 18 hours.
- `rebuild_all.py --steps days` with Denmark, Estonia, Finland, Norway and Sweden: the same files as the step alone.
- Not tested: Norway and Denmark in the engine, France in `rebuild_all.py`, the steps after "days", the joined countries and the page.
