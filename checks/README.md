# Checks for the new engine

Every check is one command, run from the project folder. Each ends with a line that starts with `PASSED` or `FAILED` and exits with an error code when it fails. They need Node 18 or newer; the Python scripts need `numpy`. The checks on real data read `data/built/native/` (`prep/README.md`) and `data/walking/` (`walking/README.md`).

Build the engine first (clang with the WebAssembly target and wasm-ld):

```
sh engine/build.sh
```

## The checks

| Command | What it confirms | Time here |
|---|---|---|
| `node checks/starter_regression.mjs` | The new engine, used in the starter's simplified setup, gives the results recorded in `starter/fixtures/expected.json`: the five check trips and both whole-day results. | 10 s |
| `node checks/small_cases.mjs` | On 3,000 small made-up timetables the engine agrees with the plain search for every station and many moments, for door-to-door tile values, and the two directions mirror each other. This is the only check with three different service days as yesterday, today and tomorrow, and with zero-second rides, forbidden boarding or alighting, and long rides. Arguments: number of timetables, seed. | 20 s |
| `node checks/symmetry.mjs 1 weekday` | Symmetry (`TECHNICAL-NOTES.md`, section 8, step 1, check 2) on the real data: 1,000 station pairs × 24 hours. Arguments: seed; `weekday`, `friday`, `saturday` or `sunday` (each with its own tables for yesterday, today and tomorrow, footpaths on real paths), or `starter`. | 3 min |
| `node --max-old-space-size=6000 checks/independent.mjs 1 weekday` | Independent check (check 3) on the real data: 200 samples of (station, minute) per direction against the plain search, plus one sample per ride of 65,535 s or more. Same arguments as the symmetry check. Needs up to 4 GB of memory. | 3 min |
| `sh checks/frankfurt_matrix.sh` | Not a check by itself: door to door for the 948 Frankfurt tiles on the real data, every tile as the place, direction "to the place", Monday–Thursday, three processes. Writes `checks/build/frankfurt/full-part-*`. | 17 min |
| `python3 -I checks/frankfurt_compare.py` | Frankfurt map (check 4): that matrix against the hourly matrix inside the old map, the four targets. | 1 min |
| `python3 -I checks/tile_shortcut.py` | Tile shortcut (check 5): the shortcut against the exact rule on that matrix. | 20 s |
| `node --max-old-space-size=6000 checks/ticket_modes.mjs` | The website's "D-Ticket only" setting: for two places (Frankfurt Hbf, München Hbf; direction "to the place") all tiles by the exact rule, with all connections and with D-Ticket only. No value may be smaller with D-Ticket only; a far pair must be at least 60 minutes slower and still connected; a local pair must be unchanged. | 25 s |
| `cc -O1 -g -fsanitize=address,undefined -o checks/build/walks_small_cases checks/walks_small_cases.c -lm && checks/build/walks_small_cases 250` | The fast step from stations to tiles (`engine/walks.c`) gives the values of `evaluate_tiles` on made-up extreme cases, and hands back the walks as they were put in. | 20 s |
| `node checks/three_tables.mjs` | Three separately loaded, cut tables give the same result as one shared table; reports the engine memory of both cases. | 30 s |
| `node --max-old-space-size=6000 checks/place_coverage.mjs data/walking/germany 50.1990 8.5871 checks/build/coverage/after`, then `python3 -I checks/place_coverage_count.py checks/build/coverage/after` | Not a check by itself: one place, direction "to", all four kinds of day, every tile of Germany; counts tiles and residents without a connection in any hour and with a mean above 12 hours. Figures in `walking/README.md`. | 2 min |
| `node prestore_lists.mjs --tile-set mixed --exact-folder FOLDER`, then `node checks/prestored_accuracy.mjs FOLDER 0 1 prestored-mixed` (the exact sums take 14 GB) | The ready-made results of the prestored lists (`data/prestored-mixed/`), read with the page's own reader (`web/listfile.js`), against the exact sums the same run wrote into FOLDER: per file the share of hourly values, and of the tiles as the page first shows them, that land in the same colour step; also the share within 2 minutes and the largest difference. Passes when every file keeps at least 95% of its values in their colour step (the owner's rule in `DECISIONS.md`). `PART PARTS` splits the work, e.g. `0 2` and `1 2`. | 27 min + 12 min |
| `node checks/native_matches_wasm.mjs` | The native program and the WebAssembly engine give the same hourly values. Run `node checks/unpack_starter_data.mjs` once before it. | 1 min |
| `node --max-old-space-size=8000 checks/compare_with_before.mjs` | The search gives the same list of pairs at every station as the engine of the checkpoint ef12151, for 64 calculations (six places, both directions, four kinds of day; "D-Ticket only" for two places). Also reports how far the checkpoint's tile values (12 sampling moments) are from the values now (mean over every second). | 10 min |
| `node --max-old-space-size=8000 checks/every_second_mean.mjs` | The hourly mean over every second, as the tile step forms it, equals a plain second-by-second recount for every 499th tile, in the same 64 calculations. | 8 min |
| `node checks/countries_join.mjs <site folder> <kind> all\|deutschlandticket <file> <country>` then `python3 -I checks/countries_join.py <file> <kind> all\|deutschlandticket` | The timetable the page puts together from several countries is, hop by hop, the one joined independently from the unpacked files. Both read the same list of joined trips, so it cannot find a wrong pair | about 15 s for each kind of day |
| `node --max-old-space-size=3500 checks/wide_trips.mjs <site folder> <engine.wasm of before, or a commit>` | The 23-bit trip numbers: the same profiles and hourly values as the engine of before, for Germany alone and with every country of the site, four kinds of day, both ticket modes, both directions; and the whole timetable twice side by side (up to 2 million trips) gives in both halves what one gives. With trip numbers cut to 20 bits on purpose the second part fails. With 14 countries the doubled timetable has more stations than the engine holds: run `doubled` with `COUNTRIES=luxembourg,netherlands,denmark,belgium,czechia,sweden` in front. With D-Ticket only and many countries it ends with FAILED because most places abroad have no trip with that ticket, even when all values are the same: read the lines | 3-6 minutes for each kind of day, ticket mode and `same` or `doubled` |
| `node checks/countries_chains.mjs [<site folder> <commit>]` | Many countries joined, on small made-up ones with known answers: countries reached through others, switching on and off, one number for a station of three countries in every order of the links, contradicting links, a group of three countries, a train through four in all sixteen choices. With a site folder: station numbers, footpaths and all eight timetables are byte for byte those of the given commit | 1 s; about 1 minute with a site |
| `node --max-old-space-size=5000 checks/countries_tiles.mjs <site folder> [<country>]` | One country with small tiles beside others with the large ones only: every tile has exactly the entries it has when all are fine or all are coarse | under 1 minute |
| `node checks/refine_tiles.mjs` | A country gets its small tiles while the page runs: with a made-up engine, every tile keeps its value until the new ones are there, then everything is as if begun with the small tiles; nothing is calculated twice; kept results name the kind of tiles | 1 s |
| `python3 -I checks/countries_doubles.py <kind of day> <country> …` | Trains and buses that are still there twice with these countries on, from the packaged files; read what it lists | about 1 minute |
| `python3 -I checks/countries_lost.py <country> <country> …` | No ride inside a country may get lost or slower because its trip was joined with, or replaced by, one of another file. For every link and every group, before publishing | 1-3 minutes |
| `python3 -I checks/countries_walks.py <first> <second>` | No walk across a border is shorter than the straight line | seconds |
| `python3 -I checks/countries_ticket_lines.py <country> …` | The lines of a country's own files that count for the Deutschlandticket on at least one ride. No long-distance train may be among them; read it for every new country | seconds |
| `python3 -I checks/countries_through.py <kind of day> <from> <to> <country> …` | The trains between two places (patterns of station names) without a change, each with its whole run and where it comes from | about 1 minute |
| `python3 -I checks/countries_seams.py germany <country>` | Lists every trip put together at a border and marks those that turn back, change kind or line, or stand long; shares no code with the joining. RE11 stands in Trier are real and stay marked | a few seconds |
| `node checks/engine_limit.mjs` | How many engines run side by side on phones, small and large computers, with Germany alone and with every country | 1 s |
| `node checks/site/old_browser_check.js <site folder>` | A browser without WebAssembly SIMD, which the engine needs, gets a plain sentence instead of a page that waits | 10 s |
| `node checks/site/unchanged_check.js <site before> <site after> [laptop\|phone]` | With no country on, all tiles and shown values of four views are the same as before | about 3 minutes a size |
| `node checks/site/download_check.js [laptop\|phone]` | A file that goes silent in the middle, once or always, or comes slowly but steadily: retry, message with "Try again", an address that names only countries | about 4 minutes a size |
| `node checks/site/country_check.js <country> [laptop\|phone]` | A country in the page: switching on and off, values across the border, D-Ticket, kept results, links, lists, fallbacks | about 4 minutes a size |
| `python3 -I checks/country_native.py <country> <latitude> <longitude> <output file> [kind of day]` | One place of a country that stands alone, by the native program from the country's own files; `country_check.js` runs it for such countries and compares all 24 hourly values of every tile with the page | 3 s |
| `node checks/site/small_tiles_check.js` | A country with large tiles gets its small ones in the page: the picture stays until their values are there, changes once, equals a page that starts with them, nothing calculated twice, also after a reload; a place added there. Needs Luxembourg and the Netherlands in the site | 8 to 9 min on a busy machine |
| `node checks/site/capacity_check.js laptop\|phone [near\|everywhere]` | How many countries a page can hold: seconds and memory with more and more countries on | half an hour |
| `python3 -I checks/additional_set_standin.py <published site> <stand-in> [<country> <south> <west> <north> <east>]` | Not a check by itself: cuts an additional set (`TECHNICAL-NOTES.md` 14.8) out of a published country, for the next two. Never publish it | 10 s |
| `node checks/additional_set.mjs <stand-in> <folder> whole\|real-walks\|rule <kind> coarse\|fine [deutschlandticket]`, all three, then `… compare <kind> coarse\|fine [deutschlandticket]` | The whole country and the country with its set give the same value for every tile and hour (7 places, both directions); lists what the straight lines between their stops change | 1-2 minutes each |
| `python3 -I checks/additional_set_whole.py <site with a set> <folder>`, then `additional_set.mjs <folder> <results> whole\|rule <kind> coarse\|fine` and `… compare …` | The same for a real set: country and set merged in Python, without the page's code, against what the page puts together. The merged country may not be published | 1 minute, then 1-3 minutes each |
| `node checks/site/additional_set_check.js <stand-in> [laptop\|phone]` | One box for both, licence and credits apart, every file of the set missing or broken, names of kept results, small tiles while the page runs | about 5 minutes a size |
| `node checks/site/kept_searches_check.js [chromium\|firefox\|webkit]` | The store for finished searches: every byte back, limit, oldest first, old versions, damaged entries, two tabs at once, clearing during a write, no storage, no room. |
| `node checks/site/kept_lists_check.js [chromium\|firefox\|webkit] [phone]` | Long lists kept between visits, on the files of `docs/trial`: sums and gaps bit for bit as worked out anew, partly kept views, one place taken out, added or weighted otherwise, other timetables, clearing, no storage, a storage that does not answer, a list left half finished, a visit without the additional timetables (nothing is removed), a storage that answers late, kept pieces and tile files that cannot be read. About 10 minutes. With `days` at the end instead: all four kinds of day, both directions, all connections and the D-Ticket, and switches between them; about 25 minutes. |
| `node checks/site/two_tabs_check.js <folder with the packed page> [laptop\|phone]` | Two tabs of one browser with a list of 49 places: worked out at once and stored once, loaded again without a calculation, a place taken out in one tab, everything deleted in one tab. The pictures equal those worked out anew in an empty browser, and the page reports no error. About 8 minutes. |
| `node checks/site/slow_storage_check.js <site folder> [page] [chromium\|firefox\|webkit]` | The browser's storage is slow or never answers: the map is finished all the same, also when a place is taken out and put back meanwhile. |
| `node checks/site/late_walks_check.js <site folder> [laptop\|phone] [chromium\|firefox\|webkit]` | A place is taken out while its walks are still being worked out, then put back or replaced: the map is finished all the same. |
| `node checks/site/ahead_check.js <site folder> <page> [laptop\|phone] [rounds]` | The other direction worked out in advance: there at once after the press, with the same value in every tile in view; not begun with data saving, on a mobile network, a low battery, little memory, too many places or for the example; any action stops it; random changes meanwhile leave no wrong value and no map that never finishes. |
| `node checks/site/slow_line_memory_check.js <site folder> <page> [laptop\|phone] [places] [MB per second] [remove]` | Several places on a slow line: the highest memory of the browser, when the map is half coloured and complete; `remove`: places taken out halfway, and the map still finishes |
| `node checks/site/range_slider_check.js <site folder> [chromium\|firefox\|webkit] [folder for pictures]` | The slider with its two handles: by mouse, finger and keyboard, its words, a link, a reload; the handles never cross, and nothing is calculated anew. |
| `node checks/rest_greys.mjs [--make]` | The three greys of the tiles that "Show tiles" leaves out: how far each stands from every colour of the scale, on the map and with colour blindness. `--make` prints a new table after a change of the colours. |
| `node checks/site/newdesign_check.js <site folder> <page> 375\|390\|1280 first\|settings\|places\|list\|all [folder for pictures]` | Trial "newdesign": the page used like a visitor does, from the first place to a list of 49; what the lines say against what the page counts, undo, the small state, pulling with a finger. |
| `node checks/site/when_check.js <site folder> [chromium\|firefox\|webkit]` | The trip picker on phone and laptop and inside the panel: the hours the page counts are those the sentence names; turning over midnight, on a busy page, by mouse, finger and keyboard; own parts of the day, links, reload; "Arrive by" as it will be. |
| `node checks/site/rest_grey_check.js <site folder> [chromium\|firefox\|webkit] [folder for pictures]` | Map, track and legend show the grey that belongs to the edge of the range, and it does not flash during a drag. |
| `node checks/site/residents_filter_check.js <site folder> [chromium\|firefox\|webkit]` | "Residents nearby": the tiles that pass against a count of its own, both filters together, links, the same tab, the keyboard, a file that cannot be loaded. |
| `node checks/site/town_size_check.js <served folder> <page> [folder for pictures]` | The filter "Near a city of", its size: the colours against the towns worked out once more, words, card, list, together with the other filters |
| `node checks/site/towns_as_list_check.js <served folder> <page> [folder for pictures]` | "Towns as a list" in the new design: the way in, order, rows, stars both ways, to a town and back to its row, what is copied. `CASE="phone 3 from"` runs one case |
| `node checks/site/planner_check.js <served folder> <page> [folder for pictures]` | "Open in Google Maps" in the card: address, direction, for whom, new tab, nothing sent before it is pressed |
| `node checks/site/takeaway_check.js <served folder> <page> [folder for the files]` | "Poster or 3D print": files whole, sources named, colours those of the map |
| `node checks/site/night_check.js <served folder> <page> [folder for pictures]` | Night colours: switched while the page is open, the tiles keep their colours, every word of every panel can be read, saved picture and paper stay light |
| `node --max-old-space-size=6000 checks/site/near_city_check.js <served folder> <page> <folder with cities-*.bin> [folder for pictures]` | The filter "Near a city of", its minutes: the colours against the uncut lists, the stops of the size, what is loaded, words, failure |
| `node checks/site/kept_picture_check.js [chromium\|firefox\|webkit] [module]` | The colours of the last visit: shown before any value is there, the same pixels afterwards, never for another view, gone after "Delete them". |
| `node checks/site/arrivals_check.js <site folder> trial/ [laptop or phone] [saturday]`, `node checks/site/arrivals_modes_check.js <site folder> trial/` | "Arrive by": hours of leaving and of arrival never stand under each other's name; average, longest trip, one place alone and fairness against a plain sum. With `ask=<file>` the first writes the questions for the recount: `arrivals_timetable.mjs`, then `arrivals_recount.c`, then `arrivals_compare.py`. |
| `node checks/site/failed_files_check.js <site folder>` | Files that do not arrive on the page by regions: told in plain words, and "Try again" finishes the work. |
| `node checks/site/region_expiry_check.js <site folder>` | The page by regions: a country whose last day (`shown_until`) has passed is covered, cannot be chosen, and its places wait. |
| `node checks/site/same_values_check.js <served folder> <page> <other page>` | Two pages show the same travel times at 18 spots, for one place, three places and a list of 49, from and to them: the page for everyone and a trial that reads its country files. About 25 minutes. |
| `node checks/site/updated_site_check.js <site folder>` | The site is updated while the page by regions is open: it says so and offers to load afresh; a missing file or a failed connection is told as before. |
| `site/cities_check.js` | The city in front of a stop that does not name it, on the card, in the list and in the search; ten cities outside Germany; stops just beyond a city keep their name; a kept place keeps its old name |
| `site/slow_storage_check.js` | The browser's storage slow or silent: the map is finished all the same, also with a place taken out and put back meanwhile. `<site folder> [page] [browser]` |
| `site/laptop_card_check.js` | The card on the map: the controls stay in place, a spot under the card comes out in one move, elsewhere the map stays. `<site folder> <page>` |
| `site/share_page_check.js`, `site/share_rule_check.mjs` | Trial "Who shares the ride?": a sentence for every hour, there and back; the rule on made-up trips. `<site folder> <page> [laptop\|phone]`; `<folder with share.js>` |
| `site/meeting_end_check.js` | Trial "When should the meeting end?": the minutes against a slow sum over the same trips. `<site folder> <page> [laptop\|phone]` |
| `site/company_page_check.js` | Trial "How many travel together?": seconds until the answer, and the sentence, for 5, 12 or 49 places. `<site folder> <page> <laptop\|phone> <places, e.g. 5,12,49>` |
| `site/last_trip_check.js` | The sentence on the last trip, there and back, for 26 pairs of places (short, long, over a border, rare lines) against the page's own single trips. `<site folder> <page> [weekday\|friday]` |
| `site/late_name_check.js` | A spot tapped before the walks of its area are there gets the name of its stop when they come, instead of keeping its coordinates. `<site folder> <page> [phone\|laptop]` |
| `site/held_map_check.js` | The map dragged and then held for good (a mouse button let go outside the window): the calculation finishes all the same. `<site folder> <page> [laptop\|phone]` |
| `site/card_room_check.js` | The open card ends above the legend and scrolls inside; names above their rings, times at the rings only with several places. `<site folder> <page>` |
| `site/station_early_check.js` | A main station tapped before walks and station lists are there gets its name by itself. `<folder with the packed page, vendor/ in it> [phone\|laptop]` |
| `site/station_names_check.js` | A tap on a main station names the station (30 of 31; not Dublin Connolly). `<folder with the packed page, vendor/ in it> [phone\|laptop]` |
| `site/no_stop_check.js` | A tile without a stop within reach on foot says so. `<folder with the packed page, vendor/ in it> [phone\|laptop]` |
| `site/near_walks_check.js` | Close to a place all parts of the page say the same time on foot. `<folder with the packed page, vendor/ in it> [phone\|laptop]` |
| `site/standstill_check.js` | A worker that hangs for good: the page goes on by itself; a slow device or line does not set it off (15 minutes). `<folder with the packed page, vendor/ in it> [phone\|laptop]` |
| `site/lost_worker_check.js` | A worker whose program never arrives: the page finishes all the same or says so. `<folder with the packed page, vendor/ in it> [phone\|laptop]` |
| `site/files_check.js` | Every file the page can ask for is there. `<folder as it will be published>` |
| `site/leave_by_check.js` | "To be there by 22:00: leave by …" (trial leaveby), both ways between the 31 pairs of `leave_by_pairs.json`, against the page's own single trips; the rare cases by the rule alone. `ask=<file>` writes every trip named as a question for `arrivals_recount.c`. `<site folder> <page> [weekday\|friday]` |
| `site/long_card_check.js` | What "More" opens: best hours, rhythm, last trip, way back, week, each by the clock of the place where it happens (London, Helsinki, Köln); and the times at the rings against the card. `<site folder> <page> [phone\|laptop] [folder for pictures]` |
| `site/apart_check.js` | Colour and words agree: every tile of Iceland in view is grey and "not connected", the empty north of joined countries is "over 24 h". `<site folder> <page> [phone\|laptop]` |
| `site/translated_check.js` | A stand-in for a translating browser: the same visit with and without, every text the same, no name taken for a word. `<folder with the page at its root> <chrome\|safari> <laptop\|phone>` |
| `site/words_walk_check.js`, `site/start_walk_check.js` | The map in words and the arrow keys, with places and before the first one. `<folder with the page at its root> <laptop\|phone>` |
| `site/looks.js` | Pictures only: phones held sideways, more contrast, forced colours. `<folder with the page at its root> <folder for pictures> <cases>` |
| `site/names_shared_check.js` | House numbers in the ways of writing of the countries on the map; none, and no "My location", in the saved picture, the printed sheet and the copied text. `<site folder> <page> [folder for pictures]` |
| `site/for_everyone_check.js` | What became regular on 24 Dec 2026, by real finger and real mouse: first tap, ring and name, short card, card on the map, minutes under the finger, "Show tiles" under the colours, the hint when nothing lies in the range, "Clear". `<site folder> <page> phone\|small\|laptop [folder for pictures]` |
| `site/slider_note_check.js` | "Show tiles": the hint on the map when no tile in view is left, at 390, 320 and 1366 pixels; a reload, a new visit; the word of trial `before` when the area is too small for a line. `<site folder> <page> [folder for pictures]` |
| `node checks/site/hear_check.js <served folder> [page in it] [laptop\|phone]` | "Hear the map": nothing loaded and no sound device before the press; silent while moving, struck where one rests, by a tap or an arrow key; moving on breaks it off; the plucks and the line that shows them belong to the time, in all three versions; the line can be hidden; silent over land without times, in a hidden tab and after Stop; off again at the next visit. |
| `node checks/site/hear_count_check.js <served folder> [page in it]` | "Hear the map": every time from 0 to 24 hours told from the recorded sound alone, also as through a small phone with noise; how far the plucks stand apart. 3 minutes. |
| `site/example_check.js` | The Berlin example at the start: marked as one, never kept, gone with the first own place, not with own places, a list link or data saving. The other checks start without it (`serve.js`). `<site folder> <page> <phone or laptop>` |
| `site/trials_check.js` | The frame for trials (`web/trials.js`) with three made-up ideas that are in no page: none registered and the page for everyone, links, two that exclude each other, the example and the way back. Ideas really registered: entry complete, example different with and without. `<site folder> <page> <width>x<height> [folder for pictures]` |
| `site/come_back_check.js` | The view and the card after a reload; places searched before, with times, and "Forget"; "changed" beside a list; the legend's labels whole; nothing left of the trials taken out. `<site folder> <page> <phone or laptop>` |
| `site/remembered_check.js` | Names of places added quickly on a phone; "Longest trip" and "Short and fair" on the next visit. `<site folder> <page>` |
| `site/card_steady_check.js` | The card right after a tap: an answer at once, no half average, buttons that hardly slide. `<site folder> <page>` |
| `site/link_check.js` | "Copy link" carries the measure, the part of the day and the slider; somebody else sees the same; old and broken links open as before; the legend names the open list. `<site folder> <page>` |
| `site/own_hours_check.js` | Whoever changes the parts of the day sees it said in the legend, on the card, in "Copy as text", at the link and in a saved picture. `<site folder> <page> [folder for pictures]` |
| `site/share_check.js` | The copied text holds no single person's time and none of the visitor's places, its link opens the spot, and the picture's words are honest. `<site folder> <page>` |
| `site/trial_guide_check.js` | The strip of a trial: every trial has a sentence and an example, "Show me" shows what it promises, the own places come back, a new link switches earlier ones off, what is missing is said. `<site folder> <page> phone\|laptop [folder for pictures] [only=<key>]` |
| `site/tidy_check.js` | Trial "tidy": each thing appears at the step that needs it, and without the trial nothing changes; laptop and phone. `<site folder> <page>` |
| `site/other_letters_check.js` | Towns typed in Greek or Cyrillic letters are found; the table for it is loaded only then. `<site folder> <page>` |
| `site/picture_words_check.js` | A saved picture says whose average it shows, its scale is as strong as the tiles, its address stands there once. `<site folder> <page> [folder for pictures]` |
| `site/sources_check.js` | the line in the legend with the timetable sources in view, at 320, 390 and 1366 px |
| `site/not_here_check.js` | A town or spot without timetables is named as such; a saved picture never says "My location". `<site folder> <page>` |
| `site/town_for_address_check.js` | A saved picture names the town instead of a street, two places of one name say where they are, also in the next visit. `<site folder> <page> [folder for a picture]` |
| `site/printing_check.js` | The printed page shows the map, and printing changes nothing on the page. `<site folder> <page>` |
| `site/search_rows_check.js` | Trials `times=results` and `resultmaps=on` together at 320, 390 and 1280 pixels: nothing over another, no row higher than with the time alone. `<site folder> <page> [folder for pictures]` |
| `site/taps_check.js` | Every tap on the map opens the card of that spot; trial `gaps=near` speaks only where town buses are missing. `<site folder> <page> [rounds]` |
| `site/changes_check.js` | Trial `changes=on`: the differences to the spot tapped before. `<site folder> <page> [folder for pictures]` |
| `site/fourth_list_check.js` | The five links of the fourth list of trials and all of them together, at 390, 320 and 1280 pixels: no error, nothing sticks out. `<site folder> <page> [folder for pictures] [only this width]` |
| `site/main_station_check.mjs` | The five largest cities of every country, cities just across the border and towns of the same name: the right station comes first without the address search. Second names of towns (Bucharest) lead to the same station. `<page folder> [all]` |
| `site/several_places_check.js` | What several places have for everyone: the line "Fairness 77%" against the three times, whereabouts, what changes from spot to spot, the box beside the mouse, one place alone, "Now", the line of the reach before; links of trials that are over. `<site folder> <page> <phone or laptop> [folder for pictures]` |
| `site/second_list_check.js` | The five links of `trials/interface/second-list.md`, each once, then "Reset trials" |
| `node checks/site/switch_check.js <old site folder> <new site folder>` | That a visitor's places, lists, hours, switches and shared links survive the change from one page to the next at the same address, both ways; also “Try again” after a break in the connection. |
| `node checks/site/region_map_sets_check.js <folder with new/ and reference/> [laptop\|phone] [places] [views] [without]` | The region map with an additional set against today's search: every tile in view, 24 hours; also other kinds of day, long lists, and a file of the set that cannot be loaded (settings at the head of the file) |
| `node checks/site/set_failure_check.js <folder above the packed page> <its folder> [laptop\|phone]` | A data file of an additional set fails while the page works: only the set drops out, the view and the places stay, and "Try again" brings it back; the whole site out of reach | two minutes |
| `node checks/site/kept_region_map_check.js [chromium\|firefox\|webkit] [phone]` | The region map with kept searches, on the files of `docs/trial`: the same minutes in every tile as after a new search, no search loaded for a kept place, clearing, no storage, a storage that never answers. Prints times. |
| `node checks/site/limit_check.js` | The page asks before it switches on more countries than a device probably holds | five minutes |
| `node checks/countries_changes.mjs <site folder> [<country>,<country>,… …]` | Every station that several countries know has the change times of the country it lies in, whatever is switched on. Without a selection: each country alone, each two and all | under a minute |
| `node checks/site/slower_tiles.js <countries> <latitude> <longitude> …` | No tile of any country on the map gets slower when another country is switched on: against the country of the starting place alone and against all but one of the countries, for each starting place given, in Germany or in any of the countries; areas accepted by name stand in the file and in `DECISIONS.md` | 1-2 minutes a place |
| `node checks/site/set_places_check.js` | Paris and Lyon as places: no tile slower with the additional set than without it, and times inside the cities and to Germany plausible (`KIND`, `DIRECTION`) | 2 minutes |
| `node checks/site/phone_warning_check.js <site> [<country> [<small country>]]` | A phone is asked before France (or another country named) is switched on, by the box and by a link; the visitor's own choice stays | 1 minute |

