# For everyone: translation, the map without seeing it, sideways, contrast, legend

24 December 2026. Three patches for `web/`, made on 7eed0417. They go in one after the other: `1-translation.patch`, `2-words-and-keys.patch` (needs 1), `3-sideways-contrast-legend.patch` (works without the others but for one line). No new file from outside, no new library, nothing new is sent anywhere.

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
- **Arrow keys:** a ring in the middle of the map and the time there, then the place: "3 hours, near Kefferhausen". Enter opens the card, H says how far it is from the first place. Where the map is still being calculated it says so after two seconds, and the time when it is there; the draft gave up after five. The tones of the draft are left out.
- Times are read out as "1 hour 5 minutes", not "1 h 05", and the colour scale as one sentence.

`words_walk.js` passes at laptop and phone size. Ten steps gave ten answers, the slowest after 0.9 seconds.

**Not known:** no real screen reader and nobody who uses one has tried it. On phones, screen readers move by swiping: there only the button helps, not the keys.

## 3. Sideways, contrast, larger legend

- **Phones held sideways:** the page drew under the notch. Now nothing to read or press stands there. The scale bar, which would lie under the legend, is left out.
- **High contrast (Windows):** "Add as place" and the numbers of the places had lost their shape; they have an outline.
- **"More contrast" in the device's settings:** had no effect. Now quiet texts and thin lines are strong. The colours of the map stay.
- **Legend:** on laptops and sideways phones letters of 12 pixels instead of 10.5, box 340 pixels wide instead of 300. Phones held upright had that already.

Looked at with `looks.js` in Chromium at 844 x 390 and 667 x 375 with a notch of 47 pixels, and at 1366 x 768 in both contrast settings. No real phone. On the smallest phones held sideways the last button of a long card has to be scrolled to, as before.

## Checks with all three patches

| Check | On 7eed0417 | On earlier states of the page (0db21335, 3d2cb054) |
|---|---|---|
| `translated.js`, Chrome's way, phone | all the same | passed, laptop too |
| `translated.js`, Safari's way, laptop | all the same | passed, phone too |
| `words_walk.js`, laptop | passed | passed |
| `words_walk.js`, phone | all steps but one passed; that one was a fault of the test, corrected since and not run again at this size | passed |
| `short_card_check`, phone | 53 passed | 53 passed |
| `search_rows_check` | 18 passed | 18 passed |
| `tidy_check` | 45 passed, then my time limit | 50 passed |
| `fairness_page_check`, phone | not run | 15 passed |
| `slider_note_check`, `printing_check` | not run | passed on eabdeb21; `printing_check` later had one step fail because a calculation ended during it, and then ran into my time limit with and without the patches |

Fail in the same way with and without the patches on 3d2cb054: `short_card_check` on a laptop (the card with one place is not shorter) and one step of `picture_words_check`. Cannot run: `compare_check` asks for `allValues`, which the page no longer has. `trial_guide_check` needs the page unpacked and was not run.

All in Chromium. Not run in WebKit yet.
