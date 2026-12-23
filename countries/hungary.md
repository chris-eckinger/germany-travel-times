# Hungary

**State on 23 December 2026: waits for the official files.** 99 % of the trips below come from files without a stated licence, and for most of them the terms do not clearly allow even private work. So nothing more is done with them. The way forward is the National Access Point, whose terms allow the use; the owner's account there waits for approval. Everything after that is one command. The cleared files alone hold no train and make no useful map.

## What remains after the OK

1. **Fetch the files** from https://napportal.kozut.hu/ into one empty folder, names as they come. Which ones: the table under "To do for the owner". Read the condition written at each file: it ranks above the general terms.
2. **One command** (replaces, builds, checks, joins, tests the page; seven minutes in the trial with small files, longer with all):

   ```
   ./update_country.sh hungary <folder> --licence "National Access Point, user terms v4, clause 32" --licence-url https://napportal.kozut.hu/ \
       --from https://napportal.kozut.hu/ --cleared -- slovakia=country-data/slovakia slovenia=country-data/slovenia
   ```

   It recognises each file by its stops, whatever its name, and stops before changing anything if one fits no source (then `--as <file>=<source>`) or is damaged. It takes other days where a file does not cover ours, and says so. Files that are not cleared stay out and are named.
3. **Look at** the list of files left out, days that differ from the country's, `platform_counts` (counted from MÁV's old file), and trains that fall away on our days because of works.
4. **Szeged:** the present source takes only trams and trolleybuses and days of January 2026. If the new file is complete, remove `only_agencies` and `days` there and the remark in `countries.json`.
5. **Romania:** its package is ready (trains only, already on the German clock: do not shift again). Its trains end at Lőkösháza, Biharkeresztes, Nyírábrány or Kötegyán; the rest comes from Hungary's file. Add `romania=country-data/romania` to the command once both are on one branch. Compare train numbers and the clock first.
6. **Publish:** copy `data/hungary-private/package` to `country-data/hungary`, then join in the main folder with Germany, Austria, Czechia, Poland, Slovakia, Slovenia and Romania: those need Germany's raw data. In `checks/site/country_check.js` remove `apart` and set a German station with trains to Budapest.
7. **Ready-made lists** for the site, credits as below, and the sentence that the operators are not responsible.

Tried on 23 December with Slovakia's trains in the place of MÁV's and the nine licensed Hungarian files: all steps run, every check passes except the one ride that needs Hungary's own trains (Budapest – Vác).

## Result with the present files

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

### Does anybody forbid it?

Read on 22 December 2026 on public pages only: no login, no registration. **For no timetable file did we find a text that forbids passing it on. But four operators have general website terms that restrict copying from their website, and they do not say whether the timetable file is meant.** This is a reading by a layperson, not legal advice.