The starter's own regression check stays as it is: `cd starter && node checks/engine_regression.mjs`.

## What exactly is compared

**Symmetry.** Both sides are the same quantity: the hourly mean, by the time of leaving station A, of the earliest arrival at station B, capped at 24 hours and rounded to minutes. The "from A" calculation reads it at B, the "to B" calculation reads it at A. They must be equal, not just close. The 1,000 pairs are all combinations of 40 random origins and 25 random destinations, so 65 calculations cover them. A station used as a place means the station and its footpath neighbours (see "footpath extension" below).

**Independent check.** `plain_search.mjs` is a forward earliest-arrival search for one start moment, written separately from the engine: it reads the data streams itself and shares no code with `engine.c`. For each sample the arrival second must be the same as the engine's. Ten random places; per place and direction 20 samples; half of the sample stations come from the whole timetable and half from within 30 km of the place.

**Footpath extension.** With the engine's option `extend_by_footpaths`, every footpath neighbour of a station in the place's access list joins the list, with the walking seconds through that station. Without it the two directions are not mirror images: a trip to the place could start with a footpath to a neighbouring station, but a trip from the place could not. The symmetry and independent checks switch it on. The regression check switches it off, because the starter did not have it.

## Results on the real data (20 December 2026, cloud machine with 4 cores)

