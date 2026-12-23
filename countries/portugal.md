# Portugal

State of 23 December 2026: everything is built, walks included, and joined with Spain. Building again: `countries/iberia/build.sh`. The three versions (cleared, private, complete) and the steps after a yes are explained in `spain.md`. Azores and Madeira are left out on purpose. All times are on Germany's clock, one hour later than in Portugal.

## What a map from cleared sources would show

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips, cleared | 12,288 | 12,269 | 6,579 | 5,583 |
| Trips, complete | 72,823 | 72,802 | 36,225 | 30,862 |
| Trains, cleared | 0 | 0 | 0 | 0 |
| Trains, complete | 1,521 | 1,523 | 1,005 | 989 |

17 % of the trips and **no train at all**: Lisbon's metro, Porto's city buses and the buses of the Minho. Such a map would not be useful. The key is a licence from CP (trains); after that Carris, Carris Metropolitana, Metro do Porto and the regional buses around Porto (UNIR).

## Sources in the cleared package (licences read at the source on 22 December 2026)

| File | Publisher | Region | Licence | Credit |
|---|---|---|---|---|
| metro-lisboa | Metropolitano de Lisboa | Lisbon | CC BY 4.0 | Metropolitano de Lisboa |
| stcp | STCP - Sociedade de Transportes Coletivos do Porto | Porto | CC0 | STCP - Sociedade de Transportes Coletivos do Porto |
| ave | CIM Ave | Minho | CC BY 4.0 | CIM Ave |
| barcelos | CM Barcelos | Minho | CC BY 4.0 | CM Barcelos |
| cavado-1 | CIM Cávado | Minho | CC BY 4.0 | CIM Cávado |
| cavado-2 | CIM Cávado | Minho | CC BY 4.0 | CIM Cávado |
| famalicao | CM Vila Nova de Famalicão | Minho | CC BY 4.0 | CM Vila Nova de Famalicão |
| guimaraes | CM Guimarães | Minho | CC BY 4.0 | CM Guimarães |

## Sources that are not cleared

- **none** (no licence stated by the operator): cp, fertagus, mts, metro-porto, transtejo, carris, setubal, carris-metropolitana, cascais, barreiro, unir-xerbus, unir-vianorbus, unir-beira-douro, unir-nex, unir-porto-mobilidade, tamega-transdev, tamega-expressdiagram, tamega-rota-da-razao, tamega-etapas-remotas, alto-tamega, braga, aveiro, coimbra, coimbra-region, medio-tejo, autna, algarve, lagos, portimao, silves, olhao, albufeira, faro, tavira
- **odbl** (share-alike): metro-mondego, metrobus-porto

- Carris Metropolitana: the state portal says "not specified". Coimbra and Braga: likewise. Metro do Porto: the city's portal leaves the licence empty. CP, Fertagus, Carris and the others: no licence found with the file.
- Metro Mondego: the state portal has CC BY 4.0 for an older file (December 2025); the current copy comes from elsewhere.
- The private version adds only Metro Mondego and metroBus Porto (the duties of the ODbL begin with public use). For every train the licence is unclear, so nothing is calculated with them before the operators answer.
- Aveiro's file lists one trip without stop times.
- Rede Expressos: a public copy exists, but was obtained by getting past the site's protection. Not used.

## Dates

Thursday 7, Friday 8, Saturday 2 and Sunday 3 January 2027. CP and Fertagus: 0.00 % of the train calls missing on all four days. Files that end on 31 December, so December days stand in: Metro de Lisboa, Metro do Porto, STCP, Coimbra city, Ave, Barcelos, Cávado, Famalicão, Guimarães, Alto Tâmega. Carris Metropolitana has a quarter fewer trips on 7 January than on 22 December. `feed_days.txt` in `timetable.zip` names every date.

## Stations, gaps, checks

- 7,380 stations (cleared), 40,014 with 465 for trains (complete). CP's file names no platforms; the numbers of the large stations stand in `countries.json` (`platform_counts`), counted from OpenStreetMap (© OpenStreetMap contributors, ODbL): Porto Campanhã 16, Coimbra-B 9, Lisboa Oriente 8. All three are "large" (7 minutes from train to train), none is among the largest. The other stations with 150 or more trains have fewer than 8. This matters only for the complete package: the cleared one has no trains.
- **Gaps:** long-distance coaches, most of the Alentejo (Évora, Beja), Viseu, Guarda, Castelo Branco, Leiria and the Oeste, Bragança, Vila Real.
- Packed files, full tables and database agree for both packages. All 144 random trips from 12 files, trains included, were found with the same minutes in the publishers' files. Joining with Spain and the page (laptop and phone size): all checks passed. Not checked: an official planner. The walking tables are offered under the ODbL 1.0.
