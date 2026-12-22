# Croatia

**State on 22 December 2026: not built. No timetable file is safely cleared.** With trains and Zagreb cleared, a useful map would be possible; both need one answer each.

## The files

| File | Trips Mon–Thu | Licence, and where we read it | State |
|---|---|---|---|
| HŽ Putnički prijevoz: all trains (`https://www.hzpp.hr/GTFS_files.zip`) | 766 | Not stated. data.gov.hr: licence field empty. The description invites the public to use the data "for making applications or other research". A public list says CC0; no source for that found | **Not cleared** |
| ZET: Zagreb trams and buses | 13,556 | Croatian Open Licence ("Otvorena dozvola") according to a public list. ZET's own page (`https://www.zet.hr/odredbe/datoteke-u-gtfs-formatu/669`) refuses automated reading | **Not cleared until a person has read the page** |
| Rijeka: Autotrolej buses | 1,922 | The city's own timetable data is CC BY 4.0 (data.gov.hr, dataset `at-vozni-redovi`). Its server does not answer. The file we have was made by someone else from Autotrolej's data and states no licence itself | **Not cleared** |
| Jadrolinija: ferries, incl. Italy; Pula, Osijek (all from `b2b.promet-info.hr`) | | Not stated | Not cleared |
| Split, Zadar, Dubrovnik, Karlovac, Sisak | | Not stated | Not cleared |
| Šibenik, Rab buses, Crikvenica, Poreč, Vela Luka, Zagreb additions | | Not stated | Not cleared |

**These forbid commercial use, and changed versions must carry the same licence (CC BY-NC-SA 4.0). Left out:** Opatija, Sveta Nedelja, Slavonski Brod, and the ferries of Rapska plovidba (Rab).

What the Croatian Open Licence asks: name the source and the date of its last update, link the licence, say that we changed the data. Commercial use is allowed. (https://data.gov.hr/otvorena-dozvola)

## To do for the owner

1. **Zagreb:** open the ZET page above in a normal browser. If it names "Otvorena dozvola" for the GTFS file, Zagreb is cleared. Nothing to click or accept.
2. **Trains:** write to HŽ Putnički prijevoz through the contact on the dataset's page (https://data.gov.hr/ckan/dataset/vozni-red-h-putni-kog-prijevoza-u-gtfs-obliku). Question: "Under which licence may we use your GTFS timetable, also commercially, and pass on data made from it?"
3. **Rijeka:** open http://e-usluge2.rijeka.hr/OpenData/ATvoznired-tjedan.csv in a browser. If it loads, the original can be used under CC BY 4.0.
4. **Ferries:** ask Jadrolinija, or the national access point promet-info.hr, for the licence.

## Gaps even with everything

- Country coaches: no file exists. They matter more than trains on the coast, and Dubrovnik has no railway.
- Without the ferries, no island can be reached.

## For the build, once cleared

- **Dates:** trains are normal on 7, 8, 2 and 3 January (closure check: 0 % of the calls missing; 766, 771, 432, 349 trips). 6 January is a holiday.
- The HŽ file names no platforms and has no list of exceptions (`calendar_dates.txt`). Clock equals Germany's.
- Outline: OpenStreetMap relation 214885. Neighbours: Slovenia, Hungary, Serbia, Bosnia and Herzegovina, Montenegro; ferries to Italy.
