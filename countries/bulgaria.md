# Bulgaria

How the data of Bulgaria was put together, and what is missing. All addresses, licences and dates per file: `countries/sources/bulgaria.json`; the numbers of the finished build: `country-data/bulgaria/contents.json`. Sources read on 22 December 2026.

**State (23 December 2026):** the cleared version is finished: timetable, change times, walks, tiles, and the link between Romania and Bulgaria. It is in `country-data/bulgaria/`, the link in `link-romania/`. The complete version has a timetable but no walks; no more work is done on it until the licences are settled.

What is clear, what waits and for whom: `countries/licence-question.md`.

**Would the map be useful?** With cleared sources: all trains and seven cities from Monday to Friday, but without Sofia's city traffic. Inside Sofia it shows only how far one can walk. On Saturdays and Sundays only trains, Varna, Yambol and Aytos. The missing Sofia is the largest gap: one answer from Sofia's transport authority would more than double the trips.

| | Cleared (in `country-data/bulgaria/`) | Complete (not in this repository) |
|---|---|---|
| Trips Monday to Thursday / Friday / Saturday / Sunday | 9,790 / 9,790 / 2,635 / 2,636 | 29,339 / 29,342 / 15,088 / 14,999 |
| of these trains | 577 / 577 / 558 / 562 | the same |
| Stations, of these with trains | 2,754, 659 | 5,017, 659 |
| Residents within 1 km of a stop, straight line | 32% | 52% |
| Residents within 3 km of a railway station, straight line | 53% | 53% |

Cleared are 33% of the trips from Monday to Friday and 17% at the weekend, but all of the trains.

## Build

`./build_alone.sh bulgaria`, as for Romania (`countries/romania.md`). The files of livetransport.eu hold only a few weeks and are replaced all the time: a later build needs new dates in the sources file.

## Sources

| What | Licence | Used |
|---|---|---|
| Trains of BDZ; city buses of Plovdiv, Varna, Stara Zagora, Sliven, Dobrich, Kazanlak, Yambol; the shuttles to Sofia airport and Sofia Ring Mall: gtfs.livetransport.eu | CC BY 4.0, credit livetransport.eu | yes |
| Aytos: transport.aytos.bg | CC BY 4.0 | yes |
| Sofia: gtfs.sofiatraffic.bg | none stated: **not cleared** | only in the complete version |
| Burgas: external.gtfs.ro | none stated: **not cleared** | only in the complete version |
| Pleven, Blagoevgrad, Veliko Tarnovo, Samokov, Silistra, Karlovo, villages around Pleven and Silistra, small municipalities: the national access point sipbg.gov.bg | none stated: **not cleared** | only in the complete version |
| FlixBus | ODbL | no: handled once for all countries |

Nothing in the timetable depends on ODbL.

## Days

- **Trains: 7, 8, 2 and 3 January 2027**, as in the other countries. The railway file ends about 20 January. 6 January is a public holiday, 7 and 8 January are not. No date from 21 December to 20 January misses more than 1% of the usual train calls at larger stations.
- Sofia, both shuttles, Burgas, Samokov, Aytos: the same dates.
- Plovdiv, Varna, Stara Zagora, Sliven, Dobrich, Kazanlak, Yambol: 22 December for Monday to Thursday and for Friday, 26 and 27 December for the weekend (Varna's Sunday 20 December, Yambol's weekend 2 and 3 January), because the files hold only about a week.
- Files of the national access point that end with the year: 17 to 20 December; Blagoevgrad's Saturday 19 December, because its Saturdays in January have a sixth of the trips.

**Clock:** German clock in all files, one hour behind Bulgarian time; `time_zone` in `countries.json` is Europe/Sofia.

**Trains abroad:** the source has no station outside Bulgaria. Trains to Romania, Serbia, Greece and Turkey end at the border station. The Romanian file has the trains to Ruse and Vidin on the same four dates; they are joined (`countries/romania.md`, "Walks and the border to Bulgaria"). Build Romania first.

**Platforms and change times:** the source names no platforms. From Wikipedia (Bulgarian and English, read on 22 December 2026) `platform_counts` in `countries.json` has Sofia with 13 platform tracks and Plovdiv with 11. Both still count as small, because large begins at 150 trains from Monday to Thursday and they have 143 and 138. No other station has more than 70.

## Gaps by region

- **No weekend service** in the files of Plovdiv, Stara Zagora, Sliven, Dobrich, Kazanlak and Veliko Tarnovo. Buses do run there at weekends; they are missing, not cancelled.
- **Coaches between cities** are missing everywhere, and they matter more in Bulgaria than trains do.
- **Country buses** are missing except around Karlovo, Silistra, Pleven and in a few small municipalities (complete version only).
- **Cities without a usable file:** Ruse (its dataset is empty), Shumen, Haskovo, Pernik, Pazardzhik, Vratsa, Gabrovo, Asenovgrad, Kardzhali, Montana, Vidin, Lovech, Targovishte, Razgrad and smaller ones.

## Checks

- Walks, border and page: see `countries/romania.md`. Page check from Sofia Central Station passed at laptop and phone size.

- 212 trips of all sources but the small municipalities, on all kinds of day, compared with the raw files by a separate script: first and last stop and time agree in all of them.
- Not checked: times against an official planner; whether the city files are complete.
