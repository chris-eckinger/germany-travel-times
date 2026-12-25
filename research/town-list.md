# The list of towns: where it stands, what it is called, what lands in the chat

A proposal of 25 December 2026, nothing built. **\*** = value made up; the other times and counts are from the live page (rounded, with the map zoomed out).

![Sketch: button in the legend box, list on a phone, a tapped town, list on a laptop](town-list/town-list.jpg)

## 1. Where: in the legend box, right under "Show tiles"

There the visitor has just coloured the map or narrowed it, and the next thought is "so which towns are that?". The box is always in view on phone and laptop. It costs one line; the entry behind "⋯" goes.

- **Phone:** the list opens from below, and a strip of map stays above it.
- **Laptop:** the list takes the left panel, and the map stays beside it.

Why: in tests of hotel sites, 65% of the users with a list by default never used the map, some because they did not find the switch ([Baymard](https://baymard.com/blog/accommodations-split-view); number from a search summary, article read in part). Hidden switches get missed. In an experiment with 180 people on phones, lists were faster than maps for finding places and were rated best ([Goh and others 2015](https://doi.org/10.1002/asi.23566), abstract only). A field study with 34 people over a month also found that maps are not the choice for some tasks ([Church and others 2010](https://doi.org/10.1145/1772690.1772718), abstract only). The map answers "which area?", the list "which town, and how long?". That last step is my judgement.

## 2. The name: "Towns by travel time"

"List of towns" was noticed, but both readers thought it might be A to Z. Open, the heading carries the number: "2,249 towns up to 2 h 30\*", or "9,934 towns by travel time" without a filter. Not "towns in colour": both misread it.

## 3. What lands in the chat

One row: **Copy: first 10 | first 50 | all 9,934.** Each copies at once and then says "Copied". No other rule. Below: "For a chat or a spreadsheet. Includes the names of your places."

**3 friends, no filter**

```
Average trip from Mia, Tom and Lena
Public transport, Mon-Thu, except nights, one way

Kassel 1 h 50 (Mia 0:25*, Tom 3:05*, Lena 2:00*)
Göttingen 2 h (Mia 1:15*, Tom 3:10*, Lena 1:35*)
Hanover 2 h (Mia 2:15*, Tom 3:00*, Lena 0:45*)
Melsungen 2 h (Mia 0:45*, Tom 3:05*, Lena 2:10*)
Vellmar 2 h 10 (Mia 1:05*, Tom 3:20*, Lena 2:05*)
Fulda 2 h 10 (Mia 1:20*, Tom 2:40*, Lena 2:30*)
Guxhagen 2 h 20 (Mia 1:15*, Tom 3:25*, Lena 2:20*)
Laatzen 2 h 20 (Mia 2:40*, Tom 3:15*, Lena 1:05*)
Leinefelde 2 h 20 (Mia 1:50*, Tom 2:55*, Lena 2:15*)
Hildesheim 2 h 20 (Mia 2:25*, Tom 3:10*, Lena 1:25*)

The quickest 10 of 9,934 towns
Try the map with your own places: https://chris-eckinger.github.io/germany-travel-times/
```

**49 places, no filter**

```
Average trip from 49 places
Public transport, Mon-Thu, except nights, one way

Frankfurt 3 h 30 (longest: Stralsund 8 h 10*)
Cologne 3 h 40 (longest: Stralsund 9 h 20*)
Offenbach am Main 3 h 40 (longest: Stralsund 8 h 20*)
Rüsselsheim am Main 3 h 40 (longest: Stralsund 8 h 20*)
Raunheim 3 h 50 (longest: Stralsund 8 h 30*)
Fulda 3 h 50 (longest: Constance 7 h 50*)
Hofheim am Taunus 3 h 50 (longest: Stralsund 8 h 40*)
Langen (Hesse) 3 h 50 (longest: Stralsund 8 h 30*)
Hanau 3 h 50 (longest: Stralsund 8 h 20*)
Bad Vilbel 3 h 50 (longest: Stralsund 8 h 30*)

The quickest 10 of 24,881 towns
Try the map with your own places: https://chris-eckinger.github.io/germany-travel-times/
```

**One person, "To them", average up to 1 h 30**

```
Average trip to Work and Family
Public transport, Mon-Thu, except nights, one way, average up to 1 h 30

Hanover 45 min (Work 1:15*, Family 0:15*)
Kassel 50 min (Work 0:25*, Family 1:15*)
Göttingen 1 h (Work 0:50*, Family 1:10*)
Vellmar 1 h 10 (Work 0:45*, Family 1:35*)
Ihringshausen 1 h 20 (Work 1:00*, Family 1:40*)
Laatzen 1 h 20 (Work 1:50*, Family 0:50*)
Langenhagen 1 h 20 (Work 1:55*, Family 0:45*)
Nörten-Hardenberg 1 h 20 (Work 1:20*, Family 1:20*)
Hemmingen 1 h 20 (Work 1:55*, Family 0:45*)
Baunatal 1 h 20 (Work 0:55*, Family 1:45*)

The quickest 10 of 41* towns
Try the map with your own places: https://chris-eckinger.github.io/germany-travel-times/
```

- **Up to 3 places: each place's time. From 4: only the longest, with its name.** Both readers first looked for their own time and could not tell what a bare "longest" meant.
- **If places count differently, one more line:** "Work counts 5 times."
- **The link says what it is.** Both readers expected it to open this very list and would be annoyed by an empty start page. Hence "Try the map with your own places".
- **One copy, two forms.** A browser can put plain text and a table on the clipboard at once. Chats normally take the text, spreadsheets the table: a column for each place, times as 1:50, both numbers of people. **Not tested in real apps**; chat programs on a computer may take the table too, and the spreadsheet on a phone may take the text.
- **Times to the minute.** The list says "about" when the map is zoomed out. A copied text must not depend on the zoom, so the towns copied need their exact time first.

## 4. From list to map and back

- **Tap a town:** the map goes there and the usual card opens, with "‹ Towns by travel time" on top. The list returns to the same row.
- **Tap a spot on the map while the list is open** (laptop): the list moves to the nearest town and marks it.
- **Search field in the list.** A town the filter greys out still gets an answer: "Erfurt is not in the list: 3 h 10\*. Shown are averages up to 2 h 30\*." Without this a reader does not know whether it is too far or missing.
- **A tap on a column heading sorts:** town A to Z, time, people. Browsing by letter then works too.
- The second column of people needs its whole name, "within 1 km of its centre": both asked "of what?".

## 5. What not to do

- No list that opens by itself or covers the map at the start.
- No stars, medals, place numbers or "top 10". "Quickest" says only what was measured.
- No silent leaving out of suburbs or small towns.
- No list of thousands in a chat without the number on the button.
- No link that seems to carry the places but does not.
- No second button for spreadsheets, no menu of formats.

## What the two readers misunderstood

Two simulated readers (language models, not people) saw the first sketch and first messages. Changed since: "in colour"; "10 / 50 / all" beside a "Copy" button (taken for the length of the list); "longest"; "+ 9,924 more towns" (silly); "up to 1 h 30" next to a longest trip of 1 h 50 (looked like a mistake; now "average up to"). Still open: "Show tiles" meant nothing to either, and both wondered whether "average" is over the places or over the day. **The new version was not shown to anybody.**

## Weakest point

**The first ten are often one area.** From 49 places, 8 of the first 10 towns are Frankfurt and its surroundings; from three places, 4 of the first 10 are Kassel and its surroundings. A reader called it "the same answer several times". A rule is not wanted, so the only cure is by hand: a small ✕ on a row leaves that town out of the copy. That is the visitor's choice, not the page's, but it comes close to a shortlist. **This needs the owner's decision;** my advice is to start without it.

Also: the towns' file has 1.7 MB unpacked. The number of towns should therefore appear only once the list is opened, not in the legend.

Searched on 25 December 2026 in English only: two web searches (map and list on accommodation sites; map and list in store finders) and OpenAlex (map against list on phones). [Nielsen Norman Group on maps on phones](https://www.nngroup.com/articles/mobile-maps-locations/) read in part: a map in the middle of a page gets in the way of scrolling, so the list should cover the map from below instead of standing under it.
