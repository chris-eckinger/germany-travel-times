# The region-wise drawing for the joined page (not tested yet)

- `hexagonlayer.js`: the drawing by the graphics processor, with pieces that can be added and taken away while the map moves. Meant to replace `web/hexagonlayer.js` once it is tested.
- `regionpaint.js`: turns the regions of the joined page into such pieces.
- `page.patch`: what changes in `docs/trial/page.js` of the branch `claude/always-on-tiles` (334ab8a) to use it. The page also needs `web/mapview.js` of this branch.
