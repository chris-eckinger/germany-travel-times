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
| Bergen–Stavanger–Kristiansand | Fjord Line | 1/0/1/1 | 60 min; Bergen–Stavanger 30 with a ticket bought before. The data takes 60 throughout | [Fjord Line](https://customerservice.fjordline.com/en/support/solutions/articles/103000263639-opening-and-closingtimes-for-check-in) |
| Coastal route Bergen–Bodø–Båtsfjord | Hurtigruten | with Havila 1 a day | be ready 15 min before, Bergen 30 | [Hurtigruten](https://www.hurtigruten.com/en-gb/help/check-in-embarkation) |
| the same | Havila | see above | "generally" 15 min | [Havila](https://www.havilavoyages.com/faq/check-in-and-boarding/check-in-and-embarkation) |

## Has a check-in, time not known: unchanged, so still too fast

| Route | Operator | Ships | Why |
|---|---|---|---|
| Helsinki–Tallinn | Viking Line | 2/3/2/2 | site refuses automated reading |
| Stockholm–Åland–Turku/Helsinki | Viking Line | 1 to 3 per route | the same |
| Caen, Cherbourg, Saint-Malo, Bilbao, Santander to Portsmouth, Poole, Rosslare | Brittany Ferries | about 1 per route, Caen up to 3 | page gives no readable text |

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
No such ships in the files of Spain (Bilbao and Santander are in France's), Portugal, Iceland, Latvia and Lithuania. Ships in Great Britain's own file are not part of this table.

## How it is put in

    python3 -I prep/ship_check_in.py <country> <built folder> <output folder>

The ship leaves earlier in the file by the check-in, and its first ride is longer by as much. Arrivals, trip numbers and station numbers stay. The alternative, a boarding place of its own reached by a footpath as long as the check-in, needs a new station, a new footpath and new walks from the doors around, since someone living beside the harbour also has to check in. Moving the departure covers both cases without them. Its price: a journey's list shows the ship leaving when check-in closes, unless the page says so.

Known limits: on the way (Hurtigruten, Havila, Fjord Line) the check-in counts only as far as it lies within the ship's stay. Tallink's 00:00 from Mariehamn (Monday to Thursday and Sunday) keeps its time, since a trip cannot start before its day.

## Checked

- All five countries, four kinds of day: only ships of these operators changed, every arrival at every stop the same, `stations.bin` identical. A second run on the same files is refused.
- The native engine, before and after, all stations to Tallinn, Visby and Newhaven, weekday and Saturday: nothing faster. Helsinki terminal to Tallinn from 6 to 7 o'clock: 198 minutes before, 288 after. This run has no change times and leaves out rides over 18 hours.
- Not tested: Norway and Denmark in the engine, the joined countries, the page, and whether trains and buses timed for a ship still reach it.
