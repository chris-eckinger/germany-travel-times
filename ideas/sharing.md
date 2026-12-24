# "Copy as text" and "Save as picture", after the owner's correction

24 December 2026. Both had been made so strict that they missed their purpose. The owner's correction: what the visitor copies or saves on purpose may hold every place's name and its exact time, also for one place. The group knows who lives where, and the places need not be anybody's home.

**What stays:** the page sends nothing by itself; no house numbers; "My location" becomes the town; one short line says what is in it.

## Copy as text (`sharing/copy-as-text.patch`), for everyone

    Near Göttingen Theaterstraße
    Tom: 2 h 39
    Mia: 1 h 08
    Lena: 1 h 03
    Average: 1 h 36
    Average times to there by public transport, door to door, Mon–Thu, by day

![The box on a phone](sharing/copy-as-text.jpg)

- Times, order and average are those of the card. With unequal weights: "Average, some count more".
- With one place: its name and its time, no average.
- "Longest trip" gives the same text, as every trip stands in it.
- With more places than the card gives single times for (12, on phones 6) only the average stands there.
- No link: the link to one spot is dropped. The trial "Show a spot to others" is still in the code; this patch only takes "Copy as text" off it.

## Save as picture (`sharing/save-as-picture.patch`, on top of the first), for everyone

- Names as in the list, without house numbers. Before: the town instead of the street or the tapped spot.
- The marker stands where the place is, not in the middle of a field of 2 km. Saving works close in too. If the map shows times at towns, they stay in the picture.
- Line beside the button: "The picture shows your places with their names and where on the map."
- **To keep it a trial,** leave out the change in `web/settings.js` and the line `row.hidden = …`.

## Checked

Made on `claude/equal-countries-ui`, eabdeb21, tried in its trial page in Chromium at phone size, with invented places: `share_check.js` 8 of 8, `town_for_address_check.js` 9 of 9, `picture_words_check.js` 8 of 8. The first two held the old rules and are rewritten in the patches.

**Not checked:** a real phone, the share menu, other browsers, more than four places, pictures saved close in, pictures with times at towns.

**Left over:** the town and district kept with a found address (`near`) are not used any more. Two entries in `DECISIONS.md` of 24 December ("gives away no single person's time", "names the town, not the street") are superseded.

`sharing/after-the-spot-note.patch` puts the note above the old rules in `research/after-the-spot.md` on the branch `claude/research-reading-maps`.
