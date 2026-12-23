# Croatia

**State on 23 December 2026: the trains are built and checked, but not published.** Their licence is not stated. For buses, trams and ferries somebody has to be asked first; the texts are ready below.

## The files

| File | Trips Mon–Thu | Licence, and where we read it | State |
|---|---|---|---|
| HŽ Putnički prijevoz: all trains (`https://www.hzpp.hr/GTFS_files.zip`) | 765 | Not stated. data.gov.hr: licence field empty. The description invites the public to use the data "for making applications or other research". A public list says CC0; no source for that found | **Not cleared** |
| ZET: Zagreb trams and buses | 13,556 | Croatian Open Licence ("Otvorena dozvola") according to a public list. ZET's own page (`https://www.zet.hr/odredbe/datoteke-u-gtfs-formatu/669`) refuses automated reading | **Not cleared until a person has read the page** |
| Rijeka: Autotrolej buses | 1,922 | The city's own timetable data is CC BY 4.0 (data.gov.hr, dataset `at-vozni-redovi`). Its server does not answer. The file we have was made by someone else from Autotrolej's data and states no licence itself | **Not cleared** |
| Jadrolinija: ferries, incl. Italy; Pula, Osijek (all from `b2b.promet-info.hr`) | | Not stated | Not cleared |
| Split, Zadar, Dubrovnik, Karlovac, Sisak | | Not stated | Not cleared |
| Šibenik, Rab buses, Crikvenica, Poreč, Vela Luka, Zagreb additions | | Not stated | Not cleared |

**These forbid commercial use, and changed versions must carry the same licence (CC BY-NC-SA 4.0). Left out:** Opatija, Sveta Nedelja, Slavonski Brod, and the ferries of Rapska plovidba (Rab).

