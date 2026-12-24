# Comparisons with official timetables

Read on 23 December 2026. The map's single connections come from `connections.mjs`, which reads the published files with a search of its own; the page's engine is not used. All times are local. Days as in `countries.json`.

"Same train" means departure and arrival were compared as a pair. "Both times" means both stand in the table, but not proven to be the same train.

| Country | Trips | Source | Result |
|---|---|---|---|
| Belgium | Gent–Hasselt, Oostende–Eupen, Brussel–Dinant, Antwerpen–Charleroi, Mons–Tournai; Sunday Arlon–Namur, Kortrijk–Brugge; Liège–Aachen, Bruxelles–Köln, Liège–Maastricht | iRail (community service on SNCB data) | Same trains. Aachen arrives 1 minute apart. Antwerpen 22:33 (Eurostar 9398) missing, a known gap |
| Czechia | Praha–Ústí weekday and Sunday, Praha–Dresden, departures Praha–Brno and Praha–Ostrava | ČD tables from 13 December 2026 | Praha–Ústí: 45 same trains; 7 more departures are lost in the text of the PDF, their arrivals are there. Dresden: the Děčín times fit. Brno, Ostrava: departures only |
| Czechia, country buses | Suchdol nad Lužnicí–Příbraz, Křemže–Brloh, Štěpánov-Moravská Huzová–Lužice both ways, weekday | Line tables 340350, 330525 (South Bohemia) and 890329 (Olomouc region) from 13 December 2026 | All 33 trips agree to the minute |
| Slovakia | Bratislava–Žilina, Žilina–Košice, Žilina–Poprad (Sunday), Košice–Prešov | ŽSR tables from 13 December 2026 | 112 connections, both times |
| Sweden | Göteborg–Malmö weekday and Sunday, Kalmar–Malmö Friday, Karlskrona–Kristianstad Saturday | Öresundståg tables from 13 December 2026 | 56 same trains. The others in the map belong to other operators and were not compared |
| Sweden | Stockholm: metro Slussen–Gullmarsplan, trains to Södertälje and from Ösmo (Sunday evening), buses from Norrtälje and Vaxholm (Sunday) | SL journey planner | Agree |
| Norway | Oslo–Bergen, Oslo–Trondheim, Lillehammer–Gjøvik (bus), Oslo metro, Voss–Sogndal, Bodø–Fauske; Sunday Kristiansand–Arendal (bus), Stavanger–Kristiansand; Friday night Trondheim–Steinkjer | Entur planner (same data as the map, so not independent) | Agree |
| Finland | All trains, weekday and Sunday | Digitraffic, the railway's own data | Long distance: all but 2 night trains on each day. Commuter trains: 1,001 of 1,011 and 780 of 785 |
| Finland, country buses | Iisalmi–Vieremä and Riihimäki–Loppi both ways, Oulu–Vaala, Oulu–Kuusamo | Operators' and authorities' tables for winter 2026/27 | Iisalmi–Vieremä agrees. Riihimäki–Loppi agrees but for small differences around 13:15. Missing: Kuusamo 04:30, Kajaani 06:00 and Utajärvi 14:20 to Oulu. Their calendars end on 31 December in the national file. Of 10,195 weekday trips with such an end, 89 have no counterpart in the map |
| Estonia | Tallinn–Narva, Tallinn–Tartu and back; Sunday Tallinn–Viljandi, Tallinn–Tartu | Elron tables | Agree, except weekday and Friday Tallinn 14:43: Tartu 16:56 in the map, 17:07 in the table (Saturday and Sunday 17:07). Weekday arrivals in Tartu are otherwise up to 6 minutes later |
| Latvia | Valga–Riga and back on four days, Riga–Daugavpils 21:01, Riga–Liepāja 18:20 | Elron table Tallinn–Riga from 13 December 2026 | Agree. The direct Tallinn–Riga train (Tallinn 14:43–Riga 20:48, back Riga 07:45–Tallinn 13:35) is missing with Latvia alone; with Estonia also on it is there, once, at these times |
| Ireland | Dublin–Galway, –Waterford (Sunday), –Sligo, –Belfast both ways on three kinds of day, departures Dublin–Cork | Irish Rail tables (Cork: the older one) | Agree, Belfast 76 same trains. Cork Sunday: first train 08:25 in the map, 08:30 in the older table |
| Lithuania | Vilnius–Kaunas, weekday and Sunday | Announcement of LTG Link for 13 December 2026 (departures at :50 every hour) | Does not agree: the national file holds the train timetable of 23 May 2026 only. Buses not compared |
| South Tyrol and Trentino | Trains Trento–Bolzano–Brenner both ways, weekday and Sunday; buses 120 Salorno–Laives and 110 Bolzano–Laives, weekday | südtirolmobil tables 100, 110, 120 from 13 December 2026 | Agree. Departures 1 minute apart on bus 110 at Bolzano station |
| Cyprus | Village lines 56, 59, 70, 81, 84, 85, 86 | Notices of the operator, valid from 26 and 28 December 2026 | Line 81 agrees. 56, 59, 70, 84, 85 and 86 differ: the map holds other, probably earlier, times |
| Iceland | none of our own | | The builder compared ten lines with straeto.is |

