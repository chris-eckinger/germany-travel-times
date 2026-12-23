# Romania, Bulgaria, Greece: what is clear, what waits, and for whom

| | Clear, could be published | Waits for an answer |
|---|---|---|
| Romania | the trains of six companies (`romania.md`) | the trains of Ferotrafic-TFI (below); all city and country buses, trams and the Bucharest metro |
| Bulgaria | nothing before the answer of livetransport.eu (below); then all trains; Varna, Stara Zagora, Sliven, Kazanlak, Yambol, Aytos; two shuttles in Sofia | Plovdiv and Dobrich (origin of the stop positions, `bulgaria.md`, "Open question"); Sofia, Burgas, the files of the national access point |
| Greece | Thessaloniki buses | trains, Athens metro and tram, Thessaloniki metro, ferries; a current file of the Athens buses |

## After an OK

1. Read the answer: may the file be used, changed, and the results published, commercially too? With conditions such as share-alike: ask first.
2. In `countries/sources/<country>.json` set `cleared`, `licence` and `licence_url`; keep the answer in writing.
3. Download the file again and choose new days. Many files end between 20 December and 7 January, so the ones read in December will have expired. Then look for lines that end around New Year without a successor (`ideas/lines-that-end/lines_that_end.py` on the branch `claude/ideas-medical-imaging`; files of one area in one call), and ask the operator's page whether each is carried on.
4. `./build_alone.sh romania`, then `./build_alone.sh bulgaria` (always both, in this order: the link is made with Bulgaria).
5. Checks: `countries_lost.py`, `countries_seams.py`, `countries_doubles.py`, `checks/site/country_check.js`.
6. Credits in `countries/licences/<country>.txt` and `countries.json`, the sentence about what is missing, the numbers in `countries/<country>.md`.
7. Hungary: join Romania to it, the only way to Germany.

## Origin of the Bulgarian files: one question

To contact@livetransport.eu (address from the files themselves). Not sent yet; check first that "free, non-commercial" is still true.

> Subject: Where do the stops and timetables in your GTFS files come from?
>
> Hello,
>
> I am building a free, non-commercial website with a map that shows how far you can travel by public transport. I would like to use your GTFS files (trains and city buses) under CC BY 4.0, with livetransport.eu named as the source.
>
> Two short questions, so that I credit everyone correctly:
>
> 1. Where do the stop positions of Plovdiv and Dobrich come from? Many are almost the same as in OpenStreetMap. If they were taken from there, I would credit OpenStreetMap (ODbL) as well.
> 2. Where do the timetables come from, and does CC BY 4.0 cover them too, also for commercial use?
>
> Thank you very much for publishing these files!

If the stops do come from OpenStreetMap, they can be used as ODbL data and have to be credited as such, in `countries/licences/bulgaria.txt`, `countries.json` and the sources file.

## Trains of Ferotrafic-TFI in Romania: one question

To S.C. Informatică Feroviară S.A., the publisher. No address was found; try the contact on the page of the dataset, https://data.gov.ro/dataset/019ecd94-b7ce-46e5-a003-7e4db3180147. Not sent yet.

> Subject: Licence of the dataset "Mers tren - FEROTRAFIC - TFI S.R.L." on data.gov.ro
>
> Hello,
>
> your timetable datasets of the other railway companies on data.gov.ro, for example CFR Călători and Regio Călători, name the licence OGL-ROU-1.0. The dataset "Mers tren - FEROTRAFIC - TFI S.R.L." names no licence.
>
> Does OGL-ROU-1.0 apply to this dataset too? If so, could you add it to the page?
>
> Thank you very much for publishing this data!

## Terms that forbid it without consent: one text each

Send these five as they are, after filling in the name and checking that "free, non-commercial" is still true. An answer that allows only non-commercial use does not count as cleared.

**1. Bucharest (TPBI)**, to petitii@tpbi.ro, copy to office@tpbi.ro

> Subject: Permission to use the GTFS timetable of Bucharest and Ilfov
>
> Hello,
>
> I am building a free, non-commercial website with a map that shows how far you can travel by public transport. I would like to include Bucharest and Ilfov with your file https://gtfs.tpbi.ro/regional/BUCHAREST-REGION.zip.
>
> Your terms of use allow personal use only and no changes without written consent. May I use this file, convert it, combine it with other timetables, and publish the converted data and the travel times calculated from it, naming TPBI as the source? If an open licence such as CC BY 4.0 applies to the file, a link to it is enough.
>
> Thank you very much
> [name]

**2. Sibiu (Tursib)**, to office@tursib.ro

