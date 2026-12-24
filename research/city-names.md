# Which city is "Hauptbahnhof Nord"?

24 December 2026. Third version. It replaces the two before it, which must not be built in (see the end).

![Phone: three places and a tapped spot, before and after](city-names/phone.jpg)

**In short:** many stops do not say which city they are in, so a visitor from Munich reads "Hauptbahnhof Nord" in their own list. Now the city goes in front: "München, Hauptbahnhof Nord". In the 660 cities covered, 133,532 stops lack their city's name; 107,147 of them get it. By OpenStreetMap's boundaries none of these is wrong.

**Would a visitor notice it, and miss it?** In the cities concerned, yes: three of three fresh readers (language-model helpers, not people) wondered about "Hauptbahnhof Nord" without being asked.

## One rule for the map and the search

1. **The city goes in front if the name lacks it,** in the language of the stops: München, København, Rīga, București.
2. **"near …" (from "namesakes") stays only where two entries still have the same name after that.** No entry gets both. Agreed with the session that built "namesakes".
3. An abbreviation that already means the city makes way: "D-Rochusmarkt" becomes "Düsseldorf, Rochusmarkt".

| asked | before | now |
|---|---|---|
| Marienplatz | Marienplatz near München Hauptbahnhof (U, Tram) | München, Marienplatz |
| Rathaus | Rathaus near Stuttgart Hauptbahnhof (tief); near Hof Hbf | Stuttgart, Rathaus; Rathaus near Hof Hbf |
| Lens, Walheim, Kehl | each with "near" | the same |

On the card, the narrow rows of the places leave the city out when all places share it. Otherwise three places in Munich would all read "München, H…" on a phone.

**The search finds a stop by its added city:** "München Marienplatz", "Munich Marienplatz", "Marienplatz München", "Copenhagen Nørreport" found nothing among the page's own names before; now the right stop comes first. The page's own stops answer when the address search is silent or finds nothing; train stations also stand beside its answer.

Names in saved lists and links stay as they are.

## How it knows the city

From the municipal boundaries in OpenStreetMap, nothing else. The outline of each city is cut back by 270 m on every side. A village inside a large municipality keeps its own name if another town is nearer. Municipalities above 500 km² count only up to 9 km from the middle, except five real large cities. A city without a clear boundary is left out (31, among them Bath, Chester, Perth, Athens).

**The work is done at packing** (`names_by_region.mjs`, 4 seconds more). The page loads the cities with the names of the tapped region: 35 KB for all of Europe, at most 1.2 KB a region. The search also loads the outlines, 65 KB compressed.

**Licence:** the outlines (`web/cities.json`) and what is made from them (`cities-*.bin`) are ODbL, in files of their own, with "© OpenStreetMap contributors" in the file, in `web/README.md` and in the legal notice. The names from the timetables stay in their own files, byte for byte as before.

## Cities abroad

Stops within the municipality whose name lacks the city:

| | stops | before | now |
|---|---|---|---|
| London | 11,784 | 11,681 | 105 |
| Dublin | 1,226 | 1,220 | 104 |
| Bruxelles | 1,157 | 1,080 | 76 |
| Stockholm | 1,071 | 1,011 | 78 |
| København | 785 | 768 | 107 |
| Rīga | 782 | 767 | 52 |
| Paris | 54 | 33 | 10 |
| Amsterdam | 599 | 23 | 11 |
| Praha | 1,503 | 2 | 1 |
| București | 14 | 6 | 3 |
| *for comparison:* München | 1,126 | 1,115 | 34 |

Counted with the timetables of `19bdc606`. Romania has railway stations only so far. The stops of the additional set Paris and Lyon are not in this count; they get their city too ("Paris, Louvre - Rivoli").

## What speaks against it

- **26,385 stops stay without their city:** at the edges, and in large municipalities of the north and Great Britain (Durham 1,661, Leeds 817).
- "None wrong" is measured with the same boundaries the outlines come from. The number says that rounding and cutting do no harm, not that every boundary in OpenStreetMap is right.
- Names get longer. Beside places in other cities they are cut off earlier on a phone.
- A search that names a city takes a little longer on the page's own names: 81 instead of 49 ms for "München Marienplatz", 166 instead of 84 ms for "London Road", measured on a computer. A phone needs more.
- If the small file of cities does not come, the name appears without the city, after about 7 seconds of trying.

## Found on the way: names that never came

On phones, a place added before its name had arrived stayed "53.5532° N, 10.0080° E", even after loading the page afresh. This is so on the packed page of `56b66084`, also with a fast connection when places are added quickly. The page had let go of the tile when the name came. The patch keeps such places loaded until they have their name; that also repairs lists saved with coordinates.

## Built and checked

[cities.patch](city-names/cities.patch), for `56b66084` of `claude/equal-countries-ui`, for everybody, no trial. (The trial "earlier" is dropped, see [its note](earlier-spot.md).)

**When joining it to a page from `099ef3f8` on:** leave out the hunk with `regionMap.watch` in `showValues`. The page already has that repair for places added quickly on phones, with the same line of code. One more hunk of `web/main.js` no longer fits by itself, because its lines have changed: in `valueLines`, both rows with `class="eachName"` have to call `rowNameOf` instead of `nameOfJob`. The other hunks for `web/` still fit (tried without writing); those for `prototype/` and `checks/` were not tried, and the joined page was not run.

- `checks/site/cities_check.js`: 59 of 59, phone and laptop: ten cities abroad, stops far out and just beyond a city, the search with and without the city, a kept place with its old name, places in one city, names that come late.
- `station_order` 37 passed with this state. `tapped_check` 10, `second_list_check` 26 and 25 and `failed_files_check` 10 passed just before the search learned the added city; that step changes `search.js` alone. The page's other checks have not been run with it.
- A link with old names goes the same way in the code as a kept place; it was not tried by itself.

New cities need `city_outlines.py` (OpenStreetMap extracts and `cities_by_hand.json`); new timetables do not.

## The versions before

- `6d448fc` named the nearest city within 8 km. I had tried it only near the centres; further out it was often wrong.
- `502292b` used one reach per city, chosen with boundaries that are not free for every use. Its list of cities was withdrawn for that reason, and with it all figures from that comparison.