Timetable: Monday–Thursday = Wed 13 Jan 2027, Friday = 15 Jan 2027, Saturday = 19 Dec 2026, Sunday = 20 Dec 2026 (`DECISIONS.md`). Footpaths on real paths, footpath extension on.

| Command | Result |
|---|---|
| `node checks/symmetry.mjs 1 weekday` | PASSED: 24,000 values the same in both directions, 22,889 with a usable connection. Engine memory 365 MB. |
| `node checks/symmetry.mjs 1 friday` (tables: Mon–Thu, Friday, Saturday) | PASSED: 24,000 values, 18,812 usable. Engine memory 445 MB. |
| `node --max-old-space-size=6000 checks/independent.mjs 1 weekday` | PASSED: 200 + 200 samples, 197 and 199 with a connection within 24 hours. |
| `node --max-old-space-size=6000 checks/independent.mjs 1 friday` | PASSED: 200 + 200 samples, 160 and 158 with a connection. Engine memory 429 MB. |
| `node --max-old-space-size=6000 checks/independent.mjs 1 sunday` (tables: Saturday, Sunday, Mon–Thu) | PASSED: 200 + 200 samples, 168 and 179 with a connection. Engine memory 453 MB. |
| `node --max-old-space-size=6000 checks/ticket_modes.mjs` | PASSED. To Frankfurt Hbf: of 12,893,160 values (537,215 tiles × 24 hours) none is smaller with D-Ticket only, 93.8% are larger, 4,163 lose their connection. Berlin Hbf tile → Frankfurt Hbf tile at 8–9 h: 261 min with all connections, 600 min with D-Ticket only; Oberursel Bahnhof tile → Frankfurt Hbf tile: 31 min both, all 24 hours the same. To München Hbf: none smaller, 91.6% larger; Hamburg Hbf tile → München Hbf tile at 8–9 h: 369 and 783 min; München Marienplatz tile: 19 min both. Engine memory 365 MB in both settings; search 3.3–3.7 s with all connections, 2.7–3.3 s with D-Ticket only. |
| `node checks/small_cases.mjs` | PASSED: 3,000 timetables, 10,140,808 comparisons. |
| `node prestore_lists.mjs --exact-folder FOLDER`, `node checks/prestored_accuracy.mjs FOLDER 0 2` and `… 1 2` | PASSED, with the engine that takes the mean over every second: 96 files, 242.4 MB (1.67 to 3.81 MB, median 2.66). Same colour step as the exact sums: 98.2% of the hourly values in the median file, 97.5% in the worst (ESN South-East, to, Saturday, D-Ticket only); of the tiles as first shown 99.6% in the median file and 99.5% in the worst. Tiles under 2 hours as first shown: 98.7% and 97.7% over the two halves, 96.3% in the worst file with more than 100 such tiles. Within 2 minutes: 39% of the hourly values in the median file (29 to 46%), because long times are allowed 1%. Largest difference 14.5 min for an hourly value, 9.2 min for a shown value; mean difference at most 0.12 min in a file. With the engine before (12 moments per hour) the files were 239.1 MB and the figures the same within 0.3 points. |
| `python3 -I checks/wrong_stations_live.py docs [<country> …]` | The same for every country on the page, from its packed files; also for a built country's folder. On-demand trips that cross 5 km or more in no time are counted too (`prep/invented_times.py` closes them). `SHOW=1000` lists all. A find is a suspicion: position or time can be the wrong one. Last line before a publish: `open and unexplained: 0`; repairs and explanations go into `countries/<country>-repairs.json` (`prep/repair_stops.py`) | seconds |