> Subject: Permission to use the GTFS timetable of Sibiu
>
> Hello,
>
> I am building a free, non-commercial website with a map that shows how far you can travel by public transport. I would like to include Sibiu with your file https://tursib.ro/trasee/gtfs.
>
> Your terms allow personal, non-commercial use only. May I use this file, convert it, combine it with other timetables, and publish the converted data and the travel times calculated from it, naming Tursib as the source? If an open licence such as CC BY 4.0 applies to the file, a link to it is enough.
>
> Thank you very much
> [name]

**3. Cluj-Napoca (CTP)**, to sugestii@ctpcj.ro or through the contact page of ctpcj.ro

> Subject: Permission to use the GTFS timetable of Cluj-Napoca
>
> Hello,
>
> I am building a free, non-commercial website with a map that shows how far you can travel by public transport. I would like to include Cluj-Napoca with the GTFS file of your timetable published at https://external.gtfs.ro/.
>
> Your terms ask for written permission before content is changed or published. May I use this file, convert it, combine it with other timetables, and publish the converted data and the travel times calculated from it, naming CTP Cluj-Napoca as the source? If your open data policy already allows this, a link to the licence is enough.
>
> Thank you very much
> [name]

**4. Greek trains (Hellenic Train)**, through https://www.hellenictrain.gr/en/contact-us/

> Subject: Permission to use your timetable data
>
> Hello,
>
> I am building a free, non-commercial website with a map that shows how far you can travel by public transport. I would like to include the trains in Greece with your GTFS timetable file.
>
> Your terms of use ask for prior written consent. May I use this file, convert it, combine it with other timetables, and publish the converted data and the travel times calculated from it, naming Hellenic Train as the source? If an open licence such as CC BY 4.0 applies to the file, a link to it is enough.
>
> Thank you very much
> [name]

**5. Athens metro, tram and buses (OASA)**, to oasa@oasa.gr

> Subject: Permission to use the GTFS timetables of Athens
>
> Hello,
>
> I am building a free, non-commercial website with a map that shows how far you can travel by public transport. I would like to include Athens with the GTFS file of the metro and tram (STASY).
>
> Your terms allow personal use only. May I use this file, convert it, combine it with other timetables, and publish the converted data and the travel times calculated from it, naming OASA and STASY as the source? If an open licence such as CC BY 4.0 applies to the file, a link to it is enough.
>
> One more question: the bus and trolleybus file (OSY) in the catalogue of the Growthfund ended on 30 November 2026. Where can I find the current one?
>
> Thank you very much
> [name]

## No terms found: one text for all

For the owner to send. Whether these files may be worked with before an answer is for the owner to decide; until then nothing is done with them.

> Subject: Licence of your GTFS timetable data
>
> Hello,
>
> I am building a free, non-commercial website that shows on a map how far you can travel by public transport. I would like to use your GTFS timetable: [address].
>
> I could not find a licence for it. May I use the file, publish data calculated from it, and name you as the source? If it has an open licence such as CC BY 4.0 or CC0, a link to it is enough.
>
> Thank you very much

Check before sending that "free, non-commercial" is still true. An answer that allows only non-commercial use does not count as cleared.

| Publisher | Address of the file |
|---|---|
| external.gtfs.ro, admin@flash-its.eu: Iași, Constanța, Craiova, Oradea, Arad, Brăila, Bistrița, Satu Mare, Zalău, Tulcea, Mediaș, Dej, Călărași, Sinaia, and Burgas in Bulgaria | https://external.gtfs.ro/ (one question for all) |
| Sofia (Centre for Urban Mobility), office@sofiatraffic.bg | https://gtfs.sofiatraffic.bg/api/v1/static |
| gtfs.opendev.ro: Buzău, Suceava, Botoșani, Târgoviște, Reșița, Râmnicu Sărat, Odorheiu Secuiesc | https://gtfs.opendev.ro/ |
| Timișoara (SMTT), relatii.publice@smtt.ro | https://smtt.ro/transit/gtfs/maps/smtt-timisoara-ro.zip |
| Vrancea county, it@cjvrancea.ro | https://cjvrancea.ro/gtfs.zip |
| Focșani | https://tpfocsani.ro/images/gtfs/GTFS.zip |
| Bulgarian national access point, ekipntd@mtc.government.bg | https://sipbg.gov.bg/bgnap/portal/ |
| Attica Group (ferries in Greece), https://www.attica-group.com/contact-general | see `countries/sources/greece.json` |
| Thessaloniki metro | see `countries/sources/greece.json` |

Brașov's file was drawn by a private person from OpenStreetMap; the question goes to the maintainer of the repository named in `countries/sources/romania.json`.
