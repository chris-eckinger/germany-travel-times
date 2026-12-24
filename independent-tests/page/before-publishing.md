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

## The long card ("More") on 58eebc7c

Single trips read from the page itself (`long_card2.cjs`), compared with the sentences on the card. Times are local. Mon to Thu.

| From, to | The card says | The page's own trips |
|---|---|---|
| Dover, Calais | "Last trip 13:18. After that you arrive at 22:19 at the earliest." | one more trip leaves 15:53 and arrives 22:20 |
| Freiburg, Todtnauberg | "Last trip 23:37" | 23:38 arrives 3:46, over four hours; the last of about an hour leaves 19:38 |
| Todtnauberg, Freiburg | "Back: 1 h 46 ... last trip 21:09" | 21:10 takes 2 h 55; the last of the usual length leaves 19:39 |
| Freiburg, Colmar | "Last trip 23:07" | takes 3 h 13, usual is about 1 h 50 |
| London, Croydon, Friday | "Last trip after midnight", way back "trips all night" | trips go on at midnight; no last one is known |
| Inari, Rovaniemi | "Good hours to leave here: 17:00 to 12:00" | leaving at 17:00 takes 18 h 37, at 6:00 5 h 37 |
| Calais, Dover | "Good hours to leave Calais: 23:00 to 7:00" | 15:00 is the quickest hour of all (2 h 45) |

Fine: conversion of the clocks both ways (Calais, Dover, London), Cologne and Bonn, Tornio and Haparanda, rare trips to Durness and Inari without error, all four kinds of day and both directions switched with the card open, the card at 360 x 640 (scrolls, nothing cut off sideways).

## The last trip again: 06dd562a (not live yet)

31 pairs there and back, most of them not in the page's own check, some also on a Friday, Saturday or Sunday; sentences laid beside the page's single trips (`last_trips.cjs`, `last_trips_rare.cjs`; the rule alone: `last_trip_rule.mjs <trips.js>`).

| Point | Result |
|---|---|
| Dover to Calais, 13:18 | repaired: no sentence, usual trips go on in the night |
| Freiburg, Todtnauberg and Colmar | repaired: 19:37 there, 19:39 back; Colmar 21:32 there, 22:51 back |
| After midnight (London, Cologne, Copenhagen on a Friday) | repaired: "Trips go on after midnight." |
| Good hours (Inari, Calais) | repaired: no sentence where trips are rare or hours differ much |
| Clocks (Calais, Dublin, Lulea and Tornio, Selfoss, Larnaca, Turda) | right at both ends |
| **New: rare trips** | **"Trips all night." is wrong: Lairg to Durness (one trip in the afternoon, 16:16), Inari to Utsjoki (last one 17:06, 21 hours long), Lairg and Tongue** |
| New: "Later only a slow one" | often there are several, and a late one is named: Todtnauberg to Freiburg names 22:09, arrives 4:07, but 20:12 arrives 22:58 |

Cause of the wrong "all night": with fewer than two trips of usual length from noon on (or none after 18:00) the rule finds no wait at all and takes that for no long wait.

### 78276720 (the rule "no last trip where one of usual length leaves again before 4:00")

The same 31 pairs. Calais to Dover: no sentence, as wanted. "Trips all night." for Lairg to Durness, Lairg to Tongue and Inari to Utsjoki, and "Later only a slow one" for Todtnauberg to Freiburg, are unchanged: still wrong.
Price of the rule: silent now although nothing of usual length leaves for five to six hours: Kiel and Husum (22:28, then 3:48), Freiburg to Colmar (21:32, then 3:42).

### 79a4c116

The same 31 pairs, there and back, now looked at with the place as start and as destination. Both serious points are repaired.

| Point | Result |
|---|---|
| Rare trips | "Only trip 16:16, arrives 18:13." for Lairg to Durness; Inari to Utsjoki names 14:03, the last of usual length; Lairg to Tongue says nothing |
| "Trips all night." | only Dublin and Belfast, Copenhagen and Malmo, Croydon to London: right |
| Slow ones | the next one is named (Todtnauberg to Freiburg 20:12, arrives 22:58); those that sit out the night are gone |
| Kiel and Husum, Freiburg to Colmar | named again |
| Start and destination swapped | the same sentences, the other way round |
| "... trips a day" | agrees with my own count of one day's trips, both ways (up to two apart where clocks differ or walking is quicker) |

Small: Soria to Pamplona names no last trip, though 22:12 is one (next 3:42). The day after is laid behind the night, and the gap from 3:42 to midday is longer than the one before 3:42. It only leads to silence.

### 79a4c116, what is new for everyone

Chromium only. Scripts: sliders.cjs, one_more.cjs, new_for_all.cjs, trials_off.cjs, doubts.cjs.

| Point | Result |
|---|---|
| Slider per place: 2, 3 and 12 places, the eight-place list | the map settled every time and no sampled tile was coloured wrongly; ranges survive direction, day, reload and jumps. 3 places on laptop and phone, the others on laptop |
| One place too many (13th on a laptop, 7th on a phone) | sliders go, the whole map is coloured; with that place removed the range is back |
| Changing lists (8, 10, 49 places) with a range set | the range goes, the map settles |
| House numbers | none in print, copied text or saved picture; the buttons for one place in the legend on the visitor's own screen do show them |
| List of towns | 25 towns opened from it: exact times equal the card; "about" was 4 and 7 minutes off in the two opened; order right; copy has all rows |
| "More" at 360 x 640, 3 places, 8 and 49 places | nothing sticks out sideways, all can be scrolled to |
| **15 more minutes for each change** | map title, card, print and reload agree. **The saved picture and the copied text do not say it** |
| **D-Ticket only** | **the same gap: neither the saved picture nor the copied text says it** (Cologne from Freiburg 8 h 36 instead of 3 h 41) |
| Seven trials, off | nothing to see; eight of their small files are loaded all the same |

Last trips against a public planner (transport.opendata.ch), Freiburg and Colmar only:

| Trip | Map | Planner |
|---|---|---|
| Freiburg to Colmar | 21:32, arrives 23:59 | 20:18, arrives 22:34. The 21:32 needs a change in 5 minutes at Basel SBB (22:33 to 22:38), which the planner does not offer |
| Colmar to Freiburg | 22:53, arrives 0:47 | 21:53, arrives 23:56. How the map's trip runs was not traced; the planner may lack local lines |

Not settled: Kiel to Husum, Garmisch to Mittenwald, Freiburg to Cologne (the planner took other places or gave no answer), Amsterdam to Den Helder, Dublin to Galway, Freiburg to Todtnauberg (no operator timetable found by search).
