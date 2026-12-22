# Hungary

**State on 22 December 2026: data finished, most licences not cleared.** Nothing here is published yet.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Date | 7 Jan 2027 | 8 Jan | 2 Jan | 3 Jan |
| Trips | 107,583 | 107,967 | 66,778 | 62,285 |

26,729 stations, 1,455 of them train stations. 123,077 tiles, and 225,974 small ones where people live. 12 MB.

9,396 tiles have neither residents nor a station within an hour's walk. 26,470 of 9.6 million people live more than an hour's walk from a station.

## What is in it

29 files (`hungary-sources.json`): all trains of MÁV and GYSEV, all coaches of the country, town buses of 57 towns run by the state company, and Budapest, Debrecen, Szeged, Miskolc, Pécs, Győr, Nyíregyháza, Kecskemét, Székesfehérvár, Szombathely, Szolnok, Tatabánya, Kaposvár, Veszprém and smaller towns. Three ferries.

## Licences

| State | Files |
|---|---|
| Cleared, CC BY 4.0 | Mór; and from `gy-mate/gtfs-feeds`: Dombóvár, Üröm, Budapest depot trams, funicular, chairlift, three ferries |
| **Not cleared: no licence stated** | All the others, 99 % of the trips: MÁV, GYSEV, Budapest, the national coaches, every large town |

**The way to clear most of them** is Hungary's National Access Point, https://napportal.kozut.hu/. Its user terms (version 4, clause 32) allow storing, copying, adapting, passing on and publishing the data it lists, also commercially. It needs a free registration, which was not made. In plain words, the terms also say: use is at your own risk, the provider is not liable for errors or gaps (clauses 23 to 27). After registering, check which of our files are listed there and take them from there.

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

## Gaps

- Lake Balaton's passenger boats: no winter service in the file.
- Kecskemét's small railway: no service on our days.
- FlixBus: in one European file under ODbL, which would oblige us to pass on the merged data under the same licence. Left out.
- Orosháza has no weekend service in its file; Üröm neither.
- Towns with a bus company of their own that is in none of the files may be missing. In every region 59 % to 84 % of residents live within 800 m of a stop.

## Checks

- All 344,613 finished trips were compared with the published files by code that shares nothing with the build: every clock time agrees, and every station lies within 388 m of its published stop. No planner was asked.
- Published trips that are missing are exact repeats (1,320 over the four days) or depot trams already in the Budapest file (49).
- Walking lists: 25 tiles recomputed by an independent search, no difference; the rules of `check_tables.py` hold (it also reports the small tiles' centres, because it expects large ones; `country_regions.py` checks those, all right).
- Not checked: whether MÁV's file lists engineering works planned for January.
