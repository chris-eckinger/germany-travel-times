# Trial "newdesign": the page as one sentence in four lines

Where from? When? How? Which areas? Each line opens its setting; the map answers at once and "Done" only closes. Off by default.

- On: `docs/trial/index.html#trials=1&newdesign=on`, or in the list of trials (the page loads again). Off: the same with `newdesign=off`.
- To try it without touching one's own places: `#trials=1&newdesign=on&places=three` opens Kassel, Leipzig and Hannover, `&places=none` the empty page. "Back to my places" ends that.
- `web/newdesign.js` and `web/newdesign.css`: the frame, the words of the lines, the small state on a phone, the "i" with the sources, the list of gaps. Both are loaded only while the trial is on. The module moves the elements of the present page under the line they belong to, so everything they do stays as it is.
- `web/listpanel.js`: the places and lists inside "Where from?". The name of the list on top opens all lists; a tap on a place's name shows it alone, for lists of any length (`alone` in main.js); its weight opens name, weight and "Show on the map"; saving and renaming ask in the panel; "Undo" for 15 seconds takes the place of questions. What it does with the lists is `designLists` in main.js. A changed list keeps its name, also after a reload.
- A long list keeps only sums, no times of single places. One place of it alone is therefore one small search: first colours after 1 to 2 s, all after 2 to 7 s. The sums stay, so all places are back in half a second (2 s on a phone).
- `web/newpicker.js`: the reworked trip picker with one row of hours, the slider "Time range" and the signs for the parts of the day.
- The row of hours scrolls by itself, in the browser's own way; the script only reads where it stands and never moves it while it may still be moving. That is what made it stop at a wrong hour in Safari before. It holds 21 days of hours, so it need not be set back to its middle after each swing.
- A range means the same for leaving and arriving: 17:00 ± 1 h is 16:00 to 18:59, both ways.
- Check of the picker alone: `node checks/site/newpicker_check.js <site folder> [chromium|firefox|webkit] [phone|laptop] [swings]`.
- "⋯" shows rows with a line of explanation; each opens in the same place, "‹ More" leads back. A row is there only while its part has something to show: the row "Poster or 3D print" appears as soon as something is put into `#nd-poster`. "Trials" goes when the trials end. Countries, calculations with seconds, and the list of towns are not reached from here.
- "Hear the map" is always on in this design, counted in quarter hours, without its own trial. The trial still chooses another way of counting.
- The title of the legend is the same in the small and the large view. It says the day only when it is not Mon–Thu; the map in words and the printed page always say it.
- A phone held sideways (wider than 700 px, at most 500 px high): the legend stands at the foot of the left bar, and an open setting has the bar for itself.
- "Show all your places": a place under search, card, legend or panel does not count as in view (`coversOfMap` in main.js). On a very small phone the four lines give way first.
- The map in words stands right after the map, for screen readers only, without a button, and does not announce itself. It is written when the browser is idle, or at once when reading focus comes to it; with data saving on, only then. Cost: 3 KB of script and the 121 KB list of towns (compressed), once; the text itself 15 to 55 ms on the test computer after each move of the map.
- `web/main.js` calls the design where `design` is not null, and hands over what it needs in `designParts()`. Nothing else knows about it.
- Check: `node checks/site/newdesign_check.js docs trial/ 320|375|390|844|1280 first|settings|places|more|arrive|links|list|all [folder for pictures]`; lists: `node checks/site/list_panel_check.js docs trial/ 390x844|360x640|1280x800 [folder for pictures]`. Every part takes about a minute, the list of 49 up to three.

Not built yet, and left out of the page: "near a city of", night colours of its own.

"Arrive by" counts on all days, with up to 6 places on a laptop and 3 on a phone (`prototype/arrivals.c`; how it was checked stands in `trials/arrive-by/` of the branch it comes from). Otherwise the tab is grey and says why.

## Published beside the live page

`python3 prototype/share_with_page.py docs/trial <the page for everyone> <target>` makes a trial that reads the country files of the page for everyone (`../page/`) and brings only its code, its small lists and the residents nearby (`tiles/around-*`): 9.2 MB instead of 245. A full copy would take the site over the 1 GB of GitHub Pages. Run it again whenever the live page gets other country files.
