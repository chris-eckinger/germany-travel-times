# The region-wise drawing for the joined page

- `hexagonlayer.js`: the drawing by the graphics processor, with pieces that can be added and taken away while the map moves. Meant to replace `web/hexagonlayer.js` once it is tested.
- `regionpaint.js`: turns the regions of the joined page into such pieces.
- `page.patch`: what changes in `docs/trial/page.js` of the branch `claude/always-on-tiles` (334ab8a) to use it. The page also needs `web/mapview.js` of this branch.

A region that has to wait for its turn stays as it was shown before: about 4 milliseconds of a picture go into bringing up new regions, at least one piece each.

**Tested on 23 December 2026** with the trial page of 334ab8a (14 countries, Berlin as the one place, street map blocked), in Chromium without a graphics card:

- Colours at the middle of every tile in view, against the canvas: at phone size 99.7 to 100% the same in nine views, at laptop size 92% in the widest view (a tile there is smaller than a few pixels) and 99.9 to 100% in the other eight.
- A fault in the graphics program leads back to the canvas; a lost graphics context comes back with the same picture.
- The page's own work per picture while the map moves, phone size, processor slowed four times, three runs of 8 seconds: canvas, median 51 to 133 ms, longest 58 to 426 ms. Region-wise drawing without the limit per picture: median 0.5 to 2.6 ms, longest 2 to 123 ms. With the limit (zoom 8.5 and 10 only): median 0.8 to 19 ms, longest 58 to 87 ms. What is left of the peaks was not taken apart; working out the values and colours of new regions is part of it.
- Bringing up a piece of 29,000 to 41,000 tiles: 10 to 15 ms at that slowed speed, 2 to 3 ms at laptop speed.

**Not tested:** real devices, pictures per second (that needs a graphics card), and the joined page itself (`web/regionmap.js`).
