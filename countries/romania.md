# Romania

How the data of Romania was put together, and what is missing. All addresses, licences and dates per file: `countries/sources/romania.json`; the numbers of the finished build: `country-data/romania/contents.json`. Sources read on 22 December 2026.

**Would the map be useful?** Yes for trains and about 30 cities. In the countryside it mostly shows the way to the next railway station, because country buses exist only for three counties.

## Build

`./build_alone.sh romania` (needs the downloaded files in `data/romania/raw/`). `MERGE_OPTIONS=--cleared-only` leaves out every file whose licence is not confirmed; without building anew, `built/trip-sources.bin` says for every trip which file it comes from.

## Sources

| What | Licence | Used |
|---|---|---|
| All railway companies, made from the official open timetable (data.gov.ro) by jbb.ghsq.de | OGL-ROU-1.0: free use, also commercial. Credit: "Conține informații publice în baza Licenței pentru Guvernare Deschisă v1.0". Stop positions ODbL, © OpenStreetMap contributors | yes |
| Galați | CC BY 4.0, stated by the maker | yes |
| Buzău county buses, made by a private person; many times between two stops are estimated there | MIT | yes |
| FlixBus | ODbL, as named by the French national access point | yes, the part in Romania and one stop beyond |
| 27 city and county files: Bucharest, Cluj, Iași, Timișoara, Brașov, Constanța, Craiova, Sibiu, Oradea, Arad, Brăila, Bistrița, Buzău, Vrancea county, Focșani, Satu Mare, Suceava, Botoșani, Zalău, Târgoviște, Tulcea, Reșița, Mediaș, Dej, Călărași, Râmnicu Sărat, Sinaia, Odorheiu Secuiesc | none stated at the source: **not cleared** | yes, marked |
| Ploiești | the address answers with a robot check | no |
| Galați minibuses and Danube ferry | the address blocks this kind of machine | no |

The community project Transitous names CC0 for Bucharest and Vrancea and CC BY-SA 4.0 for Cluj, Iași and Sibiu. That is second-hand and was not found with the publishers.

## Days

6 and 7 January are public holidays in Romania, school holidays last until about 10 January, and several files end around New Year. So there is no date that is normal everywhere. Each file stands with its own dates (`days` in the sources file); in the merged timetable they all run on 7, 8, 2 and 3 January 2027.

- **Trains: 14 to 17 January.** Where trains run every day this is the same as on 7, 8, 2 and 3 January.
- **Timișoara, Brașov, Suceava: 14 to 17 January**, because their files treat 7 January as a holiday.
- **Bucharest, Iași, Galați, Buzău city, Satu Mare, Râmnicu Sărat, Sinaia, Odorheiu Secuiesc: 17 to 20 December**, because their files end between 30 December and 7 January.
- All others: 7, 8, 2 and 3 January, whose number of trips is that of any normal week.

Times are Romanian time (`time_zone` Europe/Bucharest in `countries.json`), one hour ahead of Central European Time; nothing is converted. FlixBus publishes in UTC and was moved by two hours.

## Errors in the files, and what was done

- **Weekdays in the railway file are mirrored.** Most trains that do not run daily have Friday and Saturday, Thursday and Sunday, Monday and Wednesday interchanged. Found by comparing with another conversion of the same official data for the year 2025/26 (week of 9 November 2026, 2,065 trains with one clear partner): as stored 81.2% of the trains have the right week, mirrored 97.6%, mirrored except for eight patterns that are stored correctly 99.2%. That last rule is used (`weekdays` in the sources file). Without it, Saturdays would have more trains than weekdays. If the publisher repairs the file, the rule must go: compare the number of trains on a Thursday and a Saturday first.
- **Rides that take up to 24 hours to the next stop** in the files made with the TransitData program (Bistrița, Craiova, Brăila, Oradea and others): one wrong value per line. Rides of an hour or more that would be slower than walking are replaced by the distance at 20 km/h; the start time is kept. In Bistrița and Craiova this touches many trips, so times there are less certain.
- Trips that repeat another one of the same day are left out once (about 2,300, half of them in Bistrița).

## Gaps by region

- **Country buses are missing** everywhere except Vrancea county, Buzău county and the surroundings of Bistrița and Năsăud. Long-distance coaches: only FlixBus.
- **Cities without a file:** Ploiești, Pitești, Bacău, Baia Mare, Târgu Mureș, Alba Iulia, Râmnicu Vâlcea, Drobeta-Turnu Severin, Târgu Jiu, Hunedoara and Deva, Piatra Neamț, Slatina, Giurgiu, Alexandria, Slobozia, Vaslui, Sfântu Gheorghe, Miercurea Ciuc and smaller ones.
- **Satu Mare** has no weekend service in its file; whether buses run then is not known.
- **The Danube delta** has no ships except the town ferry of Tulcea.
