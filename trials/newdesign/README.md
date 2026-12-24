# Trial "newdesign": the page as one sentence in four lines

Where from? When? How? Which areas? Each line opens its setting; the map answers at once and "Done" only closes. Off by default.

- On: `docs/trial/index.html#trials=1&newdesign=on`, or in the list of trials (the page loads again). Off: the same with `newdesign=off`.
- To try it without touching one's own places: `#trials=1&newdesign=on&places=three` opens Kassel, Leipzig and Hannover, `&places=none` the empty page. "Back to my places" ends that.
- `web/newdesign.js` and `web/newdesign.css`: the frame, the words of the lines, the small state on a phone, the "i" with the sources, the list of gaps. Both are loaded only while the trial is on. The module moves the elements of the present page under the line they belong to, so everything they do stays as it is.
- `web/newpicker.js`: the reworked trip picker with one row of hours, the slider "Time range" and the signs for the parts of the day.
- The row of hours scrolls by itself, in the browser's own way; the script only reads where it stands and never moves it while it may still be moving. That is what made it stop at a wrong hour in Safari before. It holds 21 days of hours, so it need not be set back to its middle after each swing.
- A range means the same for leaving and arriving: 17:00 ± 1 h is 16:00 to 18:59, both ways.
- Check of the picker alone: `node checks/site/newpicker_check.js <site folder> [chromium|firefox|webkit] [phone|laptop] [swings]`.
- `web/main.js` calls the design where `design` is not null, and hands over what it needs in `designParts()`. Nothing else knows about it.
- Check: `node checks/site/newdesign_check.js docs trial/ 375|390|1280 first|settings|places|list|all [folder for pictures]`; every part takes about a minute, the list of 49 up to three.

Not built yet, and left out of the page: "near a city of", a surcharge for each change, night colours of its own.

"Arrive by" counts from Monday to Thursday, with up to 12 places on a laptop and 6 on a phone (`web/arriveby.js`, `prototype/arrivals.c`; how it was checked stands in `trials/arrive-by/` of the branch it comes from). Otherwise the tab is grey and says why.
