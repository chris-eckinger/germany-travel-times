# For everyone: translation, the map without seeing it, sideways, contrast, legend

24 December 2026. Three patches for `web/`, made on 30e45236 (the page with the start map). They go in one after the other: `1-translation.patch`, `2-words-and-keys.patch` (needs 1), `3-sideways-contrast-legend.patch` (works without the others but for one line). No new file from outside, no new library, nothing new is sent anywhere.

## 1. The page in a translating browser

Chrome and Safari take the texts out of a page and put their own in, a moment after they appear. For Safari this can be read in [WebKit's source](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/editing/TextManipulationController.cpp): new pieces of text replace the old ones, their order can change, and titles and the labels for screen readers are translated as well. For Chrome [developers describe](https://dev.to/shivanshshekhar11/react-google-translate-2p7h) that the text goes into two new `<font>` elements.

`translated.js` imitates both and makes the same visit twice side by side, with and without translation: 21 steps with three places, searches, all switches, card, comparison, slider, parts of the day.

| Phone size, Chrome's way | Before | With the patch |
|---|---|---|
| Steps in which the words differ from the untranslated page | 0 | 0 |
| Script errors | 0 | 0 |
| Names treated as words ("Nice", "Reading") | 27 texts | 0 |
| Texts to translate in one visit | about 2,100 | about 1,220 |
| Status line visible in English | 32% of the time | 4 to 6% |
| Heading of the legend visible in English | 22% of the time | 2 to 3% |

So nothing broke before either. What was wrong:

- **Unchanged texts were written again**, the note in the legend about 130 times in one visit. Each time it fell back to English. Now a text is only written when it is another one.
- **Names inside sentences** were not marked ("Compared with Reading", the list of calculations, the signs on the map). Now they are.
- **The page read its own texts back**: its name from the title, a note, the heading of the legend. Translated words then went in as if they were the source. In four places; now it remembers what it wrote.

Sentences were whole already, but for links and bold words inside them, which translators can handle. `lang="en"` was right.

**Not known:** whether Safari leaves marked names alone. WebKit's own code does not look at the mark; the program around it has to ask for that. For Chrome, Google's service respected it in [tests of the W3C](https://www.w3.org/International/i18n-tests/results/translation-services) (search summary). No real translator was tried. The text for a message ("Copy as text") and the names in the input fields are not handled.

## 2. The map in words, and with the arrow keys

From two ideas of other sessions: the text from `ideas/living-navigation.md` (23), the keys from `ideas/astro-physics.md` (38), where the reading behind them is named. Changed here:

- **In words:** a button "Describe the map in words" that only the keyboard and screen readers find. Until somebody presses it nothing is loaded or worked out. Then: how far half and nine in ten of the residents in view are, how far one gets in each direction, and up to twelve towns, chosen by size and never by time. The towns come from the page's own `towns.json`; how large they are is counted from the tiles in view, so the extra file of the draft is not needed.
- **Arrow keys:** a ring in the middle of the map and the time there, then the place: "3 hours, near Kefferhausen". Enter opens the card, H says how far it is from the first place. Before the first place it gives the time of the start map. Where the map is still being calculated it says so after two seconds, and the time when it is there; the draft gave up after five. The tones of the draft are left out.
- Times are read out as "1 hour 5 minutes", not "1 h 05", and the colour scale as one sentence.

`words_walk.js` passes at laptop and phone size. Ten steps gave ten answers, the slowest after 0.9 seconds.

**Not known:** no real screen reader and nobody who uses one has tried it. On phones, screen readers move by swiping: there only the button helps, not the keys.

## 3. Sideways, contrast, larger legend

- **Phones held sideways:** the page drew under the notch. Now nothing to read or press stands there. The scale bar, which would lie under the legend, is left out.
- **High contrast (Windows):** "Add as place" and the numbers of the places had lost their shape; they have an outline.
- **"More contrast" in the device's settings:** had no effect. Now quiet texts and thin lines are strong. The colours of the map stay.
- **Legend:** on laptops and sideways phones letters of 12 pixels instead of 10.5, box 340 pixels wide instead of 300. Phones held upright had that already.

Looked at with `looks.js` in Chromium at 844 x 390 and 667 x 375 with a notch of 47 pixels, and at 1366 x 768 in both contrast settings. No real phone. On the smallest phones held sideways the last button of a long card has to be scrolled to, as before.

## Checks with all three patches, on 30e45236

| Check | Result |
|---|---|
| `translated.js`, Chrome's way at phone size and Safari's way on a laptop | all the same, no script errors, no name treated as a word |
| `words_walk.js`, laptop and phone, in Chromium | passed |
| `words_walk.js`, laptop and phone, in WebKit for Linux 2.52 | passed |
| `short_card_check`, phone | 53 passed |
| `search_rows_check` | 18 passed |
| `slider_note_check` | 27 passed |
| `tidy_check` | 47 of 50; the same three steps fail without the patches, because the card now has the start map's line where they expect none |

In WebKit the keys were sent by script, not pressed. Not run on this state: `fairness_page_check` (15 passed on an earlier one) and `printing_check` (passed on eabdeb21; later one step failed because a calculation ended during it, and then it ran into my time limit with and without the patches). On 3d2cb054 `short_card_check` on a laptop and one step of `picture_words_check` failed with and without the patches. 
## Together with the street map first, on 30e45236

`street_map_first.patch` from `../slow-start` goes in after these three.

| Check of all four together | Result |
|---|---|
| `start_walk.js`: before the first place the arrow keys read out the start map's time, near Kassel, near Lyon and in Lapland | 6 of 6 the same as the map's own value, laptop and phone, Chromium and WebKit |
| `words_walk.js`, laptop and phone, Chromium and WebKit | passed |
| `translated.js`, Chrome's way, phone | all the same |
| `region_page_check.js`, phone | 40 of 43; the same three fail without any patch (see `../slow-start`) |
| Slow phone at 10 Mbit/s, two visits each | street map after 10.1 to 11.5 seconds; own colours after 15.4 and 15.8 with an early tap, 22.1 and 22.6 with a late one. With the street map patch alone, one visit each: 14.8 and 21.1 |

Where a spot has no name the keys read out its coordinates, "51.3069° N, 9.8684° E". That is long to listen to, and could be left out.