**Memory.** "Engine memory" is the size of the WebAssembly memory after the run: Monday–Thursday 365 MB, Friday 429–445 MB, Sunday 453 MB. Natively (`engine/build/tile_matrix`) the peak is 335 MB, 426–437 MB, 307–314 MB (Saturday) and 387–391 MB.

**The ride of 20 hours.** The Sunday table has one hop of 72,000 s, from Harthaus (S) Süd to Harthaus (S) Nord, two stops 118 s apart on foot: an error in the feed. The hop table keeps 16 bits per ride, so the engine now stores such a ride as a mark and keeps the true seconds in a short list per service day (at most 64; `finish_table` takes the lists `long_ride_*` and `long_dwell_*` of the data files). Nothing is cut or dropped. On the real data the hop is never the best choice, so the proof that long rides and long stops are handled correctly is `small_cases.mjs`, which makes rides of 65,000 to 95,000 s and stops of 65,000 to 67,000 s.

**Native seconds per calculation** (scan only, one process, 3 places; `engine/build/tile_matrix ... --first 100 --step 300`): Monday–Thursday 2.30 s to the place and 2.33 s from it; Friday 2.35 and 2.63; Saturday 1.74 and 2.07; Sunday 2.12 and 2.79. With three processes side by side: 2.97–3.15 s. The exact rule for 948 tiles takes 0.004 s per place, the shortcut 0.0003 s.

