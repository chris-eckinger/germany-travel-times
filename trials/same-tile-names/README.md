# Two places in one tile keep their own names

The card named "HTW Dresden" twice and "TU Dresden" never: both lie in one tile, and the name was looked up by the tile. Now each calculation knows its place. The tile itself is headed with both names, the ring carries both, and the plates in the saved picture and the numbers on paper no longer cover each other. The times were right before and are unchanged.

Ready-made lists concerned: ESN East and ESN Germany (HTW Dresden, TU Dresden), ESN South-East and ESN Germany (MESA München, TUMi München).

`live-names.patch` is for the published state (stamp 2fc739456e): `patch -p1` on `web/` of 1b816bc2 with `trials/shared-words/live-words.patch` already in it. The interface branch has the change already.

Check: `node checks/site/same_tile_names_check.js <site folder> <page> [phone|laptop]`. Tried in Chromium on a copy of the published page, laptop and phone size.
