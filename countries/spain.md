# Spain

State of 23 December 2026: everything is built, walks included, and joined with France and Portugal. Building again: `countries/iberia/build.sh` (first `prepare.sh`, once per machine).

Three versions come from one list (`countries/spain-feeds.json`): **cleared** (in `country-data/spain/`, may be published), **private** (also files whose terms allow calculating with them, but whose publication is not settled) and **complete** (every file; not calculated further until each licence is settled). Private and complete never go into this repository, nor anything calculated from them. The Canary Islands are left out on purpose, the Balearic Islands are in. For Ceuta and Melilla there is no timetable.

## What a map from cleared sources would show

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips, cleared | 64,992 | 65,453 | 41,048 | 33,609 |
| Trains, cleared | 7,089 | 7,130 | 5,085 | 5,077 |

- Nearly all trains (missing: Ouigo, iryo, the regional light railways that count as trains).
- **Good:** Basque Country (98–99 % of the trips at Bilbao, San Sebastian and Vitoria), trains everywhere, country buses of Catalonia and the Valencia region, city buses of Valencia and Málaga, Mallorca's country buses and trains.
- **Wrong or misleading:** Madrid (suburban trains only), Barcelona (no metro, no city buses, no trams), Seville, Granada, Zaragoza, Murcia, Palma, Pamplona, Oviedo, A Coruña, Valladolid (trains and little else), Metrovalencia.

## Sources in the cleared package (licences read at the source on 22 December 2026)

Addresses and checksums stand in the feed list. Changes made: several files merged, double trips removed, times that cannot be true repaired.

| File | Publisher | Region | Licence | Credit |
|---|---|---|---|---|
| renfe-ld | RENFE | all regions | CC BY 4.0 | Renfe Operadora |
| renfe-cercanias | RENFE | all regions | CC BY 4.0 | Renfe Operadora |
| metro-bilbao | Metro Bilbao | Basque Country | CC BY 4.0 | Metro Bilbao / Open Data Euskadi |
| euskotren | Euskotren | Basque Country | CC BY 4.0 | Euskotren / Open Data Euskadi |
| artxanda | Funicular de Artxanda | Basque Country | CC BY 4.0 | Funicular de Artxanda / Open Data Euskadi |
| fgc | Ferrocarrils de la Generalitat de Catalunya | Catalonia | CC BY 4.0 | Ferrocarrils de la Generalitat de Catalunya (FGC) |
| catalonia-interurban | Generalitat de Catalunya, Departament de Territori, Habitatge i Transició Ecològica | Catalonia | Open licence of Catalonia | Generalitat de Catalunya. Departament de Territori, Habitatge i Transició Ecològica (with the date of the last update) |
| bizkaibus | Bizkaibus | Basque Country | CC BY 4.0 | Bizkaibus / Open Data Euskadi |
| bilbobus | Bilbobus | Basque Country | CC BY 4.0 | Bilbobus / Open Data Euskadi |
| kbus | Kbus | Basque Country | CC BY 4.0 | Kbus / Open Data Euskadi |
| etxebarribus | EtxeBarriBus | Basque Country | CC BY 4.0 | EtxeBarriBus / Open Data Euskadi |
| bermibusa | Bermibusa | Basque Country | CC BY 4.0 | Bermibusa / Open Data Euskadi |
| erandiobusa | Ayuntamiento de Erandio | Basque Country | CC BY 4.0 | Ayuntamiento de Erandio / Open Data Euskadi |
| lejoanbusa | Ayuntamiento de Leioa | Basque Country | CC BY 4.0 | Ayuntamiento de Leioa / Open Data Euskadi |
| la-union | Autobuses La Unión | Basque Country | CC BY 4.0 | Autobuses La Unión / Open Data Euskadi |
| alavabus | Alavabus | Basque Country | CC BY 4.0 | Alavabus / Open Data Euskadi |
| tuvisa | TUVISA (Transportes Urbanos de Vitoria) | Basque Country | CC BY 4.0 | TUVISA (Transportes Urbanos de Vitoria) / Open Data Euskadi |
| dbus | Dbus (Donostiabus) | Basque Country | CC BY 4.0 | Dbus (Donostiabus) / Open Data Euskadi |
| irun | Auif Irunbus | Basque Country | CC BY 4.0 | Auif Irunbus / Open Data Euskadi |
| oiartzun | Xorrola | Basque Country | CC BY 4.0 | Xorrola / Open Data Euskadi |
| tolosaldea | Tolosaldea | Basque Country | CC BY 4.0 | Tolosaldea / Open Data Euskadi |
| zarautz | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| ekialdebus | Ekialdebus | Basque Country | CC BY 4.0 | Ekialdebus / Open Data Euskadi |
| goierrialdea | Goierrialdea | Basque Country | CC BY 4.0 | Goierrialdea / Open Data Euskadi |
| arrasate | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| hernani | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| eibar | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| guipuzcoana | La Guipuzcoana | Basque Country | CC BY 4.0 | La Guipuzcoana / Open Data Euskadi |
| onati | Ayuntamiento de Oñati | Basque Country | CC BY 4.0 | Ayuntamiento de Oñati / Open Data Euskadi |
| euskotren-bus | Euskotren | Basque Country | CC BY 4.0 | Euskotren / Open Data Euskadi |
| tbh | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| tolosa | Ayuntamiento de Tolosa | Basque Country | CC BY 4.0 | Ayuntamiento de Tolosa / Open Data Euskadi |
| renteria | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| lasarte | Lurraldebus | Basque Country | CC BY 4.0 | Lurraldebus / Open Data Euskadi |
| pesa | Transportes Pesa | Basque Country | CC BY 4.0 | Transportes Pesa / Open Data Euskadi |
| navarra | Gobierno de Navarra | Navarre | CC BY 4.0 |  |
| emt-malaga | Empresa Malagueña de Transportes (EMT Málaga) | Andalusia | CC BY 4.0 |  |
| emt-valencia | EMT Ayuntamiento Valencia | Valencia | CC BY 4.0 |  |
| gva | Generalitat Valenciana | Valencia | CC BY 4.0 |  |
| mallorca | TIB Transports de les Illes Balears - CTM Consorcio de Transportes de Mallorca | Balearic Islands | CC BY 4.0 |  |

