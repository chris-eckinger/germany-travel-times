# Poland: the data and where it comes from

State: 22 December 2026. The full list with addresses, licences, credit lines and chosen dates is `countries/poland-sources.json` (143 files). `countries/build_poland.sh` builds everything, `countries/check_poland.py` checks trips against the published files.

There are three versions:

- **cleared** (32 files): only files whose licence was read at the source, still without Warsaw's city transport. This is the version in `country-data/poland/`.
- **warsaw** (33 files): the cleared files and Warsaw's city transport. Built and kept ready. The terms are read; it is published after the notice to PKP PLK has been sent.
- **complete** (143 files): also Warsaw's city transport and 110 more files. It is not published. It can be built again with the scripts.

## Numbers of the cleared version

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 131,602 | 131,741 | 85,563 | 74,722 |
| Rides from stop to stop, millions | 2.98 | 2.98 | 1.96 | 1.72 |

- 23,146 stations, 3,141 of them with trains. 459,206 coarse and 1,387,260 fine tiles, 41,025,455 residents. 55,244 residents of the population file lie outside the tiles.
- 139,382 coarse tiles have neither residents nor a stop nearby, no fine ones.
- Files: 140 MB, largest 52 MB (`border-strip.bin`, `timetable.zip`).

By region:

| Region | Stations | of them train | Trips Mon–Thu | Trips Sun | Residents, M | within 800 m of a stop |
|---|---|---|---|---|---|---|
| dolnośląskie | 1,675 | 298 | 14,890 | 9,614 | 3.08 | 29% |
| kujawsko-pomorskie | 1,185 | 162 | 7,995 | 5,026 | 2.26 | 28% |
| lubelskie | 829 | 141 | 5,368 | 2,423 | 2.28 | 19% |
| lubuskie | 573 | 108 | 3,492 | 2,079 | 1.09 | 24% |
| mazowieckie | 778 | 327 | 4,376 | 2,809 | 5.69 | 10% |
| małopolskie | 1,812 | 225 | 17,332 | 9,617 | 3.63 | 26% |
| opolskie | 117 | 117 | 378 | 268 | 1.02 | 5% |
| podkarpackie | 1,950 | 172 | 4,499 | 1,755 | 2.27 | 19% |
| podlaskie | 99 | 99 | 161 | 131 | 1.29 | 3% |
| pomorskie | 1,801 | 168 | 13,681 | 7,576 | 2.52 | 38% |
| warmińsko-mazurskie | 561 | 145 | 1,826 | 1,077 | 1.57 | 10% |
| wielkopolskie | 3,340 | 274 | 14,569 | 8,093 | 3.77 | 29% |
| zachodniopomorskie | 860 | 180 | 8,078 | 4,822 | 1.85 | 27% |
| łódzkie | 2,511 | 166 | 11,729 | 7,537 | 2.60 | 36% |
| śląskie | 3,916 | 252 | 23,405 | 13,228 | 4.75 | 44% |
| świętokrzyskie | 913 | 91 | 2,952 | 1,513 | 1.33 | 20% |
| abroad | 226 | 216 | 338 | 336 | 0.01 | 3% |