### Frankfurt map (check 4)

The figures below were recorded on 20 December 2026 with the tile step that took the mean at 12 moments of each hour. Since then the tile step takes the mean over every second (`TECHNICAL-NOTES.md`); the comparison has not been run again with it (17 minutes for the matrix), so the figures may have moved a little.

`sh checks/frankfurt_matrix.sh && python3 -I checks/frankfurt_compare.py` — 948 places × 947 other tiles × 24 hours, 6,344,997 pair-hours under 90 minutes in both. The old matrix is read as [origin, destination, hour]; its value is the mean of the hour's four 15-minute windows of the median travel time, more than 90 minutes counting as 90.

| Figure | Target | Result |
|---|---|---|
| Mean difference (new minus old) | within ±1.5 min | −5.00 min |
| Median absolute difference | ≤ 3 min | 4.0 min |
| Within 5 minutes | ≥ 80% | 60.7% |
| Rank agreement per place, median | ≥ 0.9 | 0.902 |

FAILED on three of four: the new values are lower. By the old value: 0–20 min −0.9, 20–40 min −1.4, 40–60 min −2.4, 60–90 min −6.7. 22.1% of all pair-hours are under 90 minutes only in the new matrix, 1.4% only in the old one.

**Explanation runs** on 53 places (every 18th tile), the deliberate differences switched back:

