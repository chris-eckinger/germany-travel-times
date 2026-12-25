# What today's page has and the draft of the new page does not

## Start here: six small groups

Newer than the tables below. Groups 1 to 3 compare the update `1b816bc2` with the draft of 24 December 2026; groups 4 to 6 describe the built new design (`e3306125`), 25 December 2026. **Where they differ from the tables, the groups count.**

1. [Starting](group-1-starting.md): empty page, search, first and second place, remove and undo
2. [Long lists and saved lists](group-2-long-lists.md)
3. [The card and "More"](group-3-card.md)
4. [Calculating, no connection, problems](group-4-problems.md)
5. [Own hours and weights](group-5-hours-weights.md)
6. [Comparison, "⋯", laptop and small phones](group-6-comparison-more-sizes.md)

**Settled since the first list, no longer open:**

- Sources: behind the round "i", as the owner wishes. The advice below to leave out the "i" no longer counts.
- "Without colour: …" and "Residents: census" in the legend: taken out by the owner. They do not come back.
- "Door to door, with walking and waiting": stands with the sources.
- One sentence in the legend for a country with gaps, missing town buses on the card, "How good are the times?" behind "⋯".
- The D-Ticket sentence in "How?", holidays and delays in "When?".
- Single hours and parts of the day in "When?"; D-Ticket in the legend title of the small view.
- Calculating: drawn in the legend.

## The first list

24 December 2026. A proposal; the owner decides. Compared: the live page and the next update of this branch (packed in `docs/trial/`), against the draft of the redesign.

**How it was checked:** in a browser at 390 × 844, 320 × 568, 844 × 390 (a phone held sideways) and 1280 × 800, and in the code of `web/`. Seen in the browser: first visit, search with and without results, one, two, 8, 10 and 49 places, card, comparison, own hours, saving a list, undo, lists by link, an unknown list, no connection and its return, a tap on water, location refused. Read in the code only: slow connection, page updated meanwhile, places held back after a crash, places outside the countries, Back key, screen reader texts, print. Not tried: a real phone, a real screen reader, a real printer.

**Marks:** *drawn* = in the draft. *Named* = only in its text. *Missing* = neither.
**Advice:** *add* = visible. *Fold* = there, behind a line, "⋯" or "More". *Leave out* = with what would be lost.

## The pictures

Phone size, twice as sharp. The maps are real pictures of today's page; numbers such as "13 of 49" are examples, and the map behind an open setting does not always match it.

| File | Shows |
|---|---|
| `1-first-visit.jpg` | Before the first place: one line instead of four |
| `2-calculating-49-places.jpg` | A long list by its name, while it is calculated |
| `3-where-from-49-places.jpg` | "Where from?" with a long list, weights, Undo |
| `4-own-hours.jpg` | Own hours, and how much each part of the day counts |
| `5-small-phone-with-card.jpg` | 320 px wide, with an open card |
| `6-comparison.jpg` | "Where is it quicker than here?" and the way out of it |

## 1. Asked for by `SPEC.md` and not safe in the draft

| Today | In the draft | Advice, place, cost |
|---|---|---|
| Weight of each **part of the day** (section 4: "grouping them into dayparts and weighting them") | Missing. "Your own hours" is named, the weights are not | **Add**, folded: "When?" → "Your own hours" → "How much does each part count?" (picture 4). Costs nothing until opened |
| Grouping hours into own parts, with a name; new; delete | Named | **Fold**, same place (picture 4) |
| Weight of each place | Drawn as a button "× 1"; how it is changed is not | **Add** the change: tap, then type. One sentence says what it means: "how many people, or how many trips" |
| Any tile can be a place: tap the map → card → "Add as place" | Named ("or tap the map"). The draft uses a tap on the map for making the lines small | **Add.** One tap has to do both: open the card *and* make the lines small (section 5) |
| Address search with results | The field is drawn, results are not | **Add** as today: name, kind, country, time, "+" |
| Works on phone and laptop | Drawn at 340 px and on a laptop | **Add** 320 px and the phone held sideways (section 5) |
| To the places / from the places | Drawn as tabs; the line and its question for "to" are not | **Add**: "Where to?" and "To Mia, Tom and Lena" |

## 2. The map and the search

