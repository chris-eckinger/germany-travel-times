# Before publishing: 1b816bc2 (not live yet, 24 December 2026)

Chromium, 390 x 844 (touch) and 1366 x 768. Two made-up addresses and a stop as places; search answers stood in for. No page error.

| Looked at | Result |
|---|---|
| Ring and bold name at own places | fine; close up only the tile's outline without the name |
| First tap on the phone | zoom 2.2, 5.2, 8.2, each with a sentence what to do next; the third tap is meant for the spot |
| Short card, card on the map (laptop) | fine |
| "Show tiles" under the colours | fine at both sizes |
| Saved picture (far and near), print, copied text | "Bergstraße 12 a" and "Lindenweg 7" appear without number everywhere |

The rule for house numbers, tried alone with 46 names (`house_numbers.mjs <file with the line of nameToShare>`): usual forms are clean. The number stays in
"Rue de la Paix 12 bis", "Via Roma 5/B", "Keizersgracht 123-II", "Keizersgracht 123 hs", "Mannerheimintie 12 B 34", "Kossuth u. 12.", "Am Markt 5 Bonn".

Small: names of two places close together overlap (laptop); a long licence address is cut off in the picture saved on a phone; the picture's scale says "½–1 h" and "1.5", the page "30–60 min" and "1½"; "Average times to there".
Not tested: a real phone with its share menu, a real printer, Safari, Firefox.

## The next step: 58eebc7c (not live yet)

| Looked at | Result |
|---|---|
| House numbers: the 46 names, addresses such as "14 bis", "5/B", "123-II" by search and typed; copied text, after loading again, saved picture (phone), print | no house number left |
| Iceland from Freiburg and the other way | grey as a whole, card "Not connected with your place yet", legend "no travel times here yet": they agree |
| Names of two places 5 km apart, laptop, four zoom steps | none covers another; far out one name is left out, close up both are there |
| Clock times, London and Paris | last trip 19:25 from London, 20:39 from Paris: the clock of the place one leaves |
| Credits in the picture saved on a phone | complete, the long address is broken into two lines |
| "Average times to get there" | there |

Side effect of the rule: a name such as "Terminal 2" or "ESN 2025" loses its number in what is shared.
Clock times, Tallinn to Tartu (both an hour ahead) and London to Canterbury: shown without error, not compared with an official timetable.

Scripts: `next_step.cjs`, `next_step2.cjs` (without the addresses), `credits.cjs <docs> <pictures> phone|laptop`, `house_numbers2.mjs <sharednames.js> <house_numbers.mjs>`.
