# Denmark with the operators whose calendar ends at New Year

The published Danish files (site of commit a528757) with the ferries of Ærøfærgerne and Samsø Rederi, the buses on Ærø and coach 980 added. No station, trip or tile has another number than before; the new ones stand at the end. This folder holds only what changed: the outline and the link with Germany stay as they are.

To take it over where `data/denmark` was built:

    python3 -I prep/unpack_built.py country-data/denmark/built data/denmark/built
    cp country-data/denmark/tiles/* data/denmark/tiles/

Then package as usual. `country-data/sweden/link-denmark/built-for.json` already names the new files. How it was made and checked: `TECHNICAL-NOTES.md`, 14.4, "Danish operators whose calendar ends".

Five impossible calls (4 to 5 km in 0 minutes) are left out on 6, 5, 3 and 4 trips: `countries/denmark-repairs.json`, applied with `prep/repair_built.py`.

## Walks with the missing stops, 23 December 2026

Path network: OpenStreetMap extract of 23 December 2026 (<https://download.openstreetmap.fr/extracts/europe/denmark-latest.osm.pbf>); the tiles are the published ones (`walking/unpack_country.py`). Steps: `walks_by_line.sh ... --island-component-nodes 10`, `missing_stops.sh`, `pack_own_tables.py` with the outline, `add_timetable_walks.py`. Without the new step this gives the published walks except 164 of 2,162,864.

- **Residents 10 minutes or more too slow** for an average place: 222,000 before the step, 10,900 after; for at least one of 12 places 718,000 and 83,000 (large and small tiles counted together).
- 2,162,864 walks became 2,335,630; the files 7.9 MB became 8.3 MB.
- **Earlier walks are not put back here:** the map is newer. Of 357 walks the new lists lack, 131 have no way any more or one more than 5 minutes longer.
- **One value by hand:** the two stops "Fuglebjerg Terminal" stand 25 m apart, but the newer map has only a way of 82 seconds between them. They keep the earlier 25 seconds; else buses miss each other and about 2,700 residents lose up to 23 minutes.
- **Against the published version:** 12 random places, Thursday and Sunday, both directions: two tiles with 15 residents are slower. One of them lies at the ferry to Venø: the earlier map let people walk across the sound.
