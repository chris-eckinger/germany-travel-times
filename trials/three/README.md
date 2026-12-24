# Three trials from fair division

Four patches for `claude/equal-countries-ui` at `3f4ca01b`. In that branch: `git am trials/three/*.patch`, in this order, then pack the page as usual. They change `web/` and `checks/site/`, not the packed page in `docs/trial/`. New files: `web/together.js` (loaded on first use), `web/suits.js` and `web/second.js` (both small, loaded with the page).

All are off by default and have their sentence and their example for "Show me".

| Key | What it does | Picture |
|---|---|---|
| `together` | Line on the card, 2 to 12 places: "About 8 h 30 together on a day out" or "Too far for one day: plan a night". A tap on it says what is assumed and who sets the limits | [together.jpg](together.jpg) |
| `suits` | Button under the colours, 2 to 4 places: each tile in the colour of the place with the shortest trip, paler the more equal the trips are. The legend shows names | [suits.jpg](suits.jpg) |
| `second` | Button on the card, from 5 places on, also with 49: the tapped town is one meeting place, and each tile shows the average if it were the second and everybody went to the quicker one. The card says who would come | [second.jpg](second.jpg) |

Nothing is added to the row "On average | Longest trip". Nothing extra is calculated until a trial is used.

The fourth patch lets "Show me" clear the questions of the trials before the next example. It also keeps house numbers of searched addresses and "My location" out of saved pictures and the printed sheet of the two map trials.

While a second meeting place is asked for, the card leaves out every line about trips to this one place (parts of the day, "Better stay the night", "Where does the time go?" and so on), because the number above them is an average with two places.

The pictures contain data from many countries, France among them (Mobility Data Licence for Paris and Lyon). The page names all sources.

## Checked (Chromium, laptop and phone size)

On `3f4ca01b` with the four patches: `second` at laptop size, `together` at phone size on the example, `trial_names` with addresses from the search, and the pictures.

On `78276720` with the same patches, except for the house number of the first meeting place (the page changed little between the two):

- `together`: the line for six spots is that of a plain recount.
- `suits`: every tile compared is in the colour of the recount.
- `second`: with six places every tile compared, in both directions, at most 0.002 minutes from the recount. With 49 places five tapped tiles, no difference.
- "Show me" for all trials, `for_everyone`, `several_places`, `second_list`: all passed at both sizes. `ranges_and_towns` and `card_lines_long_list` passed too.
- All trials switched on together, two examples at both sizes: no script errors.
- `week_list`: not finished within 25 minutes beside other checks; no wrong value until then.

## Not checked

Firefox, Safari, a real phone; packing with `prototype/pack_trial.py`; `together` with 7 to 12 places, and its button on mobile data; the three trials while the browser translates the page.

## To know

- `second` with 49 places: 30 to 45 seconds on the test computer until the colours are there. The map is grey meanwhile and the page says "Calculating…". With six places it is about one second.
- `suits`: pale means at most 15 minutes apart, or the shortest at least three quarters of the longest. Strong means that the longest is over twice the shortest. How much a place counts plays no part.
- `suits`: for red-green colour blindness the strong colours stay apart (calculated distance 11 to 15; 8 is the usual minimum). They were not shown to a colour-blind person.
- `together`: nobody leaves before 8:00, everybody is home by 22:00, in the local time of each place. Rounded to half an hour.
