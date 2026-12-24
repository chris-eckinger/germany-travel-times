# Four pieces for the fourth list, and one rule

Made on 53ce9620, to be applied in this order with `git apply`. All trials are off by default.

| Patch | Trial | What it does |
|---|---|---|
| `1-picture-scale.patch` | `picture=on` | A picture saved in "Best areas in detail" has the scale of that view. A picture of one place alone names only that place |
| `2-slide.patch` | `slide=on` | From living navigation, section with `slide.patch`: rest a finger on the map, then slide it. Fitted, unchanged |
| `3-changes.patch` | `changes=on` | From living navigation, `changes.patch`: who travels less and who more than at the spot tapped before. Fitted, unchanged |
| `4-copy.patch` | `copy=on` | "Copy as text" on the card, for a message to the others |
| `5-changes-zoom.patch` | `changes=on` | The rule: nothing is said when one of the two spots was tapped further out than zoom 8. Spots found by the search count at every zoom. The check in it is adapted: 25 of 25 |

**Why the rule.** In the view of the country a second tap on "the same" spot says a time more than 15 minutes different in 71% of the cases (`ideas/games-film.md`, 41). The sentence would compare chance. Naming the hour roughly instead would not help: half an hour is the size of the chance itself.

**"Copy as text".** The idea is from living navigation, 28. The text stands in a box, can be changed, and is copied only then:

> Near Fulda Bahnhof (Mon–Thu, average by day)
> from Frankfurt (Main) Hauptbahnhof tief: about 1 h 30
> from Würzburg Seinsheimstraße: about 1 h 30
> from Kassel Post-Waypoint: about 1 h
> Average of 3: about 1 h 15

- **Always in steps of 15 minutes,** even for a single spot. Exact minutes for one spot would be harmless, but the page cannot know how many such messages somebody sends, and three of them narrow a home down (epidemics, 4).
- House numbers are left out, as in the saved picture. Names the visitor gave stay; that is why the text is seen first.
- With more than six places only the average is in it. No button on an own place, nor while the result is incomplete.

**Checked** in Chromium at phone and laptop size: `copy-text.js` (all as it should be), `checks/site/changes_check.js` (19 of 19), the check of `slide` on a simulated phone. Not tried: all four together, with `shortcard`, real phones, other browsers.

**Not included:** the line for `changes_check.js` in `checks/README.md`, as that table has changed since.
