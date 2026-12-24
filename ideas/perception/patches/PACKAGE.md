# Five repairs in one patch

`package.patch`, made for e61d6e95 (interface). Apply with `git apply ideas/perception/patches/package.patch`. None of the five is a trial: each corrects a fault, for everybody. The single patches beside it are made for 1757ce92.

| Repair | What to look at | Test |
|---|---|---|
| **say-loading** | On a slow line, first place: the line at the top says "Loading timetables · 12 MB so far" while loading, not "Calculating" | by hand, line slowed in the browser |
| **namesakes** | Search "Walheim" or "Kehl": several places of the same name appear, each with a town nearby ("Kehl, train station near Kehl Bahnhof") | `measure/namesakes.mjs`, `checks/search_order.mjs` |
| **honest-legend** | Add a second place: until the map is done the legend says "To at least 1 of your 2 places so far", then "To your places" | `measure/mixed.mjs`, `measure/stuck.mjs` |
| **moving-bar** | A list of 12 or more on a phone: the bar moves while the places are prepared, instead of standing at 0% | `measure/stillbar.mjs 14 phone` |
| **near-miss** (from the games and film session) | Phone: a tap by finger just beside the coast chooses the nearest tile; dragging and pinching choose nothing | `trials/games-film/near-miss-check.js` on claude/ideas-games-film |

Where it met the interface work: a tap on a named town or on the ring of a place still means exactly that one; near-miss acts only where a finger hits no tile. The move of the map for a covered tile (trial "tapped") should also follow a near-miss tap; read in the code, not tried with that trial switched on.

The tests in `measure/` need the packed page on a local server, address `http://localhost:PORT/trial/`, PORT from the environment.

On this state all tests above passed, in Chromium with every trial off: names 11 searches, search order all ok, legend never early (2 pairs, 16 situations), bar at most 1.3 s still, near-miss 48 of 48 taps, 18 drags and 12 pinches without a choice, no script errors.

Not tested: Safari, Firefox, real devices. `come-back.patch` is not in it.

Afterwards, separately: `single-bar.patch`, one line, made to go on top of the package, after it. With a single place the bar moves instead of standing at 50% (`measure/silence.mjs`, section 26). Accepted, it belongs to the package.

`own-first.patch`, three lines in `regionmap.js`, after the two above. With a single place the area around it gets its colours first (section 27). To see it: whole Germany in view, tap Rostock. Accepted; goes into the step after the interface step. It fits 9ecfc044 as it is, without the two patches above.

`link-hours.patch`, `main.js`, made for 9ecfc044 (`link-hours-interface.patch`: the same for the interface page 56b66084, where it also covers the trial "Now"; run there: all four cases and "Now" as they should be): a note when a copied link shows other times than the sender sees (section 28). To see it: load a ready-made list, change a part of the day, press "Copy link". Accepted, goes in together with `own-first.patch`.

`two-tabs.patch`, `main.js`, made for 56b66084: a list saved in one tab no longer vanishes when something is pressed in another (section 29). To see it: open the page twice, save a list in the first tab, press To in the second, reload. Accepted, goes in with the two above. For 9ecfc044 without the interface page it needs fitting by hand.

`updated-map.patch`, `main.js` and `settings.js`, made for 56b66084, trial "Updated map", off by default: visitors with places of their own are told once after an update that times have changed (section 30). A suggestion for the owner, not accepted yet. If wanted, it has to go live no later than the new data.

`long-walk.patch`, `main.js`, `regionmap.js`, `tileworker.js` and `settings.js`, renewed for bf719b06 (24 December), fits 099ef3f8 and 422363ed too, trial `longwalk=on`, off by default: the card names a walk of 1½ hours or more at the tapped tile (section 33). To see it: Frankfurt as the place, "From", tap 49.380, 12.022. The limit is `LONG_WALK_SECONDS` in `main.js`.

`card-now.patch`, `main.js`, `regionmap.js`, `settings.js` and `style.css`, made for bf719b06, trial `cardnow=on`, off by default: the card shows "about 2 h 05" at once and then the exact time (section 34). To see it: one place, zoom out, wait, tap a spot not tapped before. Not together with `long-walk.patch` without fitting by hand.

`views-first.patch`, `main.js`, `regionmap.js`, `regionsearch.js` and `settings.js`, made for bf030026, two trials, off by default: `viewsfirst=on` finishes the view for every place before anything out of view, `evenbar=on` lets the bar count what is coloured (section 35). To see it: two places, zoom in on one of them, change the direction. Touches the order of the searches, so it needs the site's own checks before it goes live, and a look at memory on a real iPhone.

**hear-the-map.patch** (decided for everyone, the harp, not a trial): new files `hear.js` and `checks/site/hear_check.js`, a few lines in `main.js`, `index.html` and `style.css`, in `web/` and `docs/trial/`. Made for 30e45236; goes in before or after `other-direction.patch`. Section 38.

**hear-keys.patch**: two small changes in `web/main.js`, only after `hear-the-map.patch` and the browser session's `2-words-and-keys.patch`: the notes follow the arrow keys, and the hint says so.

With all of them there is one clash, in `main.js`, the line `if (what === "done") {`: both `renderWordsSoon();` and `ahead.viewIsComplete();` belong in it.

**other-direction.patch** (decided for everyone, not a trial): new files `ahead.js` and `checks/site/ahead_check.js`, changes in `main.js`, `regionmap.js` and `settings.js`, in `web/` and `docs/trial/`. Made for 30e45236. If `regionmap.js` or `main.js` changes, `docs/trial` must be packed again from `web/`. To see it: one place, wait about ten seconds, press "to". Section 6.
