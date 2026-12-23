# Bulgaria

How the data of Bulgaria was put together, and what is missing. All addresses, licences and dates per file: `countries/sources/bulgaria.json`. Sources read on 22 December 2026.

**State (23 December 2026):** a version from the sources marked "yes" below is finished, with the link between Romania and Bulgaria, but not published and not in this repository until the open question below is settled. No figures calculated from the timetable files are given here.

What is clear, what waits and for whom: `countries/licence-question.md`.

**Would the map be useful?** With the sources marked "yes": all trains and seven cities from Monday to Friday, but without Sofia's city traffic. Inside Sofia it shows only how far one can walk. On Saturdays and Sundays only trains, Varna, Yambol and Aytos. The missing Sofia is the largest gap: the answer from Sofia's transport authority matters most.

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

**Open question (23 December 2026), so not to be published yet:** most stops of Plovdiv and some of Dobrich stand within a metre of the stops in OpenStreetMap. Which side copied from the other is not known. If livetransport.eu took them from OpenStreetMap, they are ODbL (share-alike) whatever the file says. The other files show no such match. To settle it: ask livetransport.eu where the stop positions come from, or leave Plovdiv and Dobrich out, or give their stops other positions.

## Days

- **Trains: 7, 8, 2 and 3 January 2027**, as in the other countries. The railway file ends about 20 January. 6 January is a public holiday, 7 and 8 January are not. No date from 21 December to 20 January misses many of the usual trains.
- Sofia, both shuttles, Burgas, Samokov, Aytos: the same dates.
- Plovdiv, Varna, Stara Zagora, Sliven, Dobrich, Kazanlak, Yambol: 22 December for Monday to Thursday and for Friday, 26 and 27 December for the weekend (Varna's Sunday 20 December, Yambol's weekend 2 and 3 January), because the files hold only about a week.
- Files of the national access point that end with the year: 17 to 20 December; Blagoevgrad's Saturday 19 December, because its Saturdays in January are not normal ones.

**Clock:** German clock in all files, one hour behind Bulgarian time; `time_zone` in `countries.json` is Europe/Sofia.

**Trains abroad:** the source has no station outside Bulgaria. Trains to Romania, Serbia, Greece and Turkey end at the border station. The Romanian file has the trains to Ruse and Vidin on the same four dates; they are joined (`countries/romania.md`, "Walks and the border to Bulgaria"). Build Romania first.

**Platforms and change times:** the source names no platforms. From Wikipedia (Bulgarian and English, read on 22 December 2026) `platform_counts` in `countries.json` has Sofia with 13 platform tracks and Plovdiv with 11. Both still count as small, because large begins at 150 trains from Monday to Thursday.

## Gaps by region

- **No weekend service** in the files of Plovdiv, Stara Zagora, Sliven, Dobrich, Kazanlak and Veliko Tarnovo. Buses do run there at weekends; they are missing, not cancelled.
- **Coaches between cities** are missing everywhere, and they matter more in Bulgaria than trains do.
- **Country buses** are missing except around Karlovo, Silistra, Pleven and in a few small municipalities (complete version only).
- **Cities without a usable file:** Ruse (its dataset is empty), Shumen, Haskovo, Pernik, Pazardzhik, Vratsa, Gabrovo, Asenovgrad, Kardzhali, Montana, Vidin, Lovech, Targovishte, Razgrad and smaller ones.

## Checks

- Walks, border and page: see `countries/romania.md`. Page check from Sofia Central Station passed at laptop and phone size.

- Trips of all sources but the small municipalities, on all kinds of day, compared with the raw files by a separate script: first and last stop and time agree in all of them.
- Not checked: times against an official planner; whether the city files are complete.