```
python3 -I checks/frankfurt_variant_inputs.py
I=checks/build/frankfurt/inputs
TILES=$I/tiles-old-rule.raw.bin FOOTPATHS=$I/footpaths-old-rule.raw.bin sh checks/frankfurt_matrix.sh old-access-rule 18
TILES=$I/tiles-old-rule.raw.bin FOOTPATHS=$I/footpaths-old-rule.raw.bin sh checks/frankfurt_matrix.sh old-access-rule-real-walk-extension 18 --direct-walk $I/direct-walk-real-paths.bin
TILES=$I/tiles-old-rule.raw.bin FOOTPATHS=$I/footpaths-old-rule.raw.bin sh checks/frankfurt_matrix.sh old-access-rule-real-walk 18 --direct-walk $I/direct-walk-real-paths.bin --no-footpath-extension
sh checks/frankfurt_matrix.sh real-walk-between-tiles 18 --direct-walk $I/direct-walk-real-paths.bin
sh checks/frankfurt_matrix.sh no-footpath-extension 18 --no-footpath-extension
TILES=$I/tiles-straight-line.raw.bin FOOTPATHS=data/built/native/footpaths.raw.bin sh checks/frankfurt_matrix.sh straight-line-walking 18
python3 -I checks/frankfurt_compare.py full:exact full:every_minute full:cut_at_90 full:old_statistic real-walk-between-tiles no-footpath-extension straight-line-walking \
    old-access-rule old-access-rule:old_statistic old-access-rule-real-walk-extension old-access-rule-real-walk old-access-rule-real-walk:old_statistic
```

