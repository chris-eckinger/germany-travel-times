# Group 5: own hours and weights

25 December 2026. Tried in the built new design (`e3306125`, 390 × 844, 320 × 568 and 1280 × 800). About three minutes. The page without the new design (`6c2b4374`) has the same panel.

`SPEC.md` (section 4) asks for own parts of the day with weights, and for weights of places. So nothing here may be left out silently.

## Works already

| | How it reads now |
|---|---|
| Way in | "When?" → last icon, "Single hours" → below the 24 hours the button "Your parts of the day, with weights" |
| Way out | Any icon, for example Evening: the panel goes, the line says "Mon–Thu, evening" |
| In the closed line | "Mon–Thu, your own hours" |
| Legend title | All parts together: "From Kassel Hauptbahnhof, Mon–Thu, your own hours". One part: "…, Mon–Thu, Custom 5" |
| Weight of a place | Number field, 1 at first. It is there with one place too, where it changes nothing |

Settled since 24 December: the line and the title say that own hours count.

## The exact texts of the panel

| Part | Text |
|---|---|
| Beside "When?" | "Your own parts of the day count. You change them under “Hours that count”." |
| Heading | "Hours that count" |
| Buttons | "Overall" · "Morning" · "Day" · "Evening" · "Night" · "＋ new" |
| Under "Overall" | "**Overall** combines the parts of the day by their weights; the night has weight 0 and does not count. Choose a part to see it alone or to change its weight and hours." |
| One part chosen | Name field (hint "Name of the daypart"), number field (hint "Weight in Overall"), 24 hour buttons, "delete daypart" |
| A new part | "Custom 5", 9:00 to 16:59, weight 1 |
| Clocks | "All hours are Central European Time; in Cyprus, Estonia, Finland, Latvia, Lithuania and Romania clocks are an hour ahead, in Great Britain, Iceland, and Ireland and Northern Ireland clocks are an hour behind." |
| No hour counts | "No hour counts: give a daypart hours and a weight." |
| Weights of places, in "Where from?" | "How many people, or how many trips, for each place? Only the ratio counts. Not sure someone will come? Give them 0.5." |

At first: Morning 6–9 weight 2 · Day 10–15 weight 1 · Evening 16–19 weight 2 · Night 20–5 weight 0.

## Faults seen in the new design

| | Seen | Advice |
|---|---|---|
| 1 | The panel stands **below "Done"**. On the phone the weights are out of sight after the tap | Put it above, "Done" stays last |
| 2 | **Two identical blocks of 24 hours** below each other, the upper one for single hours, with nothing marked | While own parts are open, show only theirs |
| 3 | No hour counts: phone and laptop keep the **old colours**. The laptop at least has the sentence, the phone says nothing | Grey map, and the sentence on both |
| 4 | "Leave at / Arrive by" has neither side marked while own parts count | Mark "Leave at", or hide the row |

## Still missing

| | Advice |
|---|---|
| All parts at a glance: now one tap per part to see its weight | **Add** one row per part: name, hours, weight. "Morning · 6–10 · × 2". Tap to open it |
| "Hours that count", "daypart", "Overall" are three names for one thing | **One name:** heading "Your parts of the day", buttons "All together" and "＋ New part", "Delete this part" |
| "Overall" sets how the map is coloured, "＋ new" and the weights change the setting: same kind of button | Rows for changing; above them one switch "All together / only one part" |
| Clocks: three lines, always there | **Fold:** only when a place lies in another time zone |
| Weight of a place: typing only | **Add** − and + beside it |
