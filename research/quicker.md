# "Quicker for everybody" (trial, 23 December 2026)

Try it with `#trials=1&quicker=on`: two or more places, then tap a tile that is none of them. Pictures: [phone](quicker/phone.jpg), [laptop](quicker/laptop.jpg) (own screenshots; map data © OpenStreetMap contributors).

**What it shows.** The card says "Another spot is at least 55 min quicker from each of your places." or "No other spot is 10 min quicker from each of your places." Tapping the first sentence starts "Compare with here", where a dark frame surrounds every tile that is at least 10 min quicker from each place. The idea, its sources and the words, with eight stand-in readers (language-model helpers, not people), come from the note `ideas/fair-division.md`, section 1, on the branch of that work.

**Rule.** For every other inhabited tile, take the smallest saving over all places; the largest of these counts, rounded down to 5 min. Weights play no part, places of weight 0 are left out. The frame also takes in tiles where nobody lives, so that it has no holes there.

**No sentence** with one place, on one of the places itself, without a connection from every place, or above the number of places whose own times the page holds: 12 on laptops and 6 on phones for Germany alone, 4 on a laptop with all 18 countries on.

**Checks** (`node checks/site/quicker_check.js`, 1 to 2 minutes), Köln and München, both sizes: the sentence at five spots and the frame on all German tiles agree with a separate calculation from the hourly times (3,803 framed tiles, none wrong). Kassel gives 55 min, as in the handed-over example. The sentence took 0.05 to 0.1 s; painting the map with the frame 0.3 to 0.9 s, on a machine busy with other tests.

**What speaks against it.**
- On phones the legend grows by two lines in the comparison and covers more of the map.
- Two ideas on one map: the colours follow the average with weights, the frame does not. In the picture München has weight 3, so dark blue lies around München and the frame around Mannheim. Not tried on readers.
- Zoomed out, small framed areas are hard to find.
- Not tried on a real phone, nor with other countries on.