Not compared: buses in Belgium, Slovakia, Estonia and Latvia; regional buses in Ireland; Swedish buses outside Stockholm; the main and intercity lines in Cyprus. Several operators refuse automated access (SNCB, TEC, HSL, ATD, Rīgas satiksme, Vivi, Intercity Buses Cyprus).

## Files that change around New Year (23 December 2026)

Trips of a December weekday against the sample day in January, then against the published map (`feedcheck.py`, `inmap.mjs`, `dethin.py`).

| Country | Result |
|---|---|
| Luxembourg | TICE (928 trips) has no trips Monday to Friday in January; missing on the map |
| Denmark | Ærøfærgerne (40), island bus 790 (33) and Samsø Rederi (21) end around New Year; missing on weekdays |
| Sweden | Blekinge archipelago boats (63) end 31 December |
| Germany, whole operators | 27 fall by more than half; the fill day replaces them |
| Germany, single lines | 76 lines keep a few trips, so the fill day does not help: 4,002 trips become 1,155, of which 724 of the 4,002 have no replacement. Example Unna–Kamen Markt: 63 direct trips on 22 December, 4 on the map |
| Trento–Malè railway | Trento to Cles agrees with the operator's table valid from 10 September 2026, 18 of 18 departures |
| Others | Single trips only, or compared with the holiday week only (Belgium, Netherlands, Ireland) |
| Cyprus | All seven files: no line shrinks between 7 and 21 January; every weekday trip of the six large ones is on the map |
| Finland, long-distance coaches | Of 13 lines thinner than on 23 December, 30 of 282 trips have no replacement (OnniBus OB2, OB3, OB5, OB9, OB54, Helsinki 349BK); possibly holiday extras |

## Great Britain (weekday 7 January 2027 unless stated; operators' timetables from 13 December 2026)

| Trips | Official source | Result |
|---|---|---|
| Plymouth–Penzance | GWR, K1 | weekday 31 of 31 trains, Sunday 23 of 23 (one a minute apart) |
| Liskeard–Looe | GWR, K2 | 13 of 13; no Sunday trains, as published |
| Shrewsbury–Aberystwyth | Transport for Wales, Cambrian | all but the last: Machynlleth 23:03 to Aberystwyth is missing (weekday), a bus at 23:15 is there, probably works |
| Shrewsbury–Llandrindod–Swansea | Transport for Wales, Heart of Wales | weekday and Sunday, all direct trains |
| Llandudno Junction–Blaenau Ffestiniog | Transport for Wales | weekday 6 of 6, Sunday 4 of 4 |
| Aberdeen–Lerwick | NorthLink, 2027 page | all four kinds of day; departure 30 minutes earlier, which is the end of check-in |
| Wales and Scotland, all buses and ferries | regional bus files | every trip is on the map (18,764 and 43,234) |
| Night trains Aberdeen and Fort William to London | operator's description | not whole: the through coaches end in Edinburgh |
| Holyhead–Dublin | Stena Line's check-in rule (40 minutes) | the map changes from train to ship in 5 minutes |

| Victoria line, Brixton–Walthamstow Central | Transport for London, open timetable | Mon–Thu 500 on the map, 499 published; Saturday 493 of 493; Sunday 405 and 402 (three after midnight) |

Not compared: ScotRail and LNER (both refuse automated access), CalMac, bus lines against printed timetables.

## France (weekday 7 January 2027)

