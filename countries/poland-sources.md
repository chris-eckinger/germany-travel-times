# Poland: sources and licences found

For whoever builds Poland. Research only; no Polish timetable data is on this branch. Everything read or fetched on 22 December 2026. `countries/poland-sources.json` holds the same list with the chosen dates, ready for `prep/merge_feeds.py`.

There is no national bus file. One file has all trains, about 30 local ones the rest.

## Terms read at the source

| Files | Address | Licence | Credit and duties |
|---|---|---|---|
| All trains | mkuran.pl/gtfs/polish_trains.zip | re-use terms of PKP PLK (bip.plk-sa.pl/ponowne-wykorzystywanie) and of Koleje Mazowieckie (bip.mazowieckie.com.pl, page "Ponowne wykorzystywanie") | PKP PLK: exact source, time made and fetched, **and tell PKP PLK that the data is processed**. Koleje Mazowieckie: source, times, that it was processed. Also Mikołaj Kuranowski and OpenStreetMap contributors. |
| WKD, Bydgoszcz, Radom, Lublin, Toruń, Wejherowo, Ełk, Elbląg, Gorzów | mkuran.pl/gtfs/ | CC0 1.0 | none required |
| Upper Silesia (GZM) | mkuran.pl/gtfs/gzm.zip; original at otwartedane.metropoliagzm.pl | CC BY 4.0 | Zarząd Transportu Metropolitalnego; Mikołaj Kuranowski |
| Baltic ferries | mkuran.pl/gtfs/polsca_ferries.zip | CC BY 4.0 | Mikołaj Kuranowski |
| Kielce | mkuran.pl/gtfs/kielce.zip | city terms (bipum.kielce.eu) | Urząd Miasta Kielce - Zarząd Transportu Miejskiego; time fetched; processed; the city is not responsible for processing and re-use |
| Rzeszów, city | mkuran.pl/gtfs/rzeszow.zip | city terms (bip.erzeszow.pl) | ZTM Rzeszów with link to the source; time made and fetched; processed; the city's liability note |
| PKS Rzeszów, country buses | kmrzeszow.live/gtfs-pks/latest.zip | CC BY 4.0, stated on mpkrzeszow.pl/otwartedane | kmrzeszow.live, PKS w Rzeszowie S.A. |
| Szczecin | zditm.szczecin.pl/storage/gtfs/gtfs.zip | CC0 1.0 | asks for "ZDiTM Szczecin" |
| Wrocław | open-data.cui.wroclaw.pl/hdb/metadane/13/ | CC0 1.0 | none required |
| Kraków (3 files: A, M, T) | gtfs.ztp.krakow.pl | CC BY 4.0 | "Źródło: ZTP w Krakowie - www.ztp.krakow.pl" |
| Gdańsk | ckan.multimediagdansk.pl | CC BY, version not stated | ZTM w Gdańsku |
| Gdynia | otwartedane.gdynia.pl | CC BY, version not stated | ZKM Gdynia |
| Łódź | otwarte.miasto.lodz.pl/transport_komunikacja/ | portal FAQ: "open licence", commercial use allowed, name the source; no named licence | Miasto Łódź |
| Łódź suburban buses | github.com/qbx-tt/gtfs-lodz-suburban | CC BY 4.0 (LICENSE file) | GTFS Łódź Suburban |
| Poznań | ztm.poznan.pl/otwarte-dane/gtfsfiles/ | own terms: free, no application | name the source, the last update of the data, and that it was processed. The server resets some connections. |
| Kalisz (3 files), buses of the Łódź railway, Środa Wielkopolska | gtfs.kasznia.net | CC BY 4.0 | Kasznia and the operator |

## Not cleared: do not push

- **Warsaw buses, trams, metro** (mkuran.pl/gtfs/warsaw.zip, about 35,000 weekday trips). ztm.waw.pl and ztm.bip.warszawa.pl refuse automated access, so the terms were **not read**. Second-hand only: a search engine describes the bulletin as asking for source, time made and fetched, and a note on processing; mkuran.pl asks for ZTM Warszawa, Mikołaj Kuranowski and OpenStreetMap. A person can read them: https://www.ztm.waw.pl/pliki-do-pobrania/dane-rozkladowe/ (PDF "Zasady korzystania z danych rozkładowych"). The five suburban train lines in that file are also in the national rail file.
- **zbiorkom.live**, **files.girlc.at**: no licence stated at the source. Several towns exist only there (Olsztyn, Płock, Legnica, Opole, Bielsko-Biała, Koszalin, Konin).
- **odt.org.pl** (Częstochowa, Zielona Góra, Słupsk, Rybnik, Jasło, Olkusz and others): the page footer says MIT, but the licence column of every file is empty.
- **Official files without stated terms:** Białystok, Tarnów, Siedlce, Krosno, Wałbrzych, Łomża, PKS Poznań, buses of Koleje Małopolskie.
- **Manikar** (Stronie Śląskie): CC BY-NC-SA.
- **Koleje Dolnośląskie, own file:** marked as a test; its trains are in the national rail file.

## Dates

First choice of the project: 7, 8, 2 and 3 January 2027. Compared here were 7 to 10 January and later days.

- **Rail:** 7, 8, 9 and 10 January are normal (7,759 / 7,774 / 6,198 / 6,185 trips). From 17 January a large closure in Warsaw begins: Warszawa Centralna has about half its trains. 2 and 3 January were not compared.
- **Warsaw:** the days from 28 December on carry about 10 % fewer trips (30,929) than 22 December (34,312). Use 22 December for the weekday and Friday. No separate Saturday timetable in the file; Saturdays equal Sundays.
- **Files that end in December:** Radom, Gorzów, Elbląg, PKS Rzeszów, PKS Kalisz: 17 to 20 December. Wejherowo: 17, 18, 19 and 27 December (its 20 December shows a weekday pattern). Poznań: archive file 20261215_20261223, 17 to 20 December.
- **Gdańsk** ends on 5 January: 5 January for weekday and Friday, 2 and 3 January for the weekend.
- **Wrocław:** two overlapping files, "28122026" is the later one and covers 7 to 10 January.
- All others cover 7 to 10 January.

## Traps

- Poznań's trip ids contain commas; `merge_feeds.py` replaces them.
- One stop near Kalisz (Goszczanów 1) lies at 0, 0.
- Lublin, Warsaw and others list depot runs without boarding; they produce no ride.
- The rail file includes stations in Ukraine, Lithuania, Czechia and elsewhere (217 outside Poland).

## Checked in a trial build, not published

611 weekday trips drawn from all 31 files were looked for in the merged file: 609 matched in time at every stop and in place. One lacked the stop at 0, 0; one differed only because of how the check picks stops on a loop.

## How the files were fetched

With the client name "transit-map-builder". robots.txt of mkuran.pl, gtfs.kasznia.net and files.girlc.at allows all clients in general, names AI crawlers as unwanted and says "ai-train=no, use=reference". Nothing more is to be fetched from them automatically until the owner has decided. cdn.zbiorkom.live blocked a page visit; that was left alone.

## For the owner

1. Tell PKP PLK that the data is processed (contact on https://www.plk-sa.pl/klienci-i-kontrahenci/api-otwarte-dane).
2. Read the Warsaw terms at the address above.
3. Ask zbiorkom.live, files.girlc.at and odt.org.pl (kontakt@odt.org.pl) for a written licence.
4. Ask Białystok, Tarnów, Siedlce, Krosno and Wałbrzych for their terms.