| Today | In the draft | Advice, place, cost |
|---|---|---|
| "My location" button | Missing | **Add** inside the search field at its right end: no extra room. Also on the first visit |
| + and − | Missing | **Add** under "⋯" at the right edge. Two small buttons; without them nobody who cannot pinch can zoom out on a phone |
| Sources on the map (OpenStreetMap, timetables, "all sources") | Missing in the drawn legend; "Sources" is named in "⋯" | **Settled:** behind the "i", open for the first five seconds |
| ~~Round "i" button with the same sources~~ | Now drawn | **Settled:** the "i" stays, by the owner's wish |
| Scale bar (laptop) | Missing | **Add** on the laptop, bottom right, as today. Not on the phone, where it is not shown today either |
| Search result: place, kind, country, time from your places, "+" to add at once | Missing | **Add** as today, under the field |
| Places searched before, "Forget" | Missing | **Fold**: appears only in the empty field |
| "Nothing found", "can't be chosen: no timetables", "address search isn't answering", "Still loading. Your search starts by itself" | Missing | **Add** under the field, as today |
| Pasted coordinates or map links are understood | Missing | **Add**: invisible until used |
| Arrow keys and Enter in the results | Missing | **Add**: invisible |
| Tap on water: "No travel times here: …" | Missing | **Add** as a short dark message, like the ones the draft has |
| "Without colour: no travel times here yet" | Taken out by the owner | **Settled:** does not come back |
| Rings, bold names, line between places | Drawn | — |
| Sentence for the line ("about equally long for both") | Missing | **Leave out** on the phone: the words along the line say it. Keep on the laptop. Lost: for two places, that the line means "equal" |
| Animation of new colours, old colours faded while new ones come | Missing | **Add** the fading, as today: it shows that the picture is not the new one yet |
| Colours of the last visit at once; view and card back after a reload | Missing | **Add**: invisible |

## 3. The four lines

| Today | In the draft | Advice, place, cost |
|---|---|---|
| Name of a place, can be changed | Named | **Add** in "Where from?": tap the name |
| ⌖ show this place on the map | Missing | **Leave out** as a button. Lost: jumping to one of many places; the search does that too |
| ✕ remove, then "Removed … Undo" for 15 seconds | ✕ drawn, Undo missing | **Add** Undo as the short dark message (picture 3) |
| Clear (asks first when places would be lost) | Missing | **Fold**: "Remove all" in "Where from?" (picture 3) |
| Open a list: ready-made and own | Named | **Add** in "Where from?" and on the first visit |
| Save as, rename, delete, replace, "changed" | Load and save named | **Fold** behind "Open a list": each own list with rename and delete. "Changed" stands beside the list's name (picture 3) |
| Copy link: only for ready-made lists; holds the setting | Drawn for any places | **Add** as today: show it only for ready-made lists. A link with own places would tell others where people live; that is a decision of its own |
| "Looking for a place to meet? Then the trip from the places counts" | Missing | **Leave out.** The line now says "To …" in plain sight. Lost: a hint for people who chose the wrong direction |
| "Places stay in this browser only" | Missing | **Add** once, beside "Done" in "Where from?" |
| One place alone (All · Mia · Tom), next update | Missing | **Fold** into "Where from?" from two places on. In the legend it costs a row at all times |
| Places outside the countries on the map; places that nothing connects | Missing | **Add** in "Where from?", only when it happens; the first line gets a "!" |
| Kinds of day, leave now | Drawn | — |
| "Your hours differ from the sender's" after opening a link | Missing | **Add** as a message, only then |
| Clocks in other countries | Missing | **Fold** into "Your own hours", only when a place lies in another time zone |
| Average / longest trip, all / D-Ticket only | Drawn | Hide the first pair with one place |
| D-Ticket: what counts, and that abroad everything counts | Missing | **Add** one sentence in "How?" when "D-Ticket only" is chosen; the rest in "About" |
| Show tiles: two handles, "all (up to 9 h)" | Drawn, without "up to" | **Leave out** "up to 9 h". Lost: the longest time in view |
| Note beside the slider when hardly any tile is left | Missing | **Add** in "Which areas?", only then. Else an empty map looks broken |
| Line of the reach before | Missing | **Leave out** of the lines; it comes by itself on the map when the day or ticket changes, with its sentence in the legend, as today |

## 4. The card, and "⋯"