What the Croatian Open Licence asks: name the source and the date of its last update, link the licence, say that we changed the data. Commercial use is allowed. (https://data.gov.hr/otvorena-dozvola)

## Who has to be asked

In this order: the first two answers make a useful map.

| Whom | Where | What it brings | What to send |
|---|---|---|---|
| **HŽ Putnički prijevoz** (trains) | https://www.hzpp.hr/en/contact | All trains. Already built: publishing takes minutes after a yes | The text below |
| **ZET** (Zagreb) | https://www.zet.hr/odredbe/datoteke-u-gtfs-formatu/669 | Trams and buses of Zagreb, the largest part of all trips | First only open the page in a normal browser. If it names "Otvorena dozvola" for the GTFS file, nothing has to be sent. Otherwise the text below |
| **Autotrolej** (Rijeka) | https://www.autotrolej.hr/kontakti/ | Buses of Rijeka | First open http://e-usluge2.rijeka.hr/OpenData/ATvoznired-tjedan.csv. If it loads, the original can be used under CC BY 4.0. Otherwise the text below |
| **Promet Split** | https://www.promet-split.hr/kontakt | Buses of Split | The text below |
| **Jadrolinija** | https://www.jadrolinija.hr/hr/kontakti | Ferries: without them no island can be reached | The text below |
| **National access point** | https://www.promet-info.hr/en | May answer for several operators at once (Jadrolinija, Pula, Osijek) | The text below, with "the timetable files you offer" as the file |
| Liburnija (Zadar) | https://liburnija-zadar.hr/kontakt/ | Buses of Zadar | The text below |
| Libertas (Dubrovnik) | https://libertasdubrovnik.hr/kontakt | Buses of Dubrovnik, which has no railway | The text below |
| Pulapromet (Pula) | https://www.pulapromet.hr/kontakt/ | Buses of Pula | The text below |
| GPP (Osijek) | https://www.gpp-osijek.com/ | Trams and buses of Osijek | The text below |
| Auto promet (Sisak), Autotransport (Karlovac) | https://www.auto-promet-sisak.hr/ ; Karlovac: no page answered | Town buses | The text below |
| Šibenik, Rab, Crikvenica, Poreč, Vela Luka | Not looked up | Small | Later |

### The text

In the brackets: the operator's file. For HŽ: "GTFS datoteka na data.gov.hr" / "the GTFS file on data.gov.hr".

> **Predmet: Dozvola za korištenje voznog reda u GTFS formatu**
>
> Poštovani,
>
> izrađujem besplatnu internetsku kartu koja pokazuje koliko traje putovanje javnim prijevozom od odabranog mjesta do svakog drugog mjesta. Želio/željela bih uključiti i vaš vozni red ([GTFS datoteka]).
>
> Molim vas za odgovor na tri pitanja:
>
> 1. Smijem li koristiti datoteku i objaviti podatke izrađene iz nje, uključujući izmijenjeni vozni red u javnom repozitoriju?
> 2. Vrijedi li to i za komercijalnu uporabu? Vrijedi li za podatke neka licencija, primjerice Otvorena dozvola ili CC BY 4.0?
> 3. Kako vas trebam navesti kao izvor?
>
> Dovoljan je kratak odgovor, na primjer: „Da, uz navođenje izvora.“
>
> Hvala i srdačan pozdrav

In English, to know what it says or to send instead:

> **Subject: Permission to use your timetable in GTFS format**
>
> Dear Sir or Madam,
>
> I am making a free website with a map that shows how long a journey by public transport takes from a chosen place to every other place. I would like to include your timetable ([GTFS file]).
>
> May I ask three questions?
>
> 1. May I use the file and publish data made from it, including the changed timetable in a public repository?
> 2. Does that include commercial use? Is there a licence for the data, for example the Croatian Open Licence or CC BY 4.0?
> 3. How should I name you as the source?
>
> A short answer is enough, for example: "Yes, if the source is named."
>
> Thank you and kind regards

The Croatian text was not read by a native speaker. "Želio/željela": keep the form that fits.

## What is built: trains only

Private work with the HŽ file is within what its page offers: "koristiti ih za izradu aplikacija ili ostala istraživanja" (use it for making applications or other research). The file is HŽ's own of 23 December 2026, read from its website. The other operators' files were not used.

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Date | 7 Jan 2027 | 8 Jan | 2 Jan | 3 Jan |
| Trips | 765 | 770 | 432 | 349 |

460 stations. 73,414 tiles with their centre on land and 1,300 on the shore with homes; 209 left out as water; 149,646 small ones. 3.87 million residents; Kontur counts 45,000 more (1.2 %) in tiles whose centre lies beyond the border.

- **No walk leads over the sea:** 35,368 such walks were left out. 137,000 residents, nearly all on islands, therefore have no way to a stop until ferries are in.
- **Change times:** the file names no platforms, so every station has the smallest class. Zagreb Glavni kolodvor should get its number of platforms in `countries.json` before publishing.
- **Checks:** all 2,316 trips compared with HŽ's file by separate code, no difference; walking tables against their rules, no problem; 25 tiles by a plain search, no difference; the page on laptop size against the native program, all 24 hourly values of 202,773 tiles the same. The same on phone size without the native comparison.
- Not joined to any country yet. The file has no station outside Croatia: trains that go on abroad end at the last Croatian station, and the rest has to come from the neighbour's file. One pair of trains (1472, 1475) runs from Zaprešić to Buzet without a stop, for five hours: the way through Slovenia is missing in it.

Build it again: `./build_country_from_sources.sh croatia complete`, about three minutes.

### After the OK for the trains

1. In `croatia-sources.json`: `cleared` to true, the licence and the credit HŽ asks for. The licence in `countries.json` too.
2. `./build_country_from_sources.sh croatia cleared timetable walking`, the two checks of `countries/README.md`.
3. Join with Slovenia first (and Hungary, once that is published).

## Gaps even with everything

- Country coaches: no file exists. They matter more than trains on the coast, and Dubrovnik has no railway.
- Without the ferries, no island can be reached.

## For the build

- **Dates:** 7, 8, 2 and 3 January 2027, as in the neighbouring countries. 6 January is a holiday.
- **Coast:** `"coast": true` in the source list switches on the steps for islands and shores.
- Outline: OpenStreetMap relation 214885. Neighbours: Slovenia, Hungary, Serbia, Bosnia and Herzegovina, Montenegro; ferries to Italy.