Opolskie, podlaskie and most of mazowieckie have only trains (and Radom's buses). Everywhere else, the towns are covered and the country largely is not.

## Cleared files

| Id | What | Address | Licence | Credit line |
|---|---|---|---|---|
| trains | All trains, and their replacement buses | mkuran.pl/gtfs/polish_trains.zip | PKP PLK terms for public sector information | Data: PKP Polskie Linie Kolejowe S.A.; Koleje Mazowieckie - KM sp. z o.o. (made and fetched 22 December 2026, processed); GTFS: Mikołaj Kuranowski (mkuran.pl/gtfs) |
| wkd | WKD light railway, Warsaw | mkuran.pl/gtfs/wkd.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| krakow-bus | Kraków, buses | gtfs.ztp.krakow.pl/GTFS_KRK_A.zip | CC BY 4.0 | ZTP w Krakowie - www.ztp.krakow.pl |
| krakow-mobilis | Kraków, buses of Mobilis | gtfs.ztp.krakow.pl/GTFS_KRK_M.zip | CC BY 4.0 | ZTP w Krakowie - www.ztp.krakow.pl |
| krakow-tram | Kraków, trams | gtfs.ztp.krakow.pl/GTFS_KRK_T.zip | CC BY 4.0 | ZTP w Krakowie - www.ztp.krakow.pl |
| gzm | Upper Silesia (GZM) | mkuran.pl/gtfs/gzm.zip | CC BY 4.0 | Data: Zarząd Transportu Metropolitalnego (fetched 22 December 2026); GTFS: Mikołaj Kuranowski (mkuran.pl/gtfs) |
| gdansk | Gdańsk | ckan.multimediagdansk.pl/dataset/tristar | CC BY 4.0 | ZTM w Gdańsku |
| gdynia | Gdynia | api.zdiz.gdynia.pl/pt/gdynia-gtfs.zip | CC BY 4.0 | ZKM Gdynia; Gdynia - Otwarte Dane |
| poznan | Poznań | www.ztm.poznan.pl/pl/dla-deweloperow/getGTFSFile/?file=20261215_20261223.zip | ZTM Poznań terms | ZTM w Poznaniu (timetable of 15 December 2026, processed) |
| szczecin | Szczecin | www.zditm.szczecin.pl/storage/gtfs/gtfs.zip | CC0 1.0 | ZDiTM Szczecin |
| lodz | Łódź | otwarte.miasto.lodz.pl/wp-content/uploads/2025/06/GTFS.zip | open licence: free use, also commercial, name the source (FAQ of the city portal) | Urząd Miasta Łodzi |
| wroclaw | Wrocław | open-data.cui.wroclaw.pl/hdb/download/182/ | CC0 1.0 | Urząd Miejski Wrocławia |
| bydgoszcz | Bydgoszcz | mkuran.pl/gtfs/bydgoszcz.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| torun | Toruń | mkuran.pl/gtfs/torun.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| wejherowo | Wejherowo | mkuran.pl/gtfs/wejherowo.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| elk | Ełk | mkuran.pl/gtfs/elk.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| radom | Radom | mkuran.pl/gtfs/radom.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| lublin | Lublin | mkuran.pl/gtfs/lublin.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| elblag | Elbląg | mkuran.pl/gtfs/elblag.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| gorzow | Gorzów Wielkopolski | mkuran.pl/gtfs/gorzow_wlkp.zip | CC0 1.0 | Mikołaj Kuranowski (mkuran.pl/gtfs) |
| kielce | Kielce | mkuran.pl/gtfs/kielce.zip | Kielce city terms; CC BY 4.0 on dane.gov.pl | Data: Urząd Miasta Kielce - Zarząd Transportu Miejskiego (fetched 22 December 2026, processed); GTFS: Mikołaj Kuranowski (mkuran.pl/gtfs) |
| rzeszow | Rzeszów | mkuran.pl/gtfs/rzeszow.zip | Rzeszów city terms | Data: ZTM Rzeszów, otwartedane.erzeszow.pl (fetched 18 December 2026, processed); GTFS: Mikołaj Kuranowski (mkuran.pl/gtfs) |
| legnica | Legnica | gtfs.legnica.eu/static/GTFS.zip | CC BY 4.0 | Miasto Legnica |
| zielona-gora | Zielona Góra | mzk.zgora.pl/dla-deweloperow | MZK Zielona Góra terms | MZK Zielona Góra |
| polsca | POLSCA ferries to Sweden | mkuran.pl/gtfs/polsca_ferries.zip | CC BY 4.0 | GTFS: Mikołaj Kuranowski (mkuran.pl/gtfs), CC BY 4.0 |
| lka-bus | ŁKA buses | gtfs.kasznia.net/static/sanitized/lka_bus.zip | CC BY 4.0 | Łódzka Kolej Aglomeracyjna; Marcin Kasznia (gtfs.kasznia.net); platform locations © OpenStreetMap contributors |
| kalisz | Kalisz | gtfs.kasznia.net/static/kalisz.zip | CC BY 4.0 | Marcin Kasznia (gtfs.kasznia.net); Kaliskie Linie Autobusowe |
| kalisz-pks | PKS Kalisz | gtfs.kasznia.net/static/kalisz-pks.zip | CC BY 4.0 | Marcin Kasznia (gtfs.kasznia.net); PKS Kalisz |
| kalisz-others | Other operators around Kalisz | gtfs.kasznia.net/static/kalisz-others.zip | CC BY 4.0 | Marcin Kasznia (gtfs.kasznia.net) |
| sroda | Środa Wielkopolska | kasmar00.github.io/gtfs-sroda-wlkp/latest.zip | CC BY 4.0 | Marcin Kasznia (gtfs.kasznia.net) |
| pks-rzeszow | PKS Rzeszów | www.mpkrzeszow.pl/gtfs-pks/latest.zip | CC BY 4.0 | Rafał Sądek (kmrzeszow.live); PKS w Rzeszowie S.A. |
| lodz-suburban | Buses around Łódź | raw.githubusercontent.com/qbx-tt/gtfs-lodz-suburban/main/gtfs-lodz-suburban.zip | CC BY 4.0 | QBX Timetables, GTFS Łódź Suburban (github.com/qbx-tt/gtfs-lodz-suburban) |

Duties beyond the credit line:

- **PKP PLK (trains):** name the exact source and the time the data was made and fetched, and tell PKP PLK that the data is processed. They take no liability. The trains also hold data of Koleje Mazowieckie: name the source and times, and say that it was processed.
- **Poznań, Zielona Góra, Kielce, Rzeszów:** name the source and the last update, and say that the data was processed. Poznań: the user bears the damage of wrong processing, and no city or ZTM logo may be used. Rzeszów: its liability note must be shown. Kielce: the city is not responsible for the processed data.
- **Zielona Góra** states its terms on mzk.zgora.pl/dla-deweloperow, **Legnica** its licence on the national portal (dane.gov.pl, dataset 35442).
- Licence of PKS Rzeszów (mpkrzeszow.pl/otwartedane), the Łódź suburban file (its LICENSE file) and Łódź (questions and answers on the city portal): read by a second reader, not by the one who wrote this.

## Warsaw: cleared, not yet in the published data

Buses, trams and metro (34,312 trips from Monday to Thursday), mkuran.pl/gtfs/warsaw.zip. The owner opened ZTM's [terms page](https://www.ztm.waw.pl/pliki-do-pobrania/dane-rozkladowe/) on 23 December 2026, because it refuses automated access. What the text says:

- **Section 6:** the data may be used, stored, processed and changed. Results may be published in other services, and processed data may be passed on.
- **Section 5:** whoever uses the data should keep it up to date and is liable for wrong processing.
- **Section 4 (good practice):** access should be free of charge.
- **Section 8:** ZTM likes to be told about services that use the data.
- It names no licence and no fixed credit line. Credit used here: Data: Zarząd Transportu Miejskiego w Warszawie; GTFS: Mikołaj Kuranowski (mkuran.pl/gtfs); © OpenStreetMap contributors.

To do: renew the timetable regularly, and tell ZTM about the site.

## Not cleared, not published

- **zbiorkom.live** and **files.girlc.at**: a third-party list names MIT and CC0; the source itself states no licence.
- **odt.org.pl, gtfs.cc, czyprzyjedzie.eu, pksonline.pl** and the towns' own files of Białystok, Pabianice, Łomża, Siedlce, Włocławek, Jarosław: the same.
- In detail: Kórnik (Kombus), Leszno, Białystok, Pabianice, Olsztyn, Świnoujście, Koleje Małopolskie buses, Jastrzębie-Zdrój, Rybnik, Kutno, Mińsk Mazowiecki, Słupsk, Grodzisk Mazowiecki buses (GPA), Przemyśl, Suwałki, Pruszków, Częstochowa, Kołobrzeg, Starachowice, Piotrków Trybunalski, Niepołomice, Chełm, Cieszyn, Kraśnik, Mielec, Ostrołęka, Płock, Tarnów, Bolesławiec, Tczew district, Gryfino, Ostrowiec Świętokrzyski, Stalowa Wola, Zgierz, Zakopane, Cable railways (PKL), Polinka cable car, Wrocław, Radomsko, Krosno, Wschód Express, Turośń Kościelna, Sochaczew, Otwock, Dąbrówka, Oleśnica district, Ząbki, Nowy Dwór Mazowiecki, Polbus PKS (Wrocław), Tczew, Radzymin, Łomianki, Czosnów, Oborniki Śląskie, Goleniów, Aleksandrów Łódzki, Sulejówek, Mińsk county, Halinów, Wieliszew, Nowy Dwór county, Skawina, Stryków, Bielsko-Biała, Opole, Konin, Piła, Oświęcim, Skarżysko-Kamienna, Tomaszów Mazowiecki, Żywiec, Koszalin, Tribus buses (Warmia-Masuria), PKS Nova (Supraśl), Ciechanów, Olecko county, PKS Opoczno, Opoczno, Świecie, Świecie county, Komunikacja Beskidzka, Bielsk Podlaski, Augustów, Plusbus, Jeziorany, Szczytno, Pleszew, Wodzisław county, Zamość, Bardo, Rozprza, Bytów, Miastkowo, Mława, Świętokrzyskie region, Wolsztyn, Jarosław, PKS Jarosław, PKS Nova (Białystok region), Łomża, PKS Poznań, Ornontowice, Zakroczym, RPK Bochnia, Wałbrzych region (SKA), Wałbrzych, Jasło, Chrzanów, Olkusz, Siedlce, Włocławek.

## Left out

Expired or empty: Płońsk, Suchowola and others. Non-commercial, share-alike licence: Stronie Śląskie. International coaches: dealt with for all countries together.

## The four days

7, 8, 2 and 3 January 2027 for all trains. `prep/check_closures.py` finds no train call missing on any of the four. (From 17 January Warszawa Centralna has only about half of its trains.) 6 January is a holiday.

Most cities also use these days. A file that ends earlier, or has far fewer trips there than usual, uses its own normal day before Christmas, mostly 17, 18, 19 and 20 December. The date of every file is in `poland-sources.json`. Files that end in December cannot show changes of the new year. Special cases:

- **Warsaw:** 22 December from Monday to Friday, because the later days carry 10 % fewer trips.
- **Gdańsk:** 22 December, and 2 and 3 January. **Poznań:** the archived file for 15 to 23 December.
- **Wejherowo, Sunday:** 27 December; its 20 December shows a weekday timetable.
- **Olsztyn, Przemyśl, Niepołomice** (not cleared): their files have no Saturday, so Saturday uses the Sunday timetable. **Stalowa Wola:** the other way round.
- PKS Kalisz has no trips on Sunday. That is how it is published.

## How the files are merged

`prep/merge_feeds.py` writes one `timetable.zip`. Every id starts with the source ("gzm:…"), so every trip can be traced and left out.

- Double trips between files are taken out (Kalisz, Kórnik and Poznań, Łódź and Zgierz). A few dozen near-doubles remain; they do not change any travel time.
- Warsaw's file repeats the suburban trains; those come from the train file only.
- Bus stops with an impossible position (far off the route) are left out; the number per file is in `sources.json`.
- Clock: Europe/Warsaw, the same as in Germany. Stops in Ukraine and Lithuania are given in Polish time too: rides across the border take about the same time in both directions.
- Trains and ferries abroad are whole, with all stops abroad.
- **Platforms:** the train file names them; they stay stops of their own. City files name single poles, also kept. The five largest stations (Warszawa Wschodnia and Zachodnia, Wrocław, Poznań, Kraków) are in the top two classes.
- "S" plus a number is an ordinary regional train in Poland, not an S-Bahn as in Germany.
- 310 stations have a change time of their own, nearly all of them stops in Szczecin (2 minutes). Two entries of 0 seconds are left out.
- Stops with the same name within 200 m (train stations: 400 m) become one station at their middle. Poznań Główny moves by 226 m through this, five more train stations by 50 to 140 m.

## Tiles

Outline: OpenStreetMap relation 49715. Tiles on the border that Germany may also have are not taken out; that is for the joining.

Homes on the shore whose tile has its centre in the water keep their tile (309 tiles, 56,000 residents). 1,354 tiles of open water are left out; no stop lies in them.

## Border

`border-strip.bin` holds the walking network near the border and around the two ferry ports, Świnoujście and Gdańsk. Stops abroad (226) have no walking paths from this file, except very close to the border.

## Checks

| Check | Result |
|---|---|
| 2,487 trips of 32 files, read again from the published files and compared (`check_poland.py`) | all times equal; one train is reported because Poznań Główny lies 226 m from its published position |
| Trips lost while reading | none: 307,674 trips, all with stop times |
| Packed and full tables, stations, footpaths (`verify_outputs.py` without its German ticket rule) | equal |
| Walking tables (`check_tables.py`) | no problem |
| 60 tiles against a plain search | 298 walking times equal; 968 tiles skipped because their lists reach beyond 3 km |
| Tables made with `--stations-per-node` against those without, 400 tiles | identical files |

Not checked: single times against the operators' own journey planners, the site with this data in the browser, and the complete version as a whole.

## Gaps

- **Warsaw's city transport** (metro, trams, buses) is not in the published data yet. Times in and around Warsaw are far too long without it.
- **Whole towns** whose files are not cleared, for example Białystok, Olsztyn, Opole, Częstochowa, Bielsko-Biała, Koszalin, Płock.
- **Country buses:** most PKS companies publish nothing. Times there are upper limits.
- **Missing entirely:** Jelenia Góra (its site refuses automated access) and PKS Grójec (no address of the file found).
- **Ferries:** only Polsca to Sweden (Ystad, Trelleborg, Karlshamn, Nynäshamn). No timetable file of the other companies is known.

## Letters for the owner to send

**To PKP PLK** (contact: see bip.plk-sa.pl/ponowne-wykorzystywanie):

> Dzień dobry, informuję, że przetwarzam publicznie dostępne dane rozkładowe PKP Polskie Linie Kolejowe S.A. na potrzeby bezpłatnej mapy czasów podróży transportem publicznym. Źródło danych oraz czas ich wytworzenia i pozyskania podaję na stronie.

> Good morning, I inform you that I process the publicly available timetable data of PKP Polskie Linie Kolejowe S.A. for a free map of travel times by public transport. The site names the source and the times at which the data was made and fetched.

**To zbiorkom.live and files.girlc.at:**

> Dzień dobry, czy mogę wykorzystać i dalej udostępniać Państwa pliki GTFS (także po przetworzeniu) na bezpłatnej mapie czasów podróży, z podaniem źródła? Na jakiej licencji są udostępniane?

> Hello, may I use your GTFS files and pass them on (also processed) in a free map of travel times, naming you as the source? Under which licence do you publish them?
