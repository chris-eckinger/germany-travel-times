# Example, sentences and small rules on the page

A patch for `web/` against commit eabdeb2 of `claude/equal-countries-ui`: `git apply trials/page-words/page-words.patch`. Tried on the packed trial page, phone and laptop, with `checks/site/words_check.js`.

## What is in it

| Point | Where |
|---|---|
| **Example (Berlin) at the start**, no button. Marked in the note, the legend and the panel. Gone with the first own place; never with own places, a list link, a spot link, data saving, or when the last visit ended with another direction, day or ticket. Never kept | `main.js`: `wantsExample`, `showExampleView`, `showExample`, `endExample`; `regionmap.js`: `bringExample`, `isExample` |
| **Sentences:** "by timetable" (legend, laptop); main station first (first step under Places); "Give them 0.5" (beside the weights, from two places on); trip you know (card, behind "More", where the wait is named); cancelled trips and missing neighbours (explanations) | `main.js`, `coverage.js` |
| **Holiday line** under the kinds of day, only for countries the visitor's places lie in | `main.js`: `renderHoliday`; `coverage.js`: `RUNS_LIKE_SUNDAY` |
| **"Hamburg has the longest trip at all good places"**, behind "More" on a good tile | `main.js`: `longestAtGoodOf`; `regionmap.js`: `longestNearBest` |
| **Only the most unusual line** on the card, the others behind "More" | `main.js`: `sortedOut`; `settings.js`: `unusualFrom`, `mostUnusualLines` |

The trial switches `example` and `shortcard` stay, now on by default.

**A new line for the card** is an object `{ key, html, unusual }` in the list given to `sortedOut`. `unusual` is 1 minus the share of tiles where the line stands. From 0.8 on it may stay on the card, 1 is for "the time itself may be wrong".

**Checks that begin with an empty page** now need `&example=off` in the address. Done in `short_card_check.js` (which passed but for one expectation, since changed: "Reset trials" leads to the short card). Still to do: area_colours, card_steady, changes, cities, fairness_page, laptop_card, second_list, shortest, slider_note and tapped.

## The example's file

`node prototype/make_example.mjs <site folder> trial/` after every packing. It writes one file (6.1 MB) into `tiles/` and names it in the regions' `index.json`. The file only counts for the timetables and tiles it was made with; without a fitting one the page starts empty, as before.

Loaded until about 6 seconds after the map is complete, on the phone: 27 MB with the example, 53 MB with a first place today; on the laptop 29 instead of 60 MB (a server on the same machine; the example alone is 6.1 MB, and no region's timetable is loaded).

## Limits

- **Holiday line:** only Germany on 25 and 26 December and 1 January, because only these were counted. Every other country and day needs a look at its timetable first.
- **Cancelled trips, 3%:** tried with Germany's timetable only; the sentence says so.
- **Longest trip:** needs the view "Best areas in detail" (trial `window`), three places or more, and all single times in memory. Otherwise nothing is shown. Nothing is calculated for it.
- **Missing neighbours:** Russia, Belarus and the smallest countries are left out. A country drops out of the sentence when `countries.json` holds it under the key in `NEIGHBOURS`.

## "15 more minutes for each change": possible without new files, but not exact

Not built. The engine takes the change times as numbers: 7.5 minutes more for getting off and for boarding, and the first boarding stays free. Tried so; a change on foot between stops counts as well.

The weak point is the shared table. It holds the rides good trips use at **normal** change times. With longer changes other rides become the best ones, and some of them are missing there. Four starts, 337 points all over Germany, trips by day, against a search over Germany's complete timetable:

| Start | More than 5 min too long, today's change times | With 15 more minutes | What 15 minutes add (median) |
|---|---|---|---|
| Göttingen | 0.9% | 0.6% | 40 min |
| Ulm | 1.5% | 2.1% | 43 min |
| Leipzig | 1.2% | 3.6% | 44 min |
| Winterberg (small town) | 1.5% | 7.1% | 103 min |

The median difference is 0 in all eight cases. The two pages use timetables packed a day apart, and the complete one knows Germany only, so single differences also come from there; the comparison shows the size of the error, not its exact value.

**The price**
- **As it is:** no new file. Each place is searched again when the switch is turned, like for another day. Ready-made lists do not have it, so they would be calculated on the device. Far trips from small towns are sometimes too long.
- **Exact:** a second shared table made for the longer changes (today's is about 1.3 MB to download), and the calculation that finds its rides once more, for every kind of day and after every new timetable.
- A few large stations already have half an hour for each part of a change; there the engine's limit (30:45) allows less than 15 minutes more.
