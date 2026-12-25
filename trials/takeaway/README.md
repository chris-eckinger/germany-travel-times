# Poster, 3D print and paper ring from the visitor's own map

`takeaway.patch` is made for `claude/equal-countries-ui` at `eabdeb21`: `git apply trials/takeaway/takeaway.patch`, then pack the page as usual.

One quiet line at the end of the panel: "Poster or 3D print of this map". It loads its code only when pressed (about 30 KB). A frame on the map shows what goes along; four buttons make the files in the browser.

| Button | What comes |
|---|---|
| Poster (PDF), Large picture | 297 x 420 mm: title, map with names and borders, scale of colours, sources and licences |
| 3D print (STL) | 112.5 x 150 mm, a step per colour, the quickest on top, a peg on each place, the north-western corner cut off; a ZIP file with a text beside it: height of each colour, scale, sources and licences |
| Paper ring | one A4 sheet, for a map with one place |

Changed besides: `valueAt(tile, "settled")` in `regionmap.js`. Zoomed out after adding a second place, `valueAt(tile, true)` can still answer from finer tiles that hold only the first place; on a poster that was a pattern of wrong dots.

Printing by the browser was there already; one sheet with map, legend, places and sources. New: "This is your place. Tap anywhere else" no longer stands on paper.

## Checked (Chromium)

- `checks/site/relief_check.mjs`: six awkward shapes; every edge has exactly two faces, no overhang.
- `checks/site/takeaway_check.js`: Frankfurt on a laptop, Aachen and Lille on a phone. Nothing is loaded beforehand; 1,493 and 1,494 of 1,500 points have the colour of the page's own time, the others lie under names.
- Files made and looked at for Göttingen, Lyon, London, Madrid, Copenhagen, Oslo with Bergen, Aachen with Lille: 11 to 19 mm high, 57 to 108 cm³, all closed. Poster 3 to 7 seconds, model about 1 second.
- `checks/site/printing_check.js`: all right (laptop and phone, 1 and 49 places, upright and sideways), before the change of that one sentence.

## Not checked

No model came out of a real 3D printer, no slicing program has read one, no ring was glued. Firefox, Safari and a real phone were not tried. Small steep islands (Norway) may break off.

The 3D map is an idea of the medical imaging session (their 5m), the ring is 70 in `ideas/astro-physics.md`. Examples: `examples/`, start with `overview.jpg`.
