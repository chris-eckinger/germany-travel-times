# Sentences and small rules on the page

A patch for `web/` against commit 30e45236 of `claude/equal-countries-ui`: `git apply trials/page-words/page-words.patch`.

## What is in it

| Point | Where |
|---|---|
| **Sentences:** "by timetable" (legend, laptop); main station first (first step under Places); "Give them 0.5" (beside the weights, from two places on); trip you know (short card, behind "More", where the wait is named); cancelled trips and missing neighbours (explanations) | `main.js`, `coverage.js` |
| **Holidays:** one sentence under the kinds of day, the same everywhere, once there is an own place | `index.html`: `holidayNote` |
| **"Hamburg has the longest trip at all good places."** under "On average / Longest trip", from three places on | `main.js`: `renderLongestAtGood`; `regionmap.js`: `longestNearBest` |
| **"15 more minutes for each change"**, a box under "Show", off at first | see below |
| **Only the most unusual line** on the short card, the others behind "More" | `main.js`: `sortedOut`; `settings.js`: `unusualFrom` |

Whether the short card is the standard is left as it is.

**A new line for the short card** is an object `{ key, html, unusual }` in the list given to `sortedOut`. `unusual` is 1 minus the share of tiles where the line stands. From 0.8 on it may stay on the card, 1 is for "the time itself may be wrong".

## Checks

`checks/site/words_check.js` (laptop and phone), `laptop_card_check.js` and `week_check.js` pass. `example=off` is no longer needed in the older checks, because `serve.js` takes the example out. `laptop_card_check.js` first closes the strip of the trials, which lay where it taps.

These fail in the same way with and without this patch, so they are not touched here: `card_steady` (the town now stands above the time), `trial_guide` for `week`, `back` and `ticket`; and, tried one state earlier, `short_card`, `changes` (six places on the phone), `link` and `way_back`.

## Limits

- **Holidays:** "often closer to Sunday's" was looked up for the countries in doubt, not counted. Loosest in Iceland (city buses run Sunday's timetable, country buses Saturday's), Lithuania (sometimes Saturday's) and Great Britain (buses Sunday's, trains mixed). Clearly wrong nowhere.
- **Cancelled trips, 3%:** tried with Germany's timetable only; the sentence says so.
- **Longest trip:** good places are tiles within 15 minutes of the best average around the places. The sentence stands only when all single times there are in memory anyway and the same place leads by 10 minutes or more on each of them. Those are the tiles of the zoom shown, down to one in seven, not every single one. Nothing is calculated or loaded for it.
- **Missing neighbours:** Russia, Belarus and the smallest countries are left out. A country drops out of the sentence when `countries.json` holds it under the key in `NEIGHBOURS`.

## "15 more minutes for each change"

A box under "Show", off at first, for own places and ready-made lists alike: the page searches a list's places like own ones, so no exception is needed. No new file. The engine takes 7.5 minutes more for getting off and for boarding; the first boarding stays free, and a change on foot counts too. Each place is searched again when the box is turned, like for another day, and both results are kept.

`main.js`: `state.changeTime`, `keyOf`; `regionsearch.js`: `longerRows`; `settings.js`: `CHANGE_TIMES`, `longerChangeSeconds`. In links: `changetime=longer` (`changes=` belongs to a trial).

**How exact it is.** The shared table holds the rides good trips use at **normal** change times; some that are best with longer changes are missing. Against a search over the complete timetable of the same version, trips from Monday to Thursday, all hours but the night:

| Start | Points | More than 5 min too long, normal | With 15 more minutes | Largest |
|---|---|---|---|---|
| Göttingen, Germany | 277 | 0% | 0% | 3 min |
| Winterberg, Germany, small town | 277 | 0% | 8.7% | 11 min |
| Brno, Czechia | 305 | 0% | 0.3% | 5 min |
| Klatovy, Czechia, small town | 305 | 0% | 0% | 0 min |
| Lleida, Spain | 262 | 0% | 0% | 4 min |
| Tortosa, Spain, small town | 262 | 0.4% | 0.4% | 13 min |
| Tartu, Estonia, few trains | 232 | 0% | 0% | 0 min |
| Viljandi, Estonia, small town, few trains | 232 | 0% | 0% | 0 min |

The median difference is 0 everywhere. Points lie in and around ten to twelve towns of the same country. Lleida has one point where the page is 21 minutes shorter than the complete search, with normal changes too; not looked into.

A few large stations already have half an hour for each part of a change; there the engine's limit (30:45) allows less than 15 minutes more. Exact times would need a second shared table (about 1.3 MB) for every timetable.
