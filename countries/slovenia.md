# Slovenia: settings and licence (December 2026)

**State:** settings only. Nothing has been built or run with the real file; the relation of the outline (218657), columns, dates and platforms are to be checked with it.

## National file

- `https://dujpp.si/gtfs/dujpp-ijpp.zip`, trains and buses, publisher DUJPP. The site shows programs a browser check, so a person has to save the file. For the build it goes to `data/slovenia/raw/sources/ijpp.zip`.
- **Licence: CC BY-SA 4.0.** The national access point names this address and this licence on one page: `https://www.nap.si/en/datasets_details?id=6fc3966a-5e3f-cf10-1df3-70d3af14d03d`, “Condition of use – Contract or licence: licence provided, free of charge – Documentation: https://creativecommons.org/licenses/by-sa/4.0/deed.en” (read on 22 December 2026).
- **Share alike:** what is made from the timetable and published has to be offered under CC BY-SA 4.0 too, with credit and a note of the changes. In `slovenia-sources.json` it stays `"cleared": false` until this is decided.

- **Dates:** 2 January is a public holiday in Slovenia, so buses on Saturday are taken from 9 January and on Sunday from 10 January; trains from 2 and 3 January.

## City files

| City | File | Licence |
|---|---|---|
| Nova Gorica, Jesenice, Brežice, Bohinj, Kranjska Gora | access point, `b2b.nap.si/data/b2b.gtfs.<name>` | CC BY-SA 4.0; the national address on that server asked for a login, these were not tried |
| Ljubljana (LPP) | `data.lpp.si/api/gtfs/feed.zip`, to 21 January 2027 | none stated in the file |
| Maribor, Celje, Kranj, Murska Sobota, Ptuj, Koper, Novo mesto, Velenje, Postojna, Sevnica | made by volunteers (derp-si), not on the access point | none stated |

Ljubljana's own file has 2,371 trips on a weekday in January; compare that with the national file.

Which of these cities the national file already holds has not been checked.

## Missing

- An OpenStreetMap extract of Slovenia for the outline, tiles and walking paths: Geofabrik reset the connection, openstreetmap.fr has none (only all of Europe, 39 GB). A person can save `slovenia-latest.osm.pbf` from Geofabrik in a browser. So there are no tiles and no outline yet.
