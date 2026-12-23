# Slovakia

**State on 22 December 2026: finished, all licences cleared.** Trains in the whole country, city transport in Bratislava and Prešov, one Danube ferry. **No regional buses and no buses in any other town.**

## Is this map useful?

Yes for journeys between places on the railway, and in Bratislava and Prešov. No as a picture of all public transport: elsewhere, times are upper limits, because the bus to the station is missing and is walked instead. The page has to say so. The tables below show how many people this concerns.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trains from | 7 Jan 2027 | 8 Jan | 2 Jan | 3 Jan |
| Bratislava from | 14 Jan | 8 Jan | 2 Jan | 3 Jan |
| Prešov from | 14 Jan | 15 Jan | 2 Jan | 3 Jan |
| Trips | 14,902 | 14,905 | 10,093 | 10,088 |

1,744 stations, 890 of them train stations (with those abroad). 67,121 tiles, and 138,502 small ones where people live. 39 MB, of which 30 MB are the paths along the border.

**1.93 of 5.8 million residents live more than an hour's walk from any stop in these files.** 24,534 tiles have neither residents nor a station within an hour.

| Region around | Residents | Stations | Residents within 800 m of a stop |
|---|---|---|---|
| Bratislava | 661,131 | 693 | 54% |
| Trnava | 488,662 | 43 | 5% |
| Nitra | 412,938 | 52 | 6% |
| Trenčín | 417,973 | 105 | 7% |
| Žilina | 708,270 | 135 | 7% |
| Banská Bystrica | 527,663 | 78 | 8% |
| Prešov | 463,286 | 322 | 25% |
| Košice | 421,596 | 41 | 4% |
| Poprad | 526,108 | 96 | 7% |
| Michalovce | 412,760 | 57 | 7% |
| Lučenec | 382,214 | 59 | 12% |
| Nové Zámky | 372,699 | 63 | 5% |

For comparison: in Hungary, with all buses, 59 % to 84 % live within 800 m.

## Sources and licences

| File | Licence | Credit |
|---|---|---|
| Trains, Železnice Slovenskej republiky | CC BY 1.0 | Železnice Slovenskej republiky, data.slovensko.sk |
| Bratislava: tram, trolleybus, bus | CC BY 4.0 | Dopravný podnik Bratislava, a. s., data.bratislava.sk |
| Prešov: trolleybus, bus | CC BY 4.0 | Dopravný podnik mesta Prešov, akciová spoločnosť |
| Ferry Vojka–Kyselica | MIT | gtfs.sk; the licence text must stay with the data |

CC BY also asks to link the licence and to say that the data was changed. Read at the source on 22 December 2026: the state data portal records CC BY 1.0 for the trains, ArcGIS shows CC BY 4.0 on both cities' pages, gtfs.sk names MIT for the ferry. All but the ferry were downloaded from the publisher. Addresses: `slovakia-sources.json`.

## Days

- 7 and 8 January are normal for trains. In Bratislava 7 January still has the school-holiday timetable (9,852 trips instead of 11,236), in Prešov also 8 January. So their buses come from a week later.
- **Works all winter:** between Košice and Moldava nad Bodvou half of the trains are missing (37 of 74 calls). That is so on every date until at least April. By the closure check 1.1 % of the train calls are missing on 2 and 3 January, just above its limit; no other winter weekend is better, so the dates stay.

- **Places without any way out on our day (rule of 23 December):** none, so nothing changes. Banská Štiavnica's line and the trains to Tatranská Lomnica that go by Studený Potok run at weekends and daily over Christmas only; on a normal weekday "not on this day" is true. Vojka–Kyselica runs every day. Found with `checks/other_days.py`.
- **Coaches that run on some of the four days only:** the four files hold no coach line.

## Change times

The files name no platforms. The numbers for the largest stations were counted from the tracks and platforms in OpenStreetMap: Žilina 11, Košice 11, Bratislava hl.st. 9 (these three count as large, 7 minutes from train to train); Zvolen 7, Trnava 6 and Bratislava-Vinohrady 6 stay below the limit of 8. **Trnava and Vinohrady are among the five busiest, so two of the five are not in the top two classes.** S and a number does not occur as a line name of trains.

## Corrected

**Chop and Mukachevo in Ukraine:** the file gives their times on the Ukrainian clock, one hour ahead, so trains from Chop reached Čierna nad Tisou before they had left. We take one hour off at these two stations (`other_clock` in `slovakia-sources.json`). Four trains each way are concerned. MÁV's file has no such error.

## Gaps

- **Regional and long-distance buses, everywhere.** The only files are conversions of cp.sk, whose terms forbid this. For the region of Bratislava (IDS BK) no licence is stated.
- **City transport** of Košice, Žilina, Banská Bystrica, Nitra, Trnava, Trenčín, Martin, Poprad, Zvolen and all smaller towns: no cleared file.
- Children's railway in Košice: CC BY 4.0 by a public list, no service in winter.
- 94 journeys a day in Bratislava's file (87 at weekends) start and end at the same station without a stop between. They are left out.

## To do for the owner

Ask these for a GTFS timetable under an open licence; nothing has to be accepted anywhere:

1. **Bratislavská integrovaná doprava (IDS BK)**, https://www.idsbk.sk/: the regional buses around Bratislava.
2. **Dopravný podnik mesta Košice**, https://www.dpmk.sk/: the second-largest city.
3. **Integrovaná doprava Žilinského kraja**, https://www.idzk.sk/: Žilina and its region.

## Checks

- All finished trips were compared with the published files by separate code: every clock time agrees, and every station lies within 221 m of its published stop. No trip is missing except the 94 named above. No planner was asked.
- Trains abroad are whole, up to Kiel, Hamburg, Berlin, Zürich, Innsbruck, Warszawa and Budapest. All foreign stops have a position in the right place. Polish names lack their accents in the source (Dabrowa Gornicza).
- Walking lists: 25 tiles recomputed by an independent search, 131 entries, no difference. The path strip along the border unpacks to the same number of paths.
- Not checked: whether the timetable lists engineering works planned for January.
- **Walks, update after 23 December 2026:** on the path map of the published version, with `walking/missing_stops.sh` (10 rounds). Residents in tiles 10 minutes or more too slow, for an average of 12 places (measured over coarse and fine tiles together, so everybody counts twice): 1,101,616 before, 43,166 after. No published walk is missing. Seven are slower, at three tiles with 23 residents near the Hungarian border: straight lines before, real paths now. Timetable files unchanged, so the days are too.