| Run (53 places) | Mean | Median abs | Within 5 min | Rank |
|---|---|---|---|---|
| As built | −4.81 | 4.0 | 62.5% | 0.904 |
| One switch: every minute, each capped at 90 minutes | −4.85 | 4.0 | 63.5% | 0.912 |
| One switch: the old statistic (median of 15-minute windows, 90-minute cut-off) | −4.76 | 4.0 | 64.0% | 0.912 |
| One switch: walk between tiles on real paths instead of straight line × 1.33 | −4.50 | 3.0 | 67.0% | 0.910 |
| One switch: no footpath extension | −4.70 | 4.0 | 62.7% | 0.904 |
| One switch: old access rule (only stations within 800 m, counted the old way) | −1.27 | 3.0 | 76.4% | 0.952 |
| Old access rule + old statistic | −1.34 | 2.0 | 78.3% | 0.958 |
| Old access rule + walk between tiles on real paths | −0.95 | 2.0 | 84.7% | 0.970 |
| The same + no footpath extension | −0.49 | 2.0 | 83.3% | 0.970 |
| The same + old statistic | −0.52 | 1.0 | 84.4% | 0.973 |
| For comparison: the new access rule on straight lines × 1.33 instead of real paths | −6.30 | 5.0 | 54.8% | 0.890 |

With the old access rule and the walk between tiles on real paths, all four targets are met. So the miss is accounted for by deliberate differences: almost all of it by the wider access rule (the 3 nearest stations beyond 800 m and the nearest train station; 402 of 948 tiles have no station within 800 m and were walk-only in the old map), a smaller part by the straight-line walk between tiles. The 90-minute cut-off and the median of windows change next to nothing among pairs under 90 minutes. Sampling every 5 minutes instead of every minute changes the mean by 0.03 min (all 948 places). Not switched back: the limit of 4 changes, platforms merged into stations, and the timetable (11 Aug 2026 against Jan 2027; the August feed is gone).

**Signs of a defect** (`python3 -I checks/frankfurt_differences.py full` and `... old-access-rule-real-walk:old_statistic`): none found. Reading the old matrix the other way round fits worse (57.2% within 5 minutes against 60.7%). The offset is the same in every daytime hour (−5.0 to −5.2 from 5h to 19h). In the run closest to the old method the per-tile mean differences sit within ±2 minutes for 86% of places and 84% of origin tiles; 0.2% of pair-hours are more than 20 minutes slower and 0.3% more than 20 minutes faster. The largest per-place difference there is one tile (Hattersheim-Eddersheim, +9.4 min), which looks like a timetable change on its line. A new value can never be above the direct walk.

### Tile shortcut (check 5)

`python3 -I checks/tile_shortcut.py` — 21,546,144 tile-hours (948 places × 947 tiles × 24 hours).

| Figure | Target | Result |
|---|---|---|
| Within 2 minutes of the exact rule | ≥ 95% | 65.7% |
| Mean difference (shortcut minus exact) | under 0.5 min | +0.32 min |

