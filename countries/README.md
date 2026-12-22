# Countries built standing alone

Working notes of single countries, one file each. `TECHNICAL-NOTES.md`, section 14, describes the structure; `BRIEF.md` says what is delivered and how.

`./build_country_alone.sh <country>` needs only the three raw files of the country (addresses in `countries.json` and in the country's note), not Germany's. It makes everything except the joining.

## What was added to the shared code for Norway

Nothing changes for a country that does not ask for it, except where a point says so.

| Where | What | Why |
|---|---|---|
| `walking/make_tiles.py` | Islands with a closed coastline are set aside before the outline is cut (version of the Swedish branch). An `outline_box` leaves out far pieces of a country. | Norway has 117,000 islands; the old way did not finish. **All countries use this now.** |
| `walking/make_country_tiles.py` | With the outline given, tiles whose centre lies in the sea stay when they have residents. | Without it 346,000 people in Norway (6%) had no tile of their own. **Countries already online follow the old rule; the share there was not looked at.** |
| `walking/leave_out_water.py` | Same rule, other order of work. | Norway has more than 16 million points to test. |
| `build_walking_tables --island-component-nodes 10` | A small piece of the path network counts when a served stop lies there and no large piece is within 500 m. | Otherwise ferry quays on small islands had no walks at all, and their residents "walked" across the water. The Swedish branch solves the same with `walking/find_island_paths.py`; one of the two should go. |
| `prep/prepare_country.py` | Extended route types become basic ones (`route_type_original` keeps the feed's); replacement buses leave railway lines; trips of more than 72 hours are cut. | Norway's trains; the coastal steamer. |
| `prep/tidy_service_days.py` | Leaves out a trip that another trip fully contains. | Some trips are in the file twice. |
| `prep/shorten_timetable.py` | The published timetable without trips that run on none of the chosen dates. | The whole file is above 90 MB. |
