# The rest of the south-east

Which timetable files exist, how far they reach and what their publishers allow. Read on 23 December 2026 at the publishers' own pages, the MobilityData catalogue and the source list of Transitous. A country is built fully only if its publisher has cleared the file, it covers a real share of the transport and it is valid on 7 January 2027.

| Country | Result |
|---|---|
| Cyprus | **Built**: `countries/cyprus.md` |
| Serbia | **Timetable of two cities only**: `countries/serbia.md`. Trains and coaches have no usable file |
| Moldova | Not built: one small town is cleared |
| Albania | Not built: Tirana is share-alike |
| North Macedonia, Montenegro, Bosnia and Herzegovina, Kosovo | Not built: nothing cleared by its publisher |
| Malta | Not built: no file found |

## Files

Trips are those of Thursday 7 January 2027 as they stand in the file. "Nothing stated" means: no licence on the page of the file, none inside the file.

| Country | File | Covers | Valid until | Licence, in the publisher's words | Missing, and whom to ask |
|---|---|---|---|---|---|
| Cyprus | Seven files, [national access point](https://traffic4cyprus.org.cy/dataset/publictransportstatic) | All public buses in the area under the government's control, 5,667 trips | 22 March 2027; park and ride 29 January | "License: Creative Commons Attribution 4.0", with a link to CC BY 4.0 | Nothing |
| Serbia | [Belgrade](https://data.gov.rs/sr/datasets/gradski-javni-prevoz-u-beogradu-gtfs/), [its suburbs](https://data.gov.rs/sr/datasets/prigradski-javni-prevoz-u-u-beogradu-gtfs/) | 33,377 trips | end of 2029 | Portal licence: data "may be re-used by any legal or natural person, for commercial and non-commercial purposes", including "copied, distributed, made available to third parties, adapted" ([terms](https://data.gov.rs/sr/terms/)). To be named: source and body, day of download, address, changes | Nothing |
| Serbia | [Kragujevac](https://data.gov.rs/sr/datasets/gtfs-kragujevats/) | 1,048 trips on a normal weekday, none on 7 January (Orthodox Christmas) | 31 March 2027 | The same | Nothing |
| Serbia | [Niš](https://data.gov.rs/sr/datasets/javni-prevoz-i-gtfs/) | About 2,000 trips | **31 December 2026** | The same | A file for 2027: City of Niš, through the portal |
| Serbia | [Subotica](https://data.gov.rs/sr/datasets/gtfs-subotitsa/), [Užice](https://data.gov.rs/sr/datasets/gtfs-uzhitse/) | City buses | **2023 and 2022** | The same | New files: the two cities, through the portal |
| Serbia | [BG Voz](https://data.gov.rs/sr/datasets/bg-voz-red-vozhnje-1/), suburban trains of Belgrade | Tables, no GTFS: departures at the first station only | No dates given | The same | Times at the other stations: City of Belgrade |
| Serbia | Trains (Srbijavoz), Novi Sad, Niš, Čačak, Pančevo, Vranje: [made by a private person](https://gitlab.com/vekejsn/gtfs-generators) from the companies' apps | The file "Srbijavoz" holds only 12 trains of the Hungarian railway | Differs | Nothing stated, by the maker or the companies | Srbijavoz for a timetable file of its trains; JGSP Novi Sad for its buses |
| Moldova | [Chișinău](https://external.gtfs.ro/chisinau/CHISINAU.zip) | 6,780 trips | End of 2027 | Nothing stated | The city transport companies RTEC and PUA, through gtfs.ro (same publisher as in `licence-question.md`) |
| Moldova | [Ungheni](https://unghenitransport.md/index.php/retea-de-transport/open-data) | One town and its surroundings, 713 trips before its frequency lines are written out | End of 2027 | "Datele sunt puse la dispoziție publicului sub licența internațională Creative Commons Attribution 4.0 (CC BY 4.0)". To be named: "UngheniTransport.md" | Cleared, but too small for a country by itself |
| Moldova | [Railway CFM](https://hoermalmeister.github.io/gtfs-rehost/cfm/cfm.zip), made by a private person | 7 trains | 15 April 2027 | CC BY-NC-SA 4.0 (non-commercial, share-alike) | CFM, for a file of its own |
| Albania | [Tirana](https://pt.tirana.al/gtfs/gtfs.zip) | 3,063 trips | End of 2027 | Inside the file: "CC-BY-SA-4.0", to be named: "Municipality of Tirana, Directorate of Transportation and Road Traffic" | **Share-alike: waits for the same decision as the station positions of Romania.** All other cities and coaches |
| Albania | [Vlorë](https://github.com/denisdemaj233/gtfs-vlora), [Elbasan](https://busmagus.com/gtfs.zip) | 12 and 23 trips | 2030, June 2027 | Nothing stated | Not worth asking for the map alone |
| North Macedonia | [Skopje, JSP](https://www.modeshift.app/api/v1/9814b106-2afe-47c8-919b-bdec6a5e521e/transport/gtfs/gtfs.zip) | City buses, 4,292 trips over all days | **1 January 2027**; a new file seems to come daily | Nothing stated | JSP Skopje; Modeshift Inc. publishes the file |
| North Macedonia | [Railway](https://github.com/deryclem/gtfs-north-macedonia), made by a private person | 34 trains | 11 December 2027 | CC0 by the maker, not by the railway; positions from OpenStreetMap | Railway company MŽT, whether its timetable may be passed on |
| North Macedonia | [Galeb](https://galeb.mk/gtfs/galeb-gtfs.zip) | 16 coach trips | October 2027 | Nothing stated | AD Galeb |
| Montenegro | [Railway ŽPCG](https://jbb.ghsq.de/gtfs/me-zpcg.gtfs.zip), made by a private person | 30 trains | 11 December 2027 | Nothing stated by the railway; credits OpenStreetMap. Transitous lists it as ODbL (share-alike) | Railway company ŽPCG |
| Montenegro | [Podgorica](https://podgorica.me/otvoreni-podaci/) | City buses | **15 June 2026** | On the page "Otvoreni podaci" (open data), but no licence | City of Podgorica, traffic department: new file and licence |
| Bosnia and Herzegovina | Sarajevo, Banja Luka, Mostar, Tuzla: [made by a private person](https://gitlab.com/vekejsn/gtfs-generators) from the companies' apps | Sarajevo 5,339 trips, Banja Luka 1,528 | Differs; Centrotrans ended in November 2026 | Nothing stated, by the maker or the companies | Transport ministry of the canton of Sarajevo first |
| Bosnia and Herzegovina | [Railways](https://hoermalmeister.github.io/gtfs-rehost/zfbih/zfbih.zip), made by a private person | 52 trains | 15 April 2027 | CC BY-NC-SA 4.0 (non-commercial, share-alike) | ŽFBiH and ŽRS |
| Bosnia and Herzegovina | [Brčko](https://github.com/to0ony/gtfs-brcko-district), made by a private person; [Livno](https://livnobus.com/gtfs/google-transit) | 61 and 8 trips | End of 2027, 5 February 2027 | Brčko: CC0 by the maker, not by the operators. Livno: nothing stated | Not worth asking for the map alone |
| Kosovo | [ShowMeBus](https://showmebus.com/google-transit/gtfs.zip) | Coaches of 47 companies, many to Germany and Switzerland, 696 trips | 23 March 2027 | Nothing stated | ShowMeBus |
| Kosovo | [Railway Trainkos](https://hoermalmeister.github.io/gtfs-rehost/trainkos/trainkos.zip), made by a private person | 6 trains | 15 April 2027 | CC BY-NC-SA 4.0 (non-commercial, share-alike) | Trainkos |
| Malta | None found in the catalogue, by Transitous or by searching | | | | Transport Malta, which has to run the national access point. Its site and the state's data portal refuse automated access, so a person has to look there |

## Worth asking first

1. JGSP Novi Sad and Srbijavoz: with both, Serbia would become a real country map.
2. Chișinău, through gtfs.ro: the same question already covers many Romanian cities.
3. Skopje and Sarajevo.

The text to send is in `licence-question.md`.
