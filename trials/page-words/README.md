# Example, sentences and small rules on the page

A patch for `web/` against commit 0db21335 of `claude/equal-countries-ui`: `git apply trials/page-words/page-words.patch`. Tried on the packed trial page, phone and laptop, with `checks/site/words_check.js`.

## What is in it

| Point | Where |
|---|---|
| **Example (Berlin) at the start**, no button. Marked in the note, the legend and the panel. Gone with the first own place; never with own places, a list link, a spot link, data saving, or when the last visit ended with another direction, day or ticket. Never kept | `main.js`: `wantsExample`, `showExampleView`, `showExample`, `endExample`; `regionmap.js`: `bringExample`, `isExample` |
| **Sentences:** "by timetable" (legend, laptop); main station first (first step under Places); "Give them 0.5" (beside the weights, from two places on); trip you know (card, behind "More", where the wait is named); cancelled trips and missing neighbours (explanations) | `main.js`, `coverage.js` |
| **Holidays:** one sentence under the kinds of day, the same everywhere, once there is an own place | `index.html`: `holidayNote` |
| **"Hamburg has the longest trip at all good places."** under "On average / Longest trip", from three places on | `main.js`: `renderLongestAtGood`; `regionmap.js`: `longestNearBest` |
| **"15 more minutes for each change"**, a box under "Show", off at first | see below |
| **The strip of the trials:** the example does not count as a place; "Show me" switches a trial that is on by default on, not off; whoever had no place sees the example again afterwards | `main.js`: `showGuide`, `endGuide` |
| **Only the most unusual line** on the card, the others behind "More" | `main.js`: `sortedOut`; `settings.js`: `unusualFrom`, `mostUnusualLines` |

The trial switches `example` and `shortcard` stay, now on by default.

**A new line for the card** is an object `{ key, html, unusual }` in the list given to `sortedOut`. `unusual` is 1 minus the share of tiles where the line stands. From 0.8 on it may stay on the card, 1 is for "the time itself may be wrong".

**Checks that begin with an empty page** need `&example=off` in the address. Done in all ten. Run on this patch packed on 0db21335 by the script of this trial, not by `pack_trial.py`: all pass, after three repairs in the checks and one on the page. `laptop_card` and `second_list` first close the strip of the trials, which lay where they tap; `fairness_page` waits for the times themselves, not for the room kept for them. On the page, the line of the trial "wait" stands on the short card again. `fairness_page` on the phone takes 6 minutes.

## The example's file

`node prototype/make_example.mjs <site folder> trial/` after every packing. It writes one file (6.1 MB) into `tiles/` and names it in the regions' `index.json`. The file only counts for the timetables and tiles it was made with; without a fitting one the page starts empty, as before.

Loaded until about 6 seconds after the map is complete, on the phone: 27 MB with the example, 53 MB with a first place today; on the laptop 29 instead of 60 MB (a server on the same machine; the example alone is 6.1 MB, and no region's timetable is loaded).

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
