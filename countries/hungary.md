# Hungary

**State on 22 December 2026: built and checked, but not published.** 99 % of the trips come from files without a stated licence. The finished package is therefore not in this repository; the scripts and `hungary-sources.json` build it again in about three minutes. The cleared files alone hold no train and make no useful map.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Date | 7 Jan 2027 | 8 Jan | 2 Jan | 3 Jan |
| Trips | 107,583 | 107,967 | 66,778 | 62,285 |

26,729 stations, 1,455 of them train stations. 123,077 tiles, and 225,974 small ones where people live. 66 MB, of which 36 MB are the merged timetable and 19 MB the paths along the border.

9,396 tiles have neither residents nor a station within an hour's walk. 26,470 of 9.6 million people live more than an hour's walk from a station.

## What is in it

29 files (`hungary-sources.json`): all trains of MÁV and GYSEV, all coaches of the country, town buses of 57 towns run by the state company, and Budapest, Debrecen, Szeged, Miskolc, Pécs, Győr, Nyíregyháza, Kecskemét, Székesfehérvár, Szombathely, Szolnok, Tatabánya, Kaposvár, Veszprém and smaller towns. Three ferries.

## Licences

| State | Files |
|---|---|
| Cleared, CC BY 4.0 | Mór; and from `gy-mate/gtfs-feeds`: Dombóvár, Üröm, Budapest depot trams, funicular, chairlift, three ferries |
| **Not cleared: no licence stated** | All the others, 99 % of the trips: MÁV, GYSEV, Budapest, the national coaches, every large town |

**The way to clear most of them** is Hungary's National Access Point, https://napportal.kozut.hu/. Its user terms (version 4, clause 32) allow storing, copying, adapting, passing on and publishing the data it lists, also commercially. It needs a free registration, which was not made. In plain words, the terms also say: use is at your own risk, the provider is not liable for errors or gaps (clauses 23 to 27). 

### To do for the owner

1. Open https://napportal.kozut.hu/ and register (free). Read the user terms before accepting: use is at your own risk, and nobody is liable for wrong or missing data. The terms name no penalty and no duty to update the map. They do say: keep your own account details current (clause 22), one account per person (17), the operator may block an account without a reason, and may change the terms alone (33). The data may only be fetched through the interface the portal offers.
2. Open "Keresés" (search) and look for "GTFS" or "menetrend" (timetable), and for these names:

| Look for | What it is | Weight |
|---|---|---|
| MÁV, MÁV-START, MÁV Személyszállítási | All trains | essential |
| Volánbusz | All coaches, and buses in 57 towns | essential |
| BKK, Budapesti Közlekedési Központ | Budapest | essential |
| GYSEV | Trains in the north-west | essential |
| DKV (Debrecen), SZKT (Szeged), MVK (Miskolc), Tüke Busz (Pécs) | Four largest towns after Budapest | high; also ask for the newest file |
| KeKo (Kecskemét), Blaguss Agora (Szombathely), V-Busz (Veszprém), T-Busz (Tatabánya), Kaposvári Közlekedési | Mid-size towns | medium |
| Thury Busz (Várpalota), Paks, Hódmezővásárhely, Orosháza, Kiskunhalas (Halas Busz), Budaörs, Gyermekvasút | Small towns, children's railway | low |

3. For each one found, note the name, the date, and any licence or condition written at that file: a condition there ranks above the general terms. Download the file if the page offers it.


The files of MÁV, GYSEV, Debrecen, Miskolc, Veszprém, Paks, Szeged, Pécs, Szombathely, Kecskemét and others were read from the public copies of Transitous (`api.transitous.org/gtfs`). MÁV and Kecskemét put a login before their originals; no login was used.

## Days

7, 8, 2 and 3 January are normal days for trains: no large station loses trains against 14 to 24 January. Schools are open on 7 and 8 January.

Files that end before then give other days:

| Town | Mon–Thu | Fri | Sat | Sun | Why |
|---|---|---|---|---|---|
| Debrecen, Veszprém, Kaposvár, Paks, Orosháza, funicular, chairlift, ferries Tihany and Dunakeszi | 17 Dec 2026 | 18 Dec | 19 Dec | 20 Dec | File ends in December |
| Miskolc | 18 Dec 2026 | 18 Dec | 19 Dec | 20 Dec | 18 December is the file's only school day |
| Szeged trams and trolleybuses | 15 Jan 2026 | 16 Jan 2026 | 19 Dec | 20 Dec | After June 2026 the file has lost all trolleybuses and half the trams on weekdays |

**These need a newer file before publishing:** Szeged above all, then the towns of the first two rows.

The closure check calls 2 and 3 January short by 1.8 % and 1.5 % of train calls. That is the season, not works: every weekend until March is as short, because Lake Balaton (Tapolca, Keszthely, Balatonfüred, Fonyód) and the Danube bend get more trains in summer. The dates stay, so that trains across borders can be joined.

## Change times

MÁV's file lists the platforms but never says which one a train uses. The numbers of platforms per station were counted from that list and stand in `countries.json`. Budapest-Nyugati counts as one of the largest; Kelenföld, Keleti, Déli, Szolnok and nine more as large. No line is called S and a number in the sense of an S-Bahn that would need its own rule: HÉV, the suburban railway of Budapest, has the train's change time.

## Gaps

- Lake Balaton's passenger boats: no winter service in the file.
- Kecskemét's small railway: no service on our days.
- FlixBus: in one European file under ODbL, which would oblige us to pass on the merged data under the same licence. Left out.
- Orosháza has no weekend service in its file; Üröm neither.
- Towns with a bus company of their own that is in none of the files may be missing. In every region 59 % to 84 % of residents live within 800 m of a stop.

## Checks

- All 344,613 finished trips were compared with the published files by code that shares nothing with the build: every clock time agrees, and every station lies within 388 m of its published stop. No planner was asked.
- Trips abroad are kept whole, up to Kiel, Zürich, Warszawa, Kyiv and București; 162 stations lie clearly outside Hungary, all with a position. Names abroad often lack their accents (Decin, Kosice).
- Published trips that are missing are exact repeats (1,320 over the four days) or depot trams already in the Budapest file (49).
- Walking lists: 25 tiles recomputed by an independent search, no difference; the rules of `check_tables.py` hold (it also reports the small tiles' centres, because it expects large ones; `country_regions.py` checks those, all right).
- Not checked: whether MÁV's file lists engineering works planned for January.