| Source | What is said about the timetable file | What the general website terms say | Our file came from |
|---|---|---|---|
| **MÁV**: trains, coaches | Offered free to developers, after a request form: "díjmentesen elérhetővé tesszük" (we make it available free of charge), "a fejlesztők számára megnyílik a lehetőség vasúti közlekedési adatokat felhasználó alkalmazások fejlesztésére" (developers can build applications with it). https://www.mavcsoport.hu/gtfs-igenybejelento | Strict. Without prior written permission it is forbidden to "tárolni, átdolgozni, többszörözni, másolni, terjeszteni, közzétenni" (store, rework, reproduce, copy, spread, publish) the website's content or put it into a database. https://www.mavcsoport.hu/mav-csoport/bemutatkozas/jogi-utmutatas | Trains: public copy. Coaches: `gtfs.kti.hu`, open without a login |
| **BKK**: Budapest | Most open of all: "A menetrendi adatbázis nyilvános adatokat tartalmaz" (the timetable database contains public data); "bárki meglevő szoftverébe integrálja az adatokat" (anyone can build the data into their software). https://bkk.hu/bkk-partnerek/egyeb/gtfs-menetrendi-adatok-programozoknak/ | Strict: website "kizárólag nem kereskedelmi, … személyes használatra" (only for non-commercial, personal use); no passing on. https://bkk.hu/jogi-tudnivalok/jogi-nyilatkozat/ | BKK itself |
| **SZKT**: Szeged | Offered to developers to "integrálják az adatokat saját alkalmazásaikba" (build the data into their own applications), through the national access point, whose terms allow passing on. https://szkt.hu/fejlesztoknek-gtfs-adatbazis | Any use of images and texts of the website only with written permission. https://szkt.hu/jogi-nyilatkozat | Public copy |
| **MVK**: Miskolc | Nothing found | Strict: download only for "személyes, de nem kereskedelmi célra" (personal, non-commercial purposes); copying for any other purpose is forbidden. https://www.mvkzrt.hu/az-mvk-rol/jogi-nyilatkozat | Public copy |
| **DKV**: Debrecen | Nothing found | Page "Jogi háttér" exists, its text could not be read automatically. https://www.dkv.hu/jogi-hatter | Public copy |
| **GYSEV** | Nothing found | Website answers with an error | Public copy |
| **Tüke Busz**: Pécs; **Blaguss Agora**: Szombathely; **KeKo**: Kecskemét | Nothing found | No terms on copying found | Public copies |
| **Kaposvár**, **Hódmezővásárhely** | Offered for download on the operator's page, without conditions | "Minden jog fenntartva" (all rights reserved) in the footer of Kaposvár's website | Operator, through a public copy |

**MÁV's login.** The address of the train file, https://www.mavcsoport.hu/gtfs, asks for a user name and password. The public request form asks for name or company, address, contact person, telephone number, e-mail, and whether railway or bus data are wanted. It shows no terms of use. Whether conditions come with the login, we do not know. Kecskemét's address, https://timetable.keko.hu/, asks for a login too, without any explanation. Our two files come from the public copies that Transitous offers; no login was used.

**Weakest points if this is published:** MÁV (the file sits behind a request, conditions unknown) and Miskolc (nothing says the file may be used, and the website terms are strict). MÁV's own form, or the national access point below, would settle MÁV.

### Credits to show

"Timetable data:" and then

- MÁV Személyszállítási Zrt.; GYSEV Zrt.; BKK Budapesti Közlekedési Központ; SZKT (Szeged); DKV Debreceni Közlekedési Zrt.; MVK Zrt. (Miskolc); Tüke Busz Zrt. (Pécs); Blaguss Agora Hungary Kft. (Szombathely); T-Busz (Tatabánya); Kecskeméti Közlekedési Központ; V-Busz (Veszprém); Kaposvári Közlekedési Zrt.; Hódmezővásárhelyi Vagyonkezelő; Thury Busz (Várpalota); Paks; Orosháza; Halas Busz (Kiskunhalas); Budaörs.
- With licence, required: "Mór helyi járat, M-BUSSAL Kft., CC BY 4.0"; "gy-mate/gtfs-feeds, CC BY 4.0" (both with a link to the licence, and the note that the data was changed).
- Recommended sentence: "The operators are not responsible for this map; times are without guarantee."

### Newer files for Szeged, Debrecen, Miskolc

None is publicly available. Szeged's page only links to the national access point, which needs the registration. Debrecen and Miskolc have no page for developers. The public copies were compared on 22 December: ours are the newest (Debrecen and Miskolc of 19 December 2026, Szeged of December 2025).

### The way to clear most of them

This is Hungary's National Access Point, https://napportal.kozut.hu/. Its user terms (version 4, clause 32) allow storing, copying, adapting, passing on and publishing the data it lists, also commercially. It needs a free registration, which was not made. In plain words, the terms also say: use is at your own risk, the provider is not liable for errors or gaps (clauses 23 to 27). 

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
