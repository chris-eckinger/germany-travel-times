# A saved picture in the hands of somebody who has never seen the page

Research note, 24 December 2026. "Save as picture" (trial) makes a picture that is sent on. Whoever gets it has no page, no card and no tap. Do they understand it?

**In short:** yes, mostly. All eight readers knew within seconds what the picture is, and with one place nobody took the average for the 10:00 trip. Four small changes make it better. The lead session agreed; they are ready as a patch:

1. **The legend in the colours as they look on the map** (68% over a light ground), instead of full strength.
2. **"Each colour: the average of these 3 trips."** instead of "Average of all places."
3. **"Make a map like this for your own place: <address>"** as the first line below the legend. The address then drops out of "made on 24 December 2026 with …".
4. **No "1" on the marker when there is only one place.**

![Before on the left, with changes 1 to 3 on the right](saved-picture/before-after.jpg)

**Patch:** [`picture-words.patch`](saved-picture/picture-words.patch), for `c5d0fa03` (branch `claude/research-walks-tiles`) after [`town_and_name_alert_c5d0fa03.patch`](after-the-spot/town_and_name_alert_c5d0fa03.patch). With unequal weights the sentence is "Each colour: the average of these trips, some count more." Its check, `checks/site/picture_words_check.js`: all 7 passed, without the patch 5 of 7 fail. The check of the name patch still passes with it (all 14).

Own pictures from the published page; map data © OpenStreetMap contributors. The names are invented.

## What the readers said

Eight fresh language-model helpers, **not people**, each with one picture and nothing else. Two pictures (from Göttingen; from three friends in Hamburg, Berlin and Cologne), each as it is today and with changes 1 to 3; two readers for each.

| | Today (4 readers) | Changed (4 readers) |
|---|---|---|
| "Map colours look paler than the legend, I was guessing" | 3 | 0 |
| Three friends, colour at Frankfurt (4–5 h around it) | "3–4 h, could be 4–5" (both) | "4–5 h" (both) |
| Three friends, beside the own marker (4–6 h) | "4–5 h" (both) | "4–6 h", "5–6 h" |
| Whose time is it? | the average of us three, 75% sure (both); "places" could be all towns in Germany | the average of our three trips, 85 and 90% sure |
| How do I make my own? | type in the address, 65 and 75% sure (one place); "nothing says so" | "Yes", 85% sure (both) |

"Around Frankfurt" is the middle value of the tiles within 13 km, read from the page. "Beside the marker" comes from the colours of the picture, because the marker covers about 170 km there.

**Why the legend misleads:** tiles lie at 68% over the background map, the legend shows the full colours. Dark steps then look one step quicker than they are, and 4–5 h comes close to the brown for "more than 24 h". This is the finding of [legend-colours.md](legend-colours.md), where the same change is a trial for the page itself (`legendcolours=map`). In the picture it counts for more, as nobody can tap to check. The scale of "Best areas in detail" is already drawn that way in the picture (`web/picture.js`).

## What the changes do not solve

- **Brown:** in both versions readers wondered for a moment whether the reddish-brown middle of Germany means "more than 24 h". They settled on the right answer, but mostly only 55 to 65% sure. The colour scale is decided, so this is only noted.
- **Pale lilac (6–8 h) looks "lighter, so better"** or like lakes, to six of eight at first. Same remark.
- **All four in the group ask Lena "how long would each of us need?"** The picture cannot say so, on purpose: no single person's times are shared.
- **They do not know whether the address opens their map.** It does not, also on purpose: no places in links.

## Looked at and left out

- **A word for land without colour** (Switzerland, Austria): all four guessed "no data", 65 to 75% sure.
- **A mark for the best meeting area:** the page names no best tile (`SPEC.md`, section 2).
- **Which hours "except nights" means:** three asked, nobody drew a wrong conclusion.

## Limits

Two readers per picture are few, and helpers read small print more patiently than people. Changes 1 to 3 were tried together, so which one helped is my inference from the answers. Change 4 was not shown to readers; it comes from all four readers of the picture with one place asking what the "1" means. Phone view only.
