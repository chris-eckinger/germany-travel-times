# Comparisons with official timetables

Read on 23 December 2026. The map's single connections come from `connections.mjs`, which reads the published files with a search of its own; the page's engine is not used. All times are local. Days as in `countries.json`.

"Same train" means departure and arrival were compared as a pair. "Both times" means both stand in the table, but not proven to be the same train.

| Country | Trips | Source | Result |
|---|---|---|---|
| Belgium | Gent–Hasselt, Oostende–Eupen, Brussel–Dinant, Antwerpen–Charleroi, Mons–Tournai; Sunday Arlon–Namur, Kortrijk–Brugge; Liège–Aachen, Bruxelles–Köln, Liège–Maastricht | iRail (community service on SNCB data) | Same trains. Aachen arrives 1 minute apart. Antwerpen 22:33 (Eurostar 9398) missing, a known gap |
| Czechia | Praha–Ústí weekday and Sunday, Praha–Dresden, departures Praha–Brno and Praha–Ostrava | ČD tables from 13 December 2026 | Praha–Ústí: 45 same trains; 7 more departures are lost in the text of the PDF, their arrivals are there. Dresden: the Děčín times fit. Brno, Ostrava: departures only |
| Slovakia | Bratislava–Žilina, Žilina–Košice, Žilina–Poprad (Sunday), Košice–Prešov | ŽSR tables from 13 December 2026 | 112 connections, both times |
| Sweden | Göteborg–Malmö weekday and Sunday, Kalmar–Malmö Friday, Karlskrona–Kristianstad Saturday | Öresundståg tables from 13 December 2026 | 56 same trains. The others in the map belong to other operators and were not compared |
| Sweden | Stockholm: metro Slussen–Gullmarsplan, trains to Södertälje and from Ösmo (Sunday evening), buses from Norrtälje and Vaxholm (Sunday) | SL journey planner | Agree |
| Norway | Oslo–Bergen, Oslo–Trondheim, Lillehammer–Gjøvik (bus), Oslo metro, Voss–Sogndal, Bodø–Fauske; Sunday Kristiansand–Arendal (bus), Stavanger–Kristiansand; Friday night Trondheim–Steinkjer | Entur planner (same data as the map, so not independent) | Agree |
| Finland | All trains, weekday and Sunday | Digitraffic, the railway's own data | Long distance: all but 2 night trains on each day. Commuter trains: 1,001 of 1,011 and 780 of 785 |
| Estonia | Tallinn–Narva, Tallinn–Tartu and back; Sunday Tallinn–Viljandi, Tallinn–Tartu | Elron tables | Agree, except weekday and Friday Tallinn 14:43: Tartu 16:56 in the map, 17:07 in the table (Saturday and Sunday 17:07). Weekday arrivals in Tartu are otherwise up to 6 minutes later |
| Latvia | Valga–Riga and back on four days, Riga–Daugavpils 21:01, Riga–Liepāja 18:20 | Elron table Tallinn–Riga from 13 December 2026 | Agree. The direct Tallinn–Riga train (Tallinn 14:43–Riga 20:48, back Riga 07:45–Tallinn 13:35) is missing with Latvia alone; with Estonia also on it is there, once, at these times |
| Ireland | Dublin–Galway, –Waterford (Sunday), –Sligo, –Belfast both ways on three kinds of day, departures Dublin–Cork | Irish Rail tables (Cork: the older one) | Agree, Belfast 76 same trains. Cork Sunday: first train 08:25 in the map, 08:30 in the older table |
| Cyprus | Village lines 56, 59, 70, 81, 84, 85, 86 | Notices of the operator, valid from 26 and 28 December 2026 | Line 81 agrees. 56, 59, 70, 84, 85 and 86 differ: the map holds other, probably earlier, times |
| Iceland | none of our own | | The builder compared ten lines with straeto.is |

Not compared: buses in Belgium, Czechia, Slovakia, Finland, Estonia and Latvia; regional buses in Ireland; Swedish buses outside Stockholm; the main and intercity lines in Cyprus. Several operators refuse automated access (SNCB, TEC, HSL, ATD, Rīgas satiksme, Vivi, Intercity Buses Cyprus).
