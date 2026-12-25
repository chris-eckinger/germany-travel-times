# The joined page, 76f732aa

22 countries on the new walks and the new controls, for the first time in one page. Chromium only: Firefox and WebKit are not installed here.
The scripts expect `serve.js` of `checks/site/` beside them.

| Point | Result |
|---|---|
| Page against the full search (`checks/site/full_search.mjs`, whole timetables of 724b035b) | laptop: 10 places in 9 countries, 61 destinations, both directions, Mon–Thu, Sunday, D-Ticket on Mon–Thu: 3,660 pairs x 24 hours, no difference. Phone: 313 pairs, no difference |
| Phone, tiles for which the page holds no single hours | Freiburg as start: 8 of 61, their mean on the map is right |
| Names of main stations | 30 of 31 right. Dublin Connolly, tapped on its building (53.3531, -6.2463), says "Dublin, Mayor Street Lower"; 50 m further west it is right |
| No stop within reach | the sentence appears, laptop and phone |
| Moving, zooming, tapping, switching while it calculates | 3 places laptop and phone, 12 places laptop: finishes, no value without colour. 12 places on a phone: finishes, but my drags ended over the Atlantic |
| Returning visitor (383ecb16, then this page at the same address with the same storage names) | places, list, day and direction are kept; the old times are not used again; values equal a first visit |
| Page left open while the new one is published | says "This map has been updated. Reload the page."; after that all is there |
| D-Ticket and longer changes in picture, print, copied text | named in all three, both sizes |
| Copied list of towns | names neither the start, the day, the ticket nor the longer changes |

A false alarm of mine: with a mouse on an emulated phone the map can think it is still being dragged, and the page then waits.
With touch gestures it always finished.

## 5986d5db (a held map counts as at rest after three seconds)

| Point | Result |
|---|---|
| The case of the false alarm, mouse on an emulated phone | 9 of 9 finish (stuck before) |
| The same with touch gestures | 6 of 6 finish |
| Finger held for 5 seconds, then dragged on, while it calculates | the map follows, the calculation finishes, 3 of 3 |
| Copied list of towns | its first line names start, day, ticket and longer changes |
| Page against the full search, laptop, Mon–Thu, both directions | 1,220 pairs x 24 hours, no difference |

## The public page, 67edbf7f (stamp 42a7dc763e), 25 December 2026

Laptop and phone size, Chromium. First visit, one and three places, "More", slider per place, own list and coming back, list of towns, D-Ticket, longest trip, ESN East, old `trial/` links: right.
Times against the full search: 35 pairs x 24 hours at each size, no difference.
**Not as announced:** an address with `#trials=` still opens the page with the "Trials" part and all its switches.