- **Open licence of Catalonia** (https://administraciodigital.gencat.cat/ca/dades/dades-obertes/informacio-practica/llicencies/): reuse and derived works allowed. Duties: do not distort the meaning, name the source as above, state when the data was last updated (file of 21 December 2026).
- Renfe's own data portal states CC BY 4.0 for both files.
- Catalonia's file names some sole traders by their own names; they are called "local operator" here (`hide_personal_names`).

## Sources that are not cleared

- **nap** (national access point: the owner has to agree to the terms first (always up to date, liability)): ouigo, fgv-valencia, fgv-alicante, metro-malaga, metro-granada, metro-sevilla, tram-murcia, tram-zaragoza, fuenlabrada, catalonia, burundesa, pamplona, aragon, samar, la-veloz, albarracin, asturias, cantabria, galicia, coruna, rias-baixas, rodil, burgos, valladolid, arroyobus, soria, avila, salamanca, viagon, alvarez, ancebus, toledo, caceres, granada, tussam, cordoba, linares, baraza, andalusia, alicante, castellon, murcia, palma, ibiza, menorca, alsa
- **site-terms** (the legal notice of the operator or portal asks for written permission; read on 23 December 2026; iryo's site refuses to be read): iryo, los-reginas, vigo
- **none** (no terms stated): laguna, simancas, la-regional, zaratan, metrobus-valencia
- **crtm** (Madrid region: terms like those of the national access point): crtm-light-rail, crtm-urban, crtm-interurban
- **emt** (Madrid city buses: mere use counts as acceptance of the terms): emt-madrid
- **cc-by-sa-4.0** (share-alike): santiago

**The decisive sentence** in the terms of the national access point (https://nap.transportes.gob.es/licencia-datos) and of the Madrid region (https://www.crtm.es/licencia-de-uso) is a duty of whoever reuses the data:

> "Garantizar que la información mostrada en su sistema esté siempre actualizada."
> (To guarantee that the information shown in their system is always up to date.)

The same text allows added-value products: "las obras derivadas añadiendo valor pueden ofrecerse bajo licencias diferentes" (derived works that add value may be offered under different licences). It says nothing about dated products such as average travel times for named sample days. Read strictly, the duty covers "the information shown", so a fixed January 2027 table would fall short once the timetable changes. Read by its purpose, a clearly dated result may be fine. Only the publisher can settle this. The terms also make the reuser alone liable to third parties and point to the penalties in article 11 of Law 37/2007; courts in Madrid.

Question the owner could send to the access point:

> Buenos días: Preparamos un mapa web gratuito con tiempos medios de viaje en transporte público, calculados a partir de los horarios GTFS del Punto de Acceso Nacional. El mapa no muestra horarios, sino resultados calculados para cuatro días de muestra concretos (2, 3, 7 y 8 de enero de 2027), y la fecha de los datos aparece siempre indicada. ¿Es compatible este producto derivado y fechado con la obligación de "garantizar que la información mostrada en su sistema esté siempre actualizada", o tendríamos que actualizarlo con una frecuencia determinada? ¿Podemos además publicar el fichero de horarios fusionado del que proceden los cálculos? Muchas gracias.

(In short: is a dated, derived map compatible with the duty to stay up to date, how often would it need refreshing, and may the merged timetable be published too?)

**Calculating with them without publishing** (the `private_use` entries in the feed list): the terms of the national access point and of the Madrid region allow copying, changing and combining; the duty to be up to date concerns what is shown. CC BY-SA begins with sharing. So these are in the private version. The files without a stated licence are used privately only. EMT Madrid is left out (use counts as accepting the terms).

## What remains after a yes

1. Set `cleared` to true for that licence in `countries/spain-feeds.json`.
2. `countries/iberia/build.sh cleared` (both countries, the joinings included).
3. `countries/iberia/credits.py` for the page of sources; adapt the note in `countries.json`.
4. Checks: `checks/countries_lost.py france spain portugal`, the page.

If January 2027 is over by then: new timetables first, with new dates.

## Madrid's metro

The official file ended on 26 May 2026 and was withdrawn; the address now refuses access, and no newer official file was found on 22 December 2026. It is not used. So even the complete package shows Madrid without its metro: trips inside the city run by bus, suburban train or on foot and come out too slow, most of all across the centre and to the outer districts that only the metro serves.

## Dates

Thursday 7, Friday 8, Saturday 2 and Sunday 3 January 2027. 6 January is a holiday; schools start again on 7 or 8 January depending on the region.

- **Trains (Renfe):** `prep/check_closures.py` finds 0.00 % of the train calls missing on all four days. The file repeats its January pattern, so works that last all month would not show. By station, Friday 8 January has fewer trains than 15 January on the line Lleida–Picamoixons (La Plana-Picamoixons 24 of 48).
- **Catalonia's country buses:** 7 January is still a school holiday in their file (1,013 trips fewer than on the Thursdays after it), so Thursday 14 and Friday 15 January are taken (`first_dates`).
- **Buses:** each operator is looked at by itself. Where 7 January is thinner than a normal school day (under 95 %), a day from 12 to 14 January is taken instead.
- **From December, because the file ends with the year:** Valencia region on weekdays (22 December), Euskotren trains on weekdays (22 December: the January timetable has fewer trains), and the town buses of Arrasate, Bermeo, Eibar, Erandio, Etxebarri, Hernani, Barakaldo (Kbus), Leioa, Oiartzun, Tolosa, Errenteria, Zarautz, and two operators in Navarre.
- `feed_days.txt` in `timetable.zip` names the date for every operator and kind of day.

## Stations and change times

- 22,864 stations (cleared).
- Renfe's files name no platforms, so the numbers of the large stations stand in `countries.json` (`platform_counts`), counted from the platform and track numbers in OpenStreetMap (© OpenStreetMap contributors, ODbL; extract of December 2026) for all stations with 150 or more trains a day. Entered are those with at least 8: Chamartín 25, Puerta de Atocha 15, Barcelona-Sants 14, Sevilla-Santa Justa and Barcelona Estació de França 12, Atocha Cercanías and Zaragoza Delicias 10, Nuevos Ministerios, València Nord, Abando and Sant Vicenç de Calders 8. **Largest** (8 minutes from train to train): Chamartín, Sants. **Large** (7 minutes): the others.
- Weak spots: at Sevilla only the stopping points could be counted (no numbers); at Puerta de Atocha and Nuevos Ministerios the highest number was taken because some are missing. L'Hospitalet, Vilanova i la Geltrú and Gijón have high numbers in OpenStreetMap that probably belong to other lines or to sidings and were not entered. Córdoba, Santander and Alicante have too little there to count.
- Complete package only: Ouigo's own change times (20 to 30 minutes at Sevilla and Sants) are ignored, because they would hold for every train there. iryo writes some names without the hyphen ("Barcelona Sants"), so its stations stand beside Renfe's and are linked on foot.
- Atocha is two stations in the file (long distance, suburban), linked on foot.
- Lines like C1 or R2 are suburban trains, but are not called S, so the S-Bahn rule does not apply.

## Gaps

Expired or without a file: city buses of Zaragoza (last trips 5 October 2026), Santander, Segovia, Ourense, Huesca, Badajoz, Ciudad Real, Fuengirola, Dos Hermanas, Terrassa; country buses in most of Castile and León, Castile-La Mancha, Extremadura, Murcia, La Rioja; Baleària's ferries (March 2025), so **no ship to the Balearic Islands, Morocco, Italy or Great Britain**. City buses of Gijón and three files of La Rioja are only behind a login of the national access point. Long-distance coaches are not in the cleared package.

Some publishers list trips without any stop time; they cannot be used: Bilbobus 616, Renfe Cercanías 460, Catalonia 48, Palma 26, Vigo 12.

## Repairs

What is left of a trip after a ride of over 12 hours starts on its own day again.

Counted in the table `repairs` of the build. In the cleared package: 673 trips cut in two at a ride faster than any bus (660 of them in Catalonia's file, mostly wrong minutes or positions), 32 cut at a ride of over 12 hours, 10 left out as too fast throughout.

389 trips of Catalan country buses have a time only every few stops and repeat it at the stops between, so a passenger would cross a town in no time. The minutes are shared out by distance (`prep/spread_times.py`); the published times that begin a new minute stay. They are ordinary buses, so they are not closed like on-demand trips. This is done before trips are cut, since the repeated times had caused some of the cuts. `checks/wrong_stations_live.py country-data/spain/built`: open and unexplained 0. Station numbers did not change.

**Trains that stand in both of Renfe's files.** The long-distance file forbids getting on or off at many suburban stops of trains that are open there in the suburban file. Only the long-distance copy had been kept, so 1,145 trains lost boardings or arrivals (Barcelona-Figueres, València-Castelló, Zaragoza, Reus, Tortosa). Up to commit f6699ba this was wrong. Now `prep/drop_double_trips.py` opens a stop at the kept train when either copy does (2,377 stops), and keeps 87 trips that have a stop the other copy lacks.

**The Friday of three Basque companies** (Ekialdebus, Goierrialdea, Tolosa Buruntzaldea) held the weekend's timetable on top of that of Monday to Friday: 289, 113 and 92 trips between 6 and 22 h are taken out (`friday_holds_weekend`), namely those that the weekend has to the minute and Monday to Thursday does not. Night buses of Friday evening stay. For Ekialdebus the company's timetable pages support this (BI02: one timetable Monday to Friday; BI03: only Saturdays, Sundays and holidays). For the other two the companies' pages could not be read; there the finding rests on the file alone.

Left as they are, because they change no travel time: EMT València lists lines 62, 73 and 98 twice on 7 January, once for the old and once for the new version of the route, and some Catalan lines and Bilbobus 22 have similar doubles. They only make the number of departures look higher.

**Segart (Valencia region), looked at and left:** lines L375a and L375b call at "Pl. Castell (a demanda)" on request only. The stop is in the right place (the village lies at 39.683, -0.374, and the line's name says "Segart y Sot de Ferrer a demanda"). Its time is not: the file gives one minute for 3.7 km from the stop before, as if the bus had not turned off. Segart therefore looks a few minutes too near. Without the call the village would have no bus at all.

## Checked

- Four days: packed files, full tables and database agree (`prep/verify_outputs.py`; its lines on the German ticket and on straight-line footpaths do not apply here).
- Random trips looked up in the publishers' own files with a separate small script: all 264 trips from 18 files of the cleared package were found, ride by ride, with the same minutes (before the minutes of the 389 Catalan trips were shared out).
- Joining with France and Portugal (cleared and private): no ride inside a country lost or slower; the joined timetable equals one put together independently, ride by ride, on all four days (with Germany and France); no walk in a link is shorter than the straight line. The trains Paris/Lyon/Marseille to Barcelona and Madrid are there once each.
- Trains that stand in both countries' files count once. `checks/countries_doubles.py` still names one pair a day between Figueres and Barcelona: the AVE from Marseille (11:36) and Avant 08316 (11:30). They are two trains: Renfe's own file lists the Avant under its own number with other times.
- Madrid's main hall and its commuter station stay two stations, each with its own change times.
- Page, laptop and phone size: all checks passed; every tile has the values of the native program.
- **Not checked:** an official planner.

## Lines that do not run on 7 January

The day for Monday to Thursday is Thursday 7 January 2027, for Friday 8 January. `other_days` in `countries/spain-feeds.json` names lines without service there that run on another ordinary day; their trips of that day are added. The build log says for each how many, and when an entry is no longer needed.

- **To be replaced as soon as Renfe has January: Madrid / Calatayud / Móra la Nova - Zaragoza (old line).** Renfe publishes January line by line. The file of 22 December ended this line and Madrid-Soria on 6 January; the file of 23 December has Madrid-Soria. Until the other follows, 28 trips of Tuesday 5 January stand in on Monday to Thursday and on Friday.
- Cáceres - Valencia de Alcántara runs Wednesday, Friday and Sunday: the Wednesday trips (2) count.
- The rule: a line counts from its nearest ordinary day when it runs by a fixed timetable, open to everybody, on at least three days a week, one of them Monday to Thursday, at least twice within 14 days of ours, never from 21 December to 6 January. By it: Girona - Vallter 2000 (2 trips) and line E1 to the cemetery of Vitoria (2). Market-day lines with one or two days a week are out again, and Uzquita - Tafalla in Navarre, which the file has only until December. All files were searched for places more than 300 m from any stop served on the weekday; besides these, only the Catalan on-request line L1890 is left, whose 48 stops all carry the same minute.
- **Lines that end in the file on 31 December although no end is announced** keep their trips of 17 to 20 December, on all four kinds of day: lines 6 and 60 of EMT València (the company's Christmas plan names line 6 until 6 January) and the Vallvidrera funicular of FGC (nothing found about a closure). To be taken out when a newer file has them; the company was not asked.
- Looked at and left out: Bizkaibus A3538 (pauses from 23 December to 20 January) and Girona airport - Lloret de Mar L1891 (ends on 31 December). The other lines at their stops go on.
- Left out on purpose, no service from Monday to Thursday: Zafra - Huelva (Friday to Sunday; Fregenal de la Sierra, Cumbres Mayores), and 43 stops more than 3 km from any other, mostly Friday, Saturday or on-demand lines in Catalonia and the Valencia region, ski and hiking buses, the station at the Cheste race track.
- Renfe's new file lets the 8:00 from Madrid to Soria reach Alcalá in one minute; that one stop is left out (`leave_out_calls`).
- Vigo - Porto stands in Renfe's file (CC BY 4.0) only up to 31 December. Look again in January: then these trains need no permission from CP.
- The metro of Valencia is missing: its licence is not cleared (national access point). Torrent therefore looks empty.
- **Station numbers:** the 22,819 stations of 5727bc9 keep their numbers (`countries/spain-station-ids.txt`), 45 new ones follow at the end.

## Walks

- Since 23 December 2026 farther stops and changes on foot are chosen by line (`walking/walks_by_line.sh` of the shared walking tools, commit b704f7d, not yet on this branch): 5,990,129 walks became 6,434,707, footpaths between stops 97,252 became 193,942 (counted from both ends). Every earlier walk is still there with the same time. Size 27.6 → 28.9 MB.
- Built on the days of 7db933c with `--search-nodes 5000`: many Spanish tiles lie far from any stop, and with the default of 100,000 the run was stopped unfinished after 19 minutes; with 5,000 the whole run took 13 minutes. The option decides only which of two searches finds a list.
- Checks: an independent search repeated 20 random tiles (106 walks) and the footpaths of 20 stations (213) without a difference; it passed over 164 tiles it cannot judge, most because their list reaches beyond 4 km. No walk is faster than the straight line. From Barcelona, Madrid and Morella, both directions, weekday: no tile slower than with the earlier walks.
- Second build the same day, with the 26 stops that got service (next section): 6,437,960 walks, 193,948 footpaths, 28.9 MB. The new stops, some with two trips a day, had pushed 109,905 walks to better stops out of the lists of the three nearest; `walking/keep_earlier_walks.py` puts them back. After it, compared with 5727bc9 on a weekday: from Almazán no tile slower; from Barcelona and Madrid 1,868 and 1,903 tiles slower by at most 1.3 minutes, the largest near Zaragoza, where trains were added. The cause was found afterwards: three suburban trains near Zaragoza and Guadalajara had lost their boardings (see Repairs).
- Third build (Catalonia's ordinary Thursday, the repairs above): 6,439,703 walks, 195,342 footpaths. No walk of 5727bc9 is missing or has another time. Compared with 5727bc9 on a weekday, from Barcelona, Madrid and Zaragoza: outside Catalonia no tile is slower. In Catalonia 2,000 to 2,800 tiles are, the most (up to 170 minutes) in the high Pyrenees, where two ski buses run only in the holidays and at weekends; the rest follows from the change of day and was not looked at one by one. To these cities: the same, and to Barcelona also 259 tiles just across the border in Aragon, by up to 8.6 minutes, not traced. The independent search (20 tiles with 171 walks, 20 stations with 230 footpaths, no difference) and the comparison with Barcelona ran on the build just before this one, which differs in six bus trips and in the order of the station numbers.
- **Fourth build, with the missing stops** (`walking/missing_stops.sh` of commit fdf60f4, 10 rounds, not yet in this folder): 8,088,942 walks, 195,342 footpaths, 33 MB; not thinned. Residents in tiles that are 10 minutes or more too slow (mean of the day, 12 places that chose nothing, both directions): 1,986,000 before, 59,000 after for an average place; 7,688,000 before, 717,000 after for at least one place (45.3 million residents, counted once, with the corrected count of be81b50a; the stops themselves were chosen with the earlier count, which weighted split tiles twice). All 6,434,707 walks of the live version are in it with the same time.
- Compared with the live version (8d2cfcd), both without the link to France, weekday, from and to Barcelona, Madrid, Zaragoza and València: outside Catalonia 8 tiles are slower, by at most 3.8 minutes. In Catalonia 800 to 1,300 tiles are, by up to 70 minutes, mostly around Solsona and Berga: on ordinary Thursdays line L0696 does not call at Ogern and Bassella, and L0579 has no trip at 17:20. `prep/check_update.py` of commit 874668f: nothing to look at.
- The link with France in this folder is the live one. It is made anew together with France's new version; the numbers of the live stations are unchanged.
- Tiles: 660,540 large and 920,598 small. Walks that led over the sea are left out. 5,007 tiles with about 182,600 residents have no walk to a stop because of that, mostly Ceuta, Melilla and islands without a timetable.
- Spain and Portugal: no trip crosses the border in either version, only walks. The trains Vigo–Porto and Lisbon's connections need a yes for CP's file.
- The link with France is in `country-data/spain/link-france`, made with the French files of commit 651ae42 with those of 0732822 copied over. It holds times of both countries, so it is offered under ODbL 1.0 like the French timetable.

## Publishing, in this order

1. France first, from its own branch (its entry in `countries.json`, `country-data/france` with `set-paris-lyon`).
2. From this branch: `country-data/spain`, the entry "spain" in `countries.json` (after "france"), `countries/iberia/licences-spain.txt` into the site folder. Not the entry "portugal" yet.
3. `package_countries.py` with France and Spain. It repairs France's outline by itself; `countries/iberia/valid_outline.py` is only needed for joining again.
4. `checks/countries_lost.py france spain`, `checks/site/slower_tiles.js france,spain 41.3790 2.1400 43.6112 1.4537 48.8443 2.3730 50.1069 8.6621`, `checks/site/site_check.js quick`, `checks/site/country_check.js spain`. The last one passed at both sizes on the published site with France and Spain added.

If the French stations, days or tiles change again, the link has to be made again: `countries/iberia/build.sh cleared joining walking`.
- The walking tables are a derived database of OpenStreetMap, offered under the ODbL 1.0.
- Building the timetable again can swap the numbers of a few stations at the same spot (Herrera, Puigcerdà). Build the links again afterwards.
