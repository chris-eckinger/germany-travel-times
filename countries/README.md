# Countries built standing alone

Working notes of single countries, one file each. `TECHNICAL-NOTES.md`, section 14, describes the structure; `COUNTRY-RESEARCH.md` says what was found before building.

- **Build:** `./build_country_alone.sh <country>` needs only the three raw files of the country (addresses in `countries.json` and in the country's note), not Germany's. It makes everything except the joining: no link, no ticket lists.
- **Result:** `country-data/<country>/`, about as small as it gets, with a manifest. `python3 -I prep/unpack_country.py <country>` puts it back where `prep/link_countries.py` and `walking/` look for it.
- **Joining later** also needs the walking graph. It is not stored (0.9 GB); `extract_walk_graph` makes it from the OpenStreetMap file in under a minute.

## What was added to the shared code for Norway and Sweden

Nothing changes for a country that does not ask for it, except where a point says so.

| Where | What | Why |
|---|---|---|
| `walking/make_tiles.py` | From 50,000 pieces of coastline on, islands are taken from closed rings instead of cutting all faces at once. An `outline_box` leaves out far pieces of a country. | Norway has 117,000 islands; the old way did not finish. |
| `walking/make_country_tiles.py` | With the outline given, tiles whose centre lies in the sea stay when they have residents. | Without it 346,000 people in Norway (6%) and 153,000 in Sweden had no tile of their own. **Countries already online follow the old rule; the share there was not looked at.** |
| `walking/leave_out_water.py` | Same rule, other order of work. | Norway and Sweden have more than 16 million points to test. |
| `build_walking_tables --island-component-nodes 10` | A small piece of the path network counts when a served stop lies there and no large piece is within 500 m. | Otherwise ferry quays on small islands had no walks at all, and their residents "walked" across the water to the next large piece. |
| `prep/prepare_country.py` | Extended route types become basic ones; replacement buses leave railway lines; trips of more than 72 hours are cut. | Sweden's file; Norway's trains; the coastal steamer. The first point would also apply to the countries online if they are built again. |
| `prep/tidy_service_days.py` | Leaves out trips that never touch the country, and trips that another trip fully contains. | Both files hold trips of the neighbour, and some trips twice. |
