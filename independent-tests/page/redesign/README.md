# The new design, state be7a3dd3, 25 December 2026

Tried as a new visitor, with the design on: Chromium 390 x 844 (longest), 320 x 568, 844 x 390, 820 x 1180, 1366 x 768; Firefox 162 and WebKitGTK 2.52.6 at 1366 x 850.

| Finding | Where | How sure |
|---|---|---|
| "Arrive by" on Sunday or Friday stops: "Out of bounds memory access" in evaluate_arrivals, the map never finishes | WebKit only; also in the page for everyone (e49ea3fb) | repeated often, see below |
| "+ Add as place" adds nothing while the list of earlier searches is open; the tap lands on the map | phone 390 x 844 | seen twice |
| "Arrive by" switches itself off from the 4th place on a phone, without a word | phone | repeated |
| The small "When?" button names neither day nor "arrive by" | phone | repeated |
| The fifth search result lies under the colour key | 320 x 568 | repeated |
| The line "Which areas?" leaves out the time limit while calculating | laptop | once |

WebKit, three places, first "Leave at", then "Arrive by" on the same day:

| Case | Failed |
|---|---|
| Sunday, by hand | 3 of 4 |
| Friday, by hand | 1 of 1 |
| Sunday, page opened again with one place | 2 of 2 |
| Longer visit with "More", then Arrive by and Sunday | 2 of 2 |
| Mon-Thu first, then Arrive by and Sunday, without "More" | 0 of 2 |
| Fresh browser straight on "Arrive by", one place, each kind of day | 0 of 4 |
| Page for everyone, Sunday, opened again with one place | 1 of 1 |

Checks of the project that pass: story_card, messages, list_panel, trials, several_places, printing, words, failed_files (all sizes run), clock_times laptop, newdesign 390, 375, 844, 1280.
Behind the page: takeaway, night, town_size (phone). Night passes 42 of 42 with the comparison of the menu titles adapted.
Open: clock_times phone, newdesign 320 (box with the sources over the results), one time limit for a slider step in town_size and near_city (machine busy).
The page with the design off: 20 different pairs x 24 hours per size like the full search, no difference.

Not tried: a real iPhone, Mac or Android phone; Firefox and WebKit at phone size.