| Today | In the draft | Advice, place, cost |
|---|---|---|
| Time, bars per place, "if everyone checks the timetable", More | Drawn | — |
| Morning / Day / Evening / Night on the card | Missing in the drawn card | **Add** as today: the owner decided that the card stays |
| Where a spot is, very long walk, what changed since the last spot, fairness line | Missing in the drawn card | **Add** as today, same reason |
| Card with many places: nearest three, farthest three | Missing | **Add** as today, behind "More" on the phone |
| "This is your place", "calculating…", "Not connected with your place" | Missing | **Add** as today |
| Where is it quicker than here? | The button is drawn, the map that follows is not | **Add** (picture 6): the legend box changes and holds "Back to travel times" |
| Mark this spot, star on the map | Missing | **Fold** behind "More". Only way to remember a spot without making it count |
| Copy as text | Missing | **Fold** behind "More": it is how a group hears the result |
| The area around it (times for homes near by) | Missing | **Fold** behind "More": useful for goal 2, where to live |
| Residents in this tile | Missing | **Fold** behind "More" |
| Buses missing here, known gaps | Missing | Data quality: another session |
| Save as picture, print | Named | **Fold** in "⋯". Below the first: "shows your places with their names" |
| Print without a button (the browser's own command) | Missing | **Add**: keep the print layout |
| Countries, sources, about | Named | **Fold** in "⋯" |
| **Legal notice, Privacy** | Missing | **Add** as two links at the end of "⋯": a public page needs them within reach |
| Stored results: how much, delete | Named | **Fold** in "⋯" |
| Calculations: list with seconds, memory in MB | Missing | **Leave out.** Lost: a look behind the scenes; nobody chooses a place by it |
| How a time is worked out ("door to door, with walking and waiting") | Missing | **Add** as the first sentence of "About", and one short sentence in the legend on the laptop, as today |
| Reset trials, trial strip | — | Leaves with the trials, as decided |

## 5. States the draft does not answer

| State | Proposal |
|---|---|
| **No place yet** | One line instead of four: "Where from? Search, or tap the map, to add your first place", with "Open a list" and "My location". Legend: that of the start map. The other three lines come with the first place, because they would change nothing (picture 1) |
| **One place** | "From Kassel Hauptbahnhof". "How?" says only "public transport"; no "average of all 1", no Average / Longest |
| **Two places, long names** | Names as long as they fit on the line, else "From 3 places" |
| **To the places** | "Where to?" as the question in the line, in the open setting and in the small button |
| **49 places** | A list by its name: "From ESN Germany (49 places)"; own places: "From 49 places". Inside, the list scrolls and the buttons below it stay (pictures 2 and 3) |
| **Calculating** | A thin bar on the upper edge of the panel, and in the legend "Calculating 13 of 49 · about 2 min left". The title says of how many places the colours already are. The lines can be used all the time (picture 2) |
| **Stopped, no connection, slow, page updated** | The same place in the legend, in red, with one button: "There is no connection at the moment. **Try again**" or "This map has been updated. **Reload**". It has to stay in view when the lines are small |
| **Closed by the device while calculating** | Same place: "The device closed the page while it was calculating. **Calculate anyway**" |
| **No place counts (all weights 0), no hour counts** | The line itself says it: "No place counts: every weight is 0" / "No hour counts" |
| **Card open on the phone** | Card on top, lines small by themselves; closing the card brings back what was there. Card, legend and four full lines together hide the map on a small phone (picture 5) |
| **Card open, then a setting opened** | The card folds to its name and time. When the setting closes, it is whole again |
| **Comparison** | Lines small, legend in blue and orange with "Back to travel times". "Which areas?" does not apply meanwhile and says so (picture 6) |
| **Small view hides settings** | In the draft the small view shows "17:00 ± 1 h", and the day is then nowhere; D-Ticket and "to" are nowhere either. Whatever differs from the standard goes into the legend title: "Average, Saturday, D-Ticket only" |
| **320 px, small view** | The four buttons fit. Room for 71 px of text: "more than 12 h" needs 82, so "over 12 h" |
| **320 × 568, "When?" open** | The setting takes 467 of 568 px, so "the map follows" cannot be seen. Below 640 px of height: three hours in the list instead of seven, and the ± buttons in one row |
| **Phone held sideways** | The laptop's bar on the left, as today |
| **Back key, Esc** | Closes one thing at a time: setting, then card, then comparison |
| **Keyboard and screen reader** | After "Done" the focus goes back to the line. A new result is read out once, not each step. The four lines are buttons that say "open" or "closed" |
| **Large text (130% and more)** | Lines wrap; the small buttons go into two rows of two |

## 6. Data quality: only listed

Missing buses at a spot, known gaps per country, "Where buses are missing … places look farther than they are" on the start map, timetable days, a country whose timetable has run out, an additional set that did not load, "about" for rough values. Another session has these.
