# Small corrections for the published page

`live-words.patch` holds two corrections that the interface branch has already:

1. With "D-Ticket only" chosen, the title of the map says so, but the saved picture and the copied text did not. Now both do.
2. The credits and `start-map-sources.txt` said that the averages of the start map include the additional sets of Paris and Lyon. They were calculated without them. Now both say so.

It applies with `patch -p1` to `web/main.js` of 1b816bc2, which the published page was packed from, and to `start-map-sources.txt` in the regions folder of the published page. `prototype/add_start_map.py`, which writes that file, is corrected on the interface branch.

Check: `node checks/site/shared_words_check.js <site folder> <page>`. Tried in Chromium on a copy of the published page, laptop and phone size.
