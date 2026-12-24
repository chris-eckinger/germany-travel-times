# The repaired and the new trials (3127f9a9; the points marked * also in the live version, stamp 9b7a42ebd6; 24 December 2026)

Chromium, 390 x 844 (touch) and 1366 x 768. Eight repaired and thirteen new trials, each by its link and "Show me".

Repaired and confirmed: times in the search results on a phone, the tapped spot on the phone, the line "before", long walks, the sentences without places, "Only on a phone / a wide screen".

| Open | Size | How to repeat |
|---|---|---|
| "Panel before the first place" says "Calculating the example…" for 43 s, with nothing to calculate * | both | trials=1&level=first, "Show me" |
| The example's spot lies outside the map | laptop | night *, where *, hours, week, ticket, rhythm (just below the edge) |
| The example's spot lies outside the map or under the card | phone | night, where, hours; under the card: limits, lasttrip, legendmark |
| The spot of "The card on a laptop" lies under the strip | laptop | trials=1&card=map |
| Page error when the card is closed while the example still loads; nothing stays broken * | phone | back and meet, close the card within 1.5 s |

Figures compared by switching the map by hand: week (4 h 38, 4 h 38, 4 h 51, 4 h 51), ticket (1 h 08 against 2 h 16), way back (1 h 00): all agree. Last trips were not compared with an official timetable.
On the phone the visibility check ended before rhythm, whom, week, back and ticket.

Scripts, copied into `checks/site`: `walk_ui.cjs`, `check_ui.cjs`, `err_ui.cjs`, `spot_ui.cjs` for a folder that holds the page as `trial/`; `level_live.cjs` for the published version. The part "spot" of `err_ui.cjs` measures wrongly; `spot_ui.cjs` replaces it.

## By hand, with places of one's own (live version, stamp 9b7a42ebd6)

Places Hannover, or Hannover and Bremen; Mon-Thu unless said. Phone size all thirteen, laptop size limits, townlist, lasttrip, rhythm, whom, ticket. No page error.

| Trial | Clear? | Compared | Agrees |
|---|---|---|---|
| limits | clear | Verden 1 h 16 with a limit of 1 h: "16 min over" | yes |
| townlist | unclear | Celle 45 min near the station, not in the list "within 52 min": only one tile in the town centre counts, there about an hour | yes, but surprising |
| lasttrip | unclear | Soltau, next arrival 6:04; leaving 0:00 to 1:00 takes 5 h 34 on average | yes |
| meet | clear | Verden 1 h 16 and 43 min: 33 min apart | yes |
| hours | clear | Soltau, five hours against the slider of "day" | yes, all five |
| rhythm | partly | Hameln, Soltau, Celle plausible; Minden "every two hours ... 24 other trips" hides most trips | not compared with an official timetable |
| nearest | clear | Verden 43 min, the smaller of 43 min and 1 h 16 | yes |
| whom | unclear | Bremen against Verden: 13 min quicker on average, 16 min slower from Hannover | yes |
| day | clear | see hours | yes |
| overview | clear | there and back to exactly the same view | yes |
| week | clear | Leipzig to Kyritz, four days switched by hand (3127f9a9) | yes |
| back | clear | Soltau 1 h 52, last trip against the switched direction 23:49 | yes |
| ticket | clear | Kassel 1 h 46 longer: 3 h 16 against 1 h 30 | yes |

Scripts: `hand_new.cjs`, `hand_new2.cjs`, `hand_celle.cjs <docs> <pictures> phone|laptop`. In the first one some names of the output of an earlier run were shifted by one; that is repaired in the file.