| Trips | Source | Result |
|---|---|---|
| Trenitalia Paris–Lyon–Marseille and Paris–Modane | the operator's open file, times in UTC | 18 trains; the times looked at are on the French clock |
| All trains and coaches of SNCF's file | the open file | 10,859 of 10,859 on the map; no line thinner than on 21 January |
| Paris–Nice, Strasbourg–Colmar, Nice–Tende | none, plausibility only | plausible |

Not compared: Trenitalia France and the regional rail sheets (both refuse automated access).
`connections.mjs` does not load the additional set of Paris and Lyon; inside Paris only the page itself can be tested.

## Borders, night trains and Spain (weekday, plausibility only)

No official timetable open to automated access was found for these, so nothing here is confirmed by one.

| Trips | Result |
|---|---|
| Strasbourg–Kehl, Lille–Brussels, Kortrijk and Tournai | plausible |
| Night trains Paris–Nice, Paris–Gap, Paris–Toulouse, Paris–Bayonne | on the map, plausible |
| Mende–Florac, Guéret–Aubusson, Guéret–Limoges | plausible |
| Oslo–Stockholm, Oslo–Göteborg, Göteborg–Copenhagen, Copenhagen–Hamburg, Narvik–Kiruna | plausible |
| Madrid–Barcelona, –Valencia, –Sevilla, –Toledo; Barcelona–Perpignan–Paris | plausible; Renfe and SNCF only, no Iryo or Ouigo in Spain |
| Barcelona–Olot, Barcelona–Berga, Figueres–Cadaqués, La Seu d'Urgell–Barcelona | plausible |
| Santiago–Fisterra | no bus on the map |
| Spain alone against Germany, France and Spain together, six pairs of places in Spain | no connection later with France than without |
| Friday and Sunday, six pairs each in France and Spain | plausible; Mende–Florac has no bus on Sunday |
| Le Mans, 2,551 trips Mon–Thu and 4,357 on Friday | explained: 1,794 of the Friday trips are the evening buses "Flex Soir" |

## Romania (published timetables of 24 December 2026)

Source: the printed timetable book of the Romanian railway for 13 December 2026 to 11 December 2027 (312 pages, made on 6 November 2026), and the website of the company Softrans. The planner of the railway asks for a robot check and was not used. The scripts are in `romania/`.

| Compared | Result |
|---|---|
| Times, all 1,807 trips Monday to Thursday (a window of 25 hours) | 1,484 have at least 95% of their stations in the book to the minute, 187 at least 80%; the others are mostly a few minutes off, see the next line |
| Oltenița line and Bârlad–Galați (Transferoviar) | whole lines 3 to 36 minutes unlike the book; the source file has newer times than the book, probably a revision |
| Softrans București–Brașov 08:22–10:57, București–Craiova 08:30–11:55 | the same on the company's website |
| Clock | right |
| **Kind of day** | **wrong for trains that do not run Monday to Friday or daily.** The source file has every weekday two days early. The repair mirrors the week (Mon and Wed, Thu and Sun, Fri and Sat change places) instead of moving it by two days. Both give the same for Monday to Friday, not for the rest |
| Example | Arad 06:07–Brad 10:57 and Brad 14:20–Arad 19:05: the book says not on Saturdays; the map has them on Saturday and not on Sunday |
| How many | about 110 train numbers have Saturday and Sunday exchanged; 159 of 361 that are not daily differ from the source moved by two days, a few of these through dates stored correctly |
| Ferotrafic-TFI | missing on purpose, 20 trips on 7 January |

## Days of the week against official timetables, 24 December 2026

Every trip or a whole set of official tables, on Thursday, Friday, Saturday and Sunday. Scripts: `independent-tests/official-days/`.

| Country | Official source | Compared | Result |
|---|---|---|---|
| Czechia, buses | national JDF file, 23 Dec 2026 | all trips; about 120,000 of the map's weekday trips confirmed | days right; 0.01 to 0.4 % found only on another day, mostly other versions of a line. Prague and Brno come from other files and are not confirmed by this one |
| Czechia, trains | yearly file JR2027 of the railway administration (without later changes) | 6,400 to 8,800 trains a day | of the trains with four or more stops 98.8 to 99.5 % found on the right day; rare patterns (Friday only, Sunday only, Monday to Thursday) all found |
| Slovakia, trains | line tables of the railway, valid from 13 Dec 2026 | about 2,200 table columns with their day notes | no day fault found; notes on lines 180, 190 and 191 could not be read by program |
| Latvia, trains | tables of the operator from 13 Dec 2026 | 357 columns | days right; missing: Riga–Tallinn trains 711 and 712 |
| Estonia, trains | tables of the operator | about 230 columns | days right; one train (Keila 17:40 to Tallinn) is missing on Sunday, as in the national register |
| Iceland, country lines | operator's PDFs of 17 Dec 2026, 11 lines | 266 columns, 8 with rare day marks | 259 equal, all 8 rare marks right; the other 7 belong to a timetable that ends on 1 or 3 January |

