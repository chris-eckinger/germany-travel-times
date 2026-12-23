# Which city is "Hauptbahnhof Nord"?

23 December 2026.

![Laptop: places in Munich and Stuttgart, as now and with the trial](city-names/laptop.jpg)

**In short:** a place chosen by a tap on the map is called after its nearest stop. In some cities the stops do not say which city they are in, so a visitor from Munich reads "Hauptbahnhof Nord" in their own list. The trial puts the city in front: "München, Hauptbahnhof Nord". I recommend it for everybody.

## Would a visitor notice it, and miss it?

Yes, in the cities concerned. Three of three fresh readers (language-model helpers, not people) of the [card for Erfurt](earlier-spot.md) asked, without being asked about it, which city "Hauptbahnhof Nord" is.

**How often?** 990 random taps within 4 km of the centre of 40 German cities:

- In 16% the name did not contain the city.
- Very unevenly spread: 96% in Munich, Stuttgart and Regensburg, about half in Mannheim and Mainz, none in 21 of the 40 cities.
- In Düsseldorf all names had only "D-" in front.

Places found through the search are not affected: they keep the name shown there.

## How it works

Trial `cities` in "On trial", or `#trials=1&cities=on`. Patch: [cities.patch](city-names/cities.patch), for `e61d6e9` of `claude/equal-countries-ui`.

- The city goes in front, because the field in the list cuts names off at the end.
- It uses `towns.json`, the list the trial "where" already brings: 57 KB compressed, loaded at the first tap only.
- A stop that names its city, or another town within 10 km, keeps its name ("Köln Hbf", "S+U Berlin Hauptbahnhof").
- The city is written in its own language, like the stops, and like the search does for the main stations of Munich and Stuttgart.
- Between twin cities nothing is guessed: a wrong city is worse than none. What counts is where the stop lies, not the tile.
- Places already in a visitor's list keep their old name.

**After it:** 1,170 taps in 47 cities, seven of them outside Germany. 48 names (4%) were without the city looked for. Most lie between neighbouring cities: Mannheim 17, Paris 13 (Montreuil is next to it), Düsseldorf 12. Some rightly belong to a neighbouring town.

**Two wrong names found and repaired:** "Potsdam, Berlin, Schloss Glienicke", and a stop in Mannheim called Ludwigshafen. I read through part of the names, not all, so another one is possible.

Checked: its own check, 11 of 11 (`checks/site/cities_check.js`). The page's other checks have not been run with it.

## What speaks against it

- A short list of cities with two names (Munich, München) has to be kept by hand. If one is missing, a name may read "Cologne, Köln Hbf": double, not wrong.
- Whoever adds a place in the moment before the list of towns has arrived gets the name without the city.
- Vienna, Zurich and Milan could not be tried: the test data had no stops there.
- Longer names are cut off earlier, but now it is the stop that is cut, not the city.

The code fits together with the trial "earlier"; only the line in `checks/README.md` has to be put in by hand. With the trial "where" the card says "in or near Munich" too. If both are kept, that line can go where the name already says it.
