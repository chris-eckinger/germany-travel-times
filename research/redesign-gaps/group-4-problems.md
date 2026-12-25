# Group 4: calculating, no connection, problems

25 December 2026. Tried in the built new design (`e3306125`, 390 × 844, some at 1280 × 800); the page without it (`6c2b4374`) uses the same sentences unless noted. About three minutes.

## Works already

| State | Exact text on the screen | Where |
|---|---|---|
| Calculating, a few places | "Calculating 1 of 3: ← Kassel" and a bar; title "Average from at least 1 of your 3 places so far, Mon–Thu, except nights" | Legend, under the colours. Gone when finished |
| Rest of the view | "2 of 3 places so far" (new design only) · "Working out the tiles in view…" · "Ready here · still calculating farther away" (from the code) | Same |
| A list, 10 or 49 places | "Calculating travel times by public transport" and a bar | Same |
| Connection lost | "There is no connection at the moment. **Try again**" | Red box on top of the map; stays while a setting is open |
| Connection back | No text: the box goes and the map goes on by itself | — |
| Files missing | "Some data could not be loaded. **Try again**" | Red box |
| No tile fits the filter | "Nothing within 21 min. **Show all**" | Above the legend. **The fault of 24 December is repaired:** readable and pressable with an open card |
| Location refused | "The location is not available. Search or tap the map instead." | Black message |
| Water, or no timetables there | "No travel times here: this spot is on water, or in an area this page has no timetables for." | Black message |

From the code, not seen on screen:

| State | Exact text |
|---|---|
| Slow connection | "The connection is very slow at the moment. The page goes on loading. **Try again**" |
| Page renewed meanwhile | "This map has been updated. Reload the page. **Reload**" |
| Anything else | "Something went wrong. **Try again**" |
| Asking for the location | "Asking the device for its location…" · "This browser does not give its location." |
| Places outside the countries | "1 place of this list lies outside the countries on this map. It does not count now." · "3 places of this list lie outside the countries on this map. They do not count now." |

## Faults seen in the new design

| | Seen | Advice |
|---|---|---|
| 1 | Phone, every place has weight 0: the whole map is grey and **nothing says why** (with three places only the title: "Average from 0 of 3 places"). The laptop says "Every place has weight 0." | Show the sentence on the phone too, in the legend |
| 2 | Phone, card open and data missing: the red box **covers the card's name and its ✕** | Put the red text where "Calculating…" stands, in the legend |
| 3 | Without a connection two messages lie on each other: the red one hides half of "The background map is not answering. Everything else works; search for a place to find your way." The second is also wrong then | While the red one stands, leave the black one out |
| 4 | After a crash the legend says "10 places · not calculated (see the note **under Places**)". There is no "Places" any more | "10 places · not calculated. **Calculate anyway**", as a button right there. The long text stays in "Where from?" |

The long text, seen in "Where from?": "The device closed this page while it was calculating these places, probably because its memory ran out. They are not calculated again by themselves. Load a shorter list, or **calculate anyway**".

## Still missing

| | Advice |
|---|---|
| One fixed place for all messages: now there are four (red box, black message, white box above the legend, legend) | **Two are enough.** What lasts stands in the legend: calculating, no connection, slow, renewed, not calculated, weight 0. What passes is the black message: location, water, Undo. "Nothing within …" stays above the legend |
| While a setting is open on the phone, the legend is gone, and "Calculating" with it | **Add** a thin moving bar on the upper edge of the panel |
| 49 places: no count, no time left for at least 45 seconds | **Add** "13 of 49 places". If the calculation cannot tell, leave the bar alone and say "This can take a few minutes" |
| Places outside the countries: only said inside "Where from?" | **Add** to the first line: "From ESN North (10 places, 1 not counted)" |
| "This map has been updated. Reload the page. Reload" says it twice | "This map has been updated. **Reload**" |

Settled since 24 December: the filter stays chosen when no tile fits, and the fourth line and the small button go on saying it ("within 21 min").