Not compared: Slovenia (railway and the Ljubljana bus station refuse programs), Lithuania (operator's site refuses), Spain (no current official tables found), Cyprus beyond the village lines, Slovak city transport.

The map's Saturday and Sunday in Slovakia are 2 and 3 January, inside the Christmas holidays. Trains marked "not 24 December to 5 January" are therefore missing: 7 on Saturday, 13 on Sunday, against 9 and 10 January.

## Romania again, after the repair of the days (commit 4994dfd, trains of 14 to 17 January 2027)

Of 71 trains with usable day notes in the printed book, 60 are right on all four kinds of day. Arad 06:07–Brad 10:57 and Brad 14:20–Arad 19:05 now run on Friday and Sunday, not on Saturday, as in the book. Left over are single trains: 4538 (Războieni 21:11–Târgu Mureș 22:31) runs Saturday and Sunday on the map, Friday and Saturday in the book; 2447 and 9479 are one night off (medium sure); 6442, 9119, 18756 and 1781 differ; 2010, 2092, 11196 and 11198 are daily on the map, not in the book.

## Four Czech bus lines missing on the map

| Line | Result |
|---|---|
| 411600 Cheb–Mariánské Lázně, 411601 Cheb–Aš | ended on 9 June 2024 (operator's page); right to leave out |
| 320925 České Budějovice–Lipno | runs in summer only; right to leave out |
| 445043 Plzeň, city line 43 | 16 trips on working days in the register from 1 January 2027; most likely a real, small gap |

## Thursday, Friday, Saturday and Sunday in five more countries, 24 December 2026

| Country | Official source | Compared | Result |
|---|---|---|---|
| Finland, trains | open interface of the railway | all trains, about 1,000 to 1,250 a day | all official trains that carry passengers found; night trains are cut at midnight by the test. On Friday 12 to 14 trains too many: Helsinki 05:51, 06:51, 07:51–Riihimäki, Riihimäki 05:55, 06:55, 07:55–Helsinki, Kouvola 08:20–Helsinki, Helsinki 08:22–Hanko, airport ring at 02:06 to 03:48. The national file says "Fridays from 25 December", probably holiday trains |
| Netherlands, trains | official IFF file | all trains, 4,800 to 6,400 a day | about 96 % equal; the rest are stretches in Germany and Belgium, not looked at with those countries switched on. No day fault |
| Denmark, trains | printed tables of DSB | daytime columns the program could read, about 1,000 on Friday | Intercity 232 of 233 on Friday, 187 of 189 on Saturday; other tables 91 to 100 % on Friday, 86 to 98 % on Saturday. No day fault seen; differences mostly look like works in January |
| Belgium, buses and trams of De Lijn | operator's export of 16 Nov 2026 (another channel, but the same operator) | trips whose validity covers the day: 2,922 on Friday, 1,947 on Saturday | Friday 2,882 equal, 39 mostly, 1 missing; Saturday 1,784 equal, 96 mostly, 67 not. On Saturday and Sunday some lines in Limburg are a few minutes to half an hour off the older export, probably newer times on the map |
| France, coaches | leaflets: Nanteuil–Meaux, Vire-sur-Lot–Cahors (891), Billom–Clermont-Ferrand (P23) | Meaux: 83 trips on Friday, 34 on Saturday, 31 on Sunday; the other two by eye, 20 on Friday, 11 on Saturday | all found on the right days; near Meaux the map has a few trips more, not looked into |

Not compared: French trains, Belgian trains, buses in Wallonia and Brussels (the sites refuse programs or offer nothing readable).

Denmark: the map's days lie in the works on the line to Nykøbing Falster (buses instead of trains from Vordingborg until 31 January 2027). Falster looks farther away than in a normal month.
