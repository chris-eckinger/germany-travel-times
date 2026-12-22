# Lithuania

State: 22 December 2026. **Not published: the timetable's licence is not stated.** This repository holds only these notes and the scripts. A finished build exists outside the repository and can be made again with `countries/finland-baltics/build.sh lithuania`; the script keeps it in `data/lithuania/package-complete` as long as the source is not marked as cleared.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable, whole country: trains, long-distance, regional and city buses, ferries | `https://www.visimarsrutai.lt/gtfs/gtfs_all.zip`, page <https://www.visimarsrutai.lt> | **not stated** |
| Walking paths, outline, water | OpenStreetMap, Europe file of 21 December 2026, cut to the three Baltic states | ODbL |
| Residents | Kontur Population, Lithuania | CC BY 4.0 |

Publisher of the timetable: Lietuvos transporto saugos administracija (Lithuanian Transport Safety Administration). Its site has a link "Atviri duomenys" (open data), but we found no licence there, and data.gov.lt answered with an error on 22 December 2026.

## Days

Thursday 7, Friday 8, Saturday 2, Sunday 3 January 2027. For the local buses of the districts Tauragė, Šilutė and Jurbarkas 17, 18, 19 and 20 December, because their calendars end on 31 December.

## What to know when building

- Clock: Europe/Vilnius, one hour ahead of Germany; the build changes it.
- The file repeats some stops word for word. `merge_sources.py` takes each once.

## Once the licence is clear

1. Set `cleared` to true and enter the licence in `countries/finland-baltics/sources.json`.
2. Fetch the file again (the dates above may have passed by then), build, run `check_trips.py`, publish.

## Draft of the question to the publisher

To: Lietuvos transporto saugos administracija. To be sent by the owner.

> Laba diena,
>
> noriu naudoti viešojo transporto tvarkaraščių duomenis (GTFS) iš visimarsrutai.lt nemokamame viešame žemėlapyje, kuris rodo keliavimo viešuoju transportu trukmę.
>
> 1. Ar šiuos duomenis galima naudoti ir viešai skelbti jų perdirbtą versiją?
> 2. Kokia licencija jiems taikoma (pavyzdžiui, CC BY 4.0)?
> 3. Kaip nurodyti duomenų šaltinį?
>
> Ačiū!

The same in English:

> Hello, I would like to use the public transport timetable data (GTFS) from visimarsrutai.lt in a free public map that shows travel times by public transport. 1. May the data be used, and may a processed version of it be published? 2. Which licence applies (for example CC BY 4.0)? 3. How should the source be named? Thank you!