FAILED on the first target. Within 2 minutes: 96.2% where the exact value is under 30 minutes, 82.9% for 30–60, 74.1% for 60–90, 53.4% from 90 minutes up; by hour 75.9% from 9h to 19h, 37.7% from 0h to 4h. Largest differences +113 and −328 minutes. The shortcut reads the station's value for the hour in which the tile is left, not the hour in which the station is reached, and it adds the change slack before the first boarding; both matter most when service is thin. Against the old map the shortcut gives the same four figures as the exact rule (mean −4.95, 60.6% within 5 minutes). The exact rule costs 0.004 s per place for 948 tiles natively, so about 2 s for all 537,215 tiles of Germany (estimated from that, not measured).

## Speed and memory

```
node checks/timing.mjs 5                      # starter data, WebAssembly under Node: seconds per calculation, engine memory, tile evaluation
node checks/unpack_starter_data.mjs           # once: plain data files for the native program
D=checks/build/starter
engine/build/engine_native $D/stations $D/weekday $D/weekday $D/weekday to 154053 38526 218586 187596 96377
engine/build/engine_native $D/stations $D/weekday $D/weekday $D/weekday from 154053 38526 218586 187596 96377
```

The station numbers are Frankfurt Hbf, Berlin Hbf, München Hbf, Flensburg and Garmisch-Partenkirchen in the starter's data.

### The search and the tile step on the real data (20 December 2026)

```
node --max-old-space-size=6000 checks/search_timing.mjs --kind weekday --runs 5      # WebAssembly under Node: search and tile step per place and direction
node checks/search_timing_browser.mjs --kind weekday --runs 5 --places 3             # the same inside headless Chromium, through the page in docs/
```

Both take `--engine FILE` to time another build; the browser one then serves a copy of `docs/` with that engine.

Results of 20 December 2026, all 64 calculations:

- `compare_with_before.mjs`: 256,402,220 pairs compared, no station with other pairs. Tile values, 825,162,240: the 12 sampling moments of the checkpoint are in the same colour step as the mean over every second for 98.51% (per calculation: median 98.61%, worst 96.83%), within 2 minutes for 59.7%, 0.10 minutes longer on average; largest difference 103 minutes, in hours in which the last connection of the day leaves.
- `every_second_mean.mjs`: 1,654,272 values, all the same whole minute as the recount.
- Against a tile step with 240 sampling moments per hour (the engine of commit be8800f compiled with `-DSAMPLES_PER_HOUR=240`, Monday–Thursday and Sunday, 32 calculations, 412,581,120 values): the mean over every second is the same minute for 89.28%, within 1 minute for 99.56%, within 2 for 99.96%, at most 5 minutes apart; same colour step 99.935% (median calculation 99.93%, worst 99.88%).

Seconds on 20 December 2026, cloud machine with 4 cores and other work running on it, WebAssembly, median of 5 (search / tile step). "Before" is the engine of commit b41310f, "checkpoint" ef12151 (the faster search, 12 sampling moments), "now" the mean over every second:

| Monday–Thursday | Node, before | Node, checkpoint | Node, now | Chromium, before | Chromium, checkpoint | Chromium, now |
|---|---|---|---|---|---|---|
| to Berlin Alexanderplatz | 3.19 / 1.34 | 1.20 / 0.86 | 1.20 / 0.90 | 3.16 / 1.47 | 1.18–1.41 / 0.88 | 1.60–1.84 / 0.95–0.99 |
| from Berlin Alexanderplatz | 2.72 / 1.53 | 1.12 / 0.61 | 1.08 / 0.67 | 2.75 / 1.77 | 0.89–0.97 / 0.63–0.69 | 1.17–1.31 / 0.74–0.76 |
| to Oberursel Bahnhof | 3.22 / 1.35 | 1.48 / 0.85 | 1.50 / 0.89 | 2.90 / 1.50 | 1.27–1.52 / 0.90–1.01 | 1.32–1.54 / 0.95–0.97 |
| from Oberursel Bahnhof | 3.43 / 1.59 | 1.40 / 0.62 | 1.01 / 0.67 | 3.39 / 1.78 | 0.90–1.00 / 0.66–0.69 | 0.89–1.01 / 0.71–0.76 |
| to Dobbertin (village) | 2.13 / 1.23 | 1.02 / 0.73 | 1.01 / 0.65 | 2.73 / 1.48 | 0.80–1.05 / 0.75–0.89 | 0.87–1.04 / 0.75–0.77 |
| from Dobbertin (village) | 2.38 / 1.44 | 0.73 / 0.54 | 0.65 / 0.48 | 2.61 / 1.76 | 0.80–1.04 / 0.57–0.67 | 0.78–0.91 / 0.63 |

Node: the three engines in turn within one process. Chromium: one page per engine with 5 calculations each, the checkpoint and "now" twice (both medians given). The search is the same code in the checkpoint and now; where its times differ, the machine was busy. Sunday, Berlin, Node: search 0.86 / 0.58 s (to / from) at the checkpoint and 0.88 / 0.58 now, tile step 0.64 / 0.54 and 0.58 / 0.53. Engine memory after the runs: 365 MB before, 368 MB at the checkpoint and now (Sunday 453 and 456).

## Other files

- `real_data.mjs`: reads the real data files and loads the tables of yesterday, today and tomorrow for a kind of day.
- `frankfurt_variant_inputs.py`: access lists, footpaths and tile-to-tile walks for the explanation runs.
- `frankfurt_differences.py`: where the differences to the old map sit (direction, hours, tiles).
- `engine_host.mjs`: reads the starter's data files, starts the WebAssembly engine and hands the data to it. Shared by the checks.
- `plain_search.mjs`: the plain search.
- `tiles_host.mjs`: the tiles of Germany and one calculation done the way the website does it. Shared by the three scripts above.
- `build/`: unpacked data and outputs. Not committed.

**Browser checks and their server:** `checks/site/serve.js` gives every check a port of its own and makes sure that the page that answers comes from the folder in `SITE_FOLDER`, so several checks can run side by side. On a site without ready-made lists the checks of their files are skipped.
