# The colours of the last visit, for the joined page

On a return visit the joined page finds its searches in the browser, but the tiles stay grey until the values are worked out from them. The colours alone are one small number per tile. `keptpicture.js` keeps those of the last finished view and the map paints them until the values are there.

**Where it goes** (made for 2b5a44c of the tiles branch, checked again on 0eefa60; the figures below are from 2b5a44c): `keptpicture.js` into `web/`, `kept_picture_check.js` into `checks/site/`, then `git apply trials/browser/picture/hook.patch`. The patch touches:

- `web/tileworker.js`: a message `findPicture`. A worker has to read the picture: on the page's own thread every step of the storage waited for the painting, and the picture came too late to be of use.
- `web/regionmap.js`: asks for it at the start; `paint()` takes the colours of the picture for a chunk whose values are not complete; it is kept 1.5 seconds after everything in view is there; `clearKept()` forgets it; `usageOfKept()` does not count it as a place.
- `web/main.js`: `shown.pictureMark`. It names the colour scale and the filter, not the groups of joined countries: those follow from the places and the data, and at the start they are known too late, so the picture would never fit. It is empty while comparing or showing the longest trip: then no picture is kept or shown.

**Rules it follows:** it is an entry of the store of the kept searches, so the same limit, the same "Delete them" in every tab and the same data version hold. It is shown only for the same places, weights, day, direction, ticket, part of the day and filter. With several places a tile changes once, from the picture to the full value, and not by way of an average of the places that came first. After "Delete them" the same view is not kept again during that visit.

**Measured on 23 December 2026**, Chromium, Berlin, the published trial's data from the same machine (no real connection), four return visits each, from opening the page:

| | whole view in colour, before | whole view in colour, with it | values finished, before | values finished, with it |
| --- | --- | --- | --- | --- |
| phone size, processor slowed four times, 197,797 tiles | 4.8 to 5.6 s | 2.5 to 2.6 s | 4.8 to 5.6 s | 4.6 to 5.2 s |
| laptop size, 292,667 tiles | 1.9 s | 0.9 to 1.1 s | 1.9 s | 1.7 to 2.1 s |

In an earlier series at phone size (on 0d0d3ef) the values themselves were finished about half a second later with the picture; in this one they were not. Until then a tap on a tile has no time to tell. The entry took 32 KB (phone size) and 42 KB (laptop size).

**Checked:** 19 checks, among them the same picture pixel by pixel before and after the values arrive, and no old colours after a change of day or weight; also once with two places that nothing joins (Dublin and Brussels), where the grey tiles are in the picture from the start; the 25 checks of the kept searches still pass.

**Not tested:** real phones, Firefox and Safari (not installed here), a slow connection, long lists of places, and the site check of the joined page.
