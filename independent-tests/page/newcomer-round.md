# The ordinary page as a newcomer (version stamp be7a5a86c4, 24 December 2026)

Chromium, 390 x 844 (touch) and 1366 x 768 (mouse). Search answers were stood in for; everything else as published.
Steps: one place, tapped spot, both slider handles, second place, longest trip, Sunday, other direction, save as a list, reload, remove, undo, clear, list again. All worked at both sizes, no page error.

What a visitor would notice:

| Finding | Size | How to repeat |
|---|---|---|
| With two places and a narrowed slider the legend's only word on uncoloured areas is "Without colour: no travel times here yet", though the slider hides them | phone | Freiburg and Bremen, Sunday, to the places, 5 h 30 to 16 h: the Ruhr area is grey |
| The slider's range outlives "Clear" and applies to the next place | both | Freiburg, 35 to 55 min, Clear, add Bremen: grey around Bremen itself |
| After a second place an old short range leaves the whole map grey, with both handles at the left end | both | Bremen, 35 to 55 min, add Bamberg |
| Once "More" was pressed, the card stays long and covers the next searched spot | phone | tap a spot, More, close, search Bremen |

Scripts, copied into `checks/site` of the published version: `newcomer.cjs` and `newcomer2.cjs <docs> <pictures> phone|laptop`.
Not tested: a real phone, Safari, Firefox, the real search service.

## Repairs repeated (93c1e8db, not live yet)

Same steps as above, both sizes, no page error. All four are gone: the phone's legend says "everything outside 35 min to 55 min"; "Clear" opens the range again and a reload keeps it; an empty map says "Nothing within 34 to 54 min. Show all" (an empty view: "Nothing here within 4 h to 8 h", tried on the phone) and "Show all" opens the range; on the phone "More" lasts for one spot.
Script: `newcomer3.cjs <docs> <pictures> phone|laptop`, for a folder that holds the page as `trial/`.
