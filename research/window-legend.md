# The words for the "window" view

The view is an idea of another session (`ideas/medical-imaging.md`, section 5p, on `claude/ideas-medical-imaging`): for several places, all colours are spent on the places close behind the best one. The question here: how must its legend read, so that nobody takes the numbers for something else?

**Recommendation: write the real averages on the scale, not the difference.** Then there is nothing to mistake, and the numbers match the card of a tapped tile.

> **Average from 5 places, Mon–Thu, except nights**
> shortest 3 h 25 · 3 h 55 · 4 h 25 · over 5 h 25

![The row at the true width of the phone legend, with short and with long times](window-legend/true-width.jpg)

**Corrected:** the first version of this note had a fifth number, 3 h 40. My pictures showed the legend 374 points wide, but on the phone it is 296, and there the second number ran into the first. With four numbers it fits, also with times over ten hours; the smallest gap is then 4 points (measured in a mock-up). The numbers follow the best place of the group, so the row has to be tried with long times.

![Left: the three forms tested first and, below, the recommended one still with five numbers; right: that one on the map. Drawn wider than the real legend](window-legend/four-forms.jpg)

The map is the picture of that session with other colours, a mock-up at phone size.

## What readers said

Five fresh language-model helpers, **not people**. Three began with one form each and then saw the others; two saw only the form with real times and few numbers, one of them right after the ordinary map.

| Form | Result |
|---|---|
| 1. "Longer than at the best place (3 h 25)", 5, 10, 15 … | easiest to misread, said all three: "20" looks like a trip of 20 minutes, the title like half a sentence |
| 2. "Extra time compared with the best place", +5, +10 … | clear, one of three found it best overall; the real time has to be added up |
| 3. "… coloured from the best", 3:30, 3:35 … | quickest for "how long do we travel?"; "3:30" looks like a time of day, "coloured from the best" puzzled all three |
| 4. "Average travel time from 5 places", best 3 h 25, 3 h 40 … | both read it rightly at once; "best" was read twice, grey looked like "no data" |

The recommended words are form 4 with the last two points mended ("shortest", "over 5 h 25" below the grey). **This last version, and the row with four numbers, were not read again.**

## Three things beside the words

1. **Dark changes its meaning.** On the ordinary map darker means longer within every colour group. In my picture dark meant short, and the helper coming from the ordinary map first took it for "long trip". So the shortest should be the most striking colour without being simply the darkest. Not tried.
2. **The pale grey means two things.** In my own trial "grey land" it says "no travel times here yet"; here it says "far behind". Far tiles need another tone, for example the palest step of the view's own colour.
3. **The steps are uneven** (5, 10, 15, 30 minutes). All five noticed it late or not at all, so pale places look closer to the best than they are. Even steps of 15 minutes up to one or two hours would be more honest, but show less right behind the best.

Four of five wanted the name of the best place in the legend. That is left out on purpose: `SPEC.md` asks for a map of all tiles, not a single best one. Place names on the map itself, with the minutes beside them, answer the same wish.

Two web searches (maps of differences against absolute values; rescaled colour scales) found no study on exactly this.

## The built view, shown to fresh readers

The interface session has built the view as a trial (commit `d8d993c7` on `claude/equal-countries-ui`, pictures `trials/interface/shortest-phone.jpg` and `shortest-laptop.jpg`): light for the shortest times, eight steps of 15 minutes, the darkest step for everything more than two hours above the shortest. Four fresh language-model helpers, **not people**, saw one still picture each, two the phone, two the laptop.

- **The numbers are read rightly.** All four took them for average times of the five places, none for differences. All four would meet around Leipzig and Halle, with Berlin close behind.
- **The dark area is not mistaken for missing data.** Three read "over 5 h 20", one of them after wondering about missing data. The fourth would only say "clearly not among the best", because the colour matches no step of the legend.
- **The legend shows other colours than the map; all four said so unasked.** The far land is a medium grey-green on the map and almost black in the legend. Calculated as in [legend-colours.md](legend-colours.md): 8 of the 9 steps look closer to a quicker step of the legend than to their own. The same remedy fits, and here it should be built in from the start.
- **Also missed by all four:** a mark for the visitor's own places. One warned that the bright stars could be taken for the friends' homes. "not connected yet." left all four in doubt whether data or trains are missing.

### Words for the switch

"All times | Near the shortest" was understood by both laptop readers only with the help of map and legend. Three more fresh helpers got the row of buttons as text. Each was asked for a first impression of one wording, then ranked four. They had the explanation in the same text, so the first impressions are not truly blind.

| Wording | Places given | Mistaken for |
|---|---|---|
| All colours / Best places in detail | 3, 1, 1 | a choice of palette; a zoom |
| Everywhere / Close to the best | 1, 3, 2 | near in distance |
| Whole map / Best areas | 2, 2, 3 | a zoom; a plain filter |
| All times / Near the shortest | 4, 4, 4 | times of day; fastest connection; short distance |

All three said that no short label explains the newly spread colours; the legend has to.

### Second test: first impressions without any explanation

Eight new helpers, two for each pair. They knew the other rows of buttons and that this row appears with the second place, but not what it does. Each gave every meaning that came to mind, with a share in percent. The fourth pair was put together after the first three had been tested.

| Pair | Right meaning (colours spread over the best) | Main mistake | Would press it |
|---|---|---|---|
| Usual colours / Shortest trips in detail | 55, 55 | the shortest of the friends' trips: 13, 12 | 65%, 70% |
| All times / Shortest times in detail | 45, 45 | fastest connection of the day: 13, 20; shortest of the friends' trips: 10, 15 | 65%, "probably" |
| Whole map / Best areas in detail | 33, 45 | the map zooms in: 35 (first thought), 30 | 85%, 85% |
| **Usual colours / Best areas in detail** | **55, 55** | only a filter: 20, 20; zoom: 13, 13 | 80%, 85% |

**My recommendation: "Usual colours | Best areas in detail".** "Usual colours" says that the row is about colours; "Best areas" names what the visitor is looking for and is not taken for another kind of travel time. The two mistakes that remain clear up on pressing. "Trips" and "times" on the right button can lead to a wrong number being believed, which is worse. Several helpers warned that the legend must change visibly with the button.

Limits: two helpers per pair, language models and not people, text only. The percentages are their own estimates; the order matters, not the figures.

### Can neighbouring steps be told apart on the map?

**Evidence.** [Brychtová & Çöltekin 2015](https://doi.org/10.1080/23729333.2015.1055643) (English, read in full; 211 people online, 32 in the laboratory) asked whether two marked areas of a map have the same colour. With shades of one colour, 98% were right online at a colour distance of 10 (CIEDE2000), 78% at a distance of 2. The authors call 10 safe and do not recommend the smaller distances they tested. Shades of one colour took longer than different colours. The same authors found in [2016](https://doi.org/10.1080/15230406.2016.1140074) (abstract only) that it gets harder the further apart the two areas lie.

**And with a whole legend?** [Gilmartin & Shelton 1989](https://doi.org/10.3138/w836-5k13-1432-4480) (English, read in full; 40 geography students with 90 maps each in shades of a single colour, in a laboratory) is closer to our case: find the shade of one area in the legend. With four classes 91.9% were right, with eight 68.2%. Six and seven classes did not differ reliably. More classes also took longer. They cite a dissertation with printed maps (Mersey 1984, not seen by me): 96% right with three classes, 70% with five, 66% with seven, 26% with nine, after an allowance for guessing. So nine shades of one colour are too many, and even six will not be read rightly by everybody. Old screens, evenly spaced shades, and only one area asked about: the order counts, not the exact figures.

**Calculated for our tiles as drawn on the land (68%):**

| Scale | Distance between neighbouring steps |
|---|---|
| Ordinary scale, 16 steps | 10.9 to 52.7: all above 10 |
| New view, 9 shades of teal | 4.2 to 8.9: all below 10; the four lightest pairs 4.2 to 4.9 |
| Proposal, 6 shades of the same teal | 8.9 to 9.1 |
| For comparison, 5 shades | 11.1 to 11.3 |

So the ordinary scale does well here, a point in favour of its changing colours. The new view promises 15 minutes but shows them least clearly where they matter most, near the best places.

**Proposal:** four steps of 15 minutes for the first hour, one step for the second hour, one for everything beyond. This replaces my earlier advice of eight even steps. The first colours (`#a8ffe9`, `#4ed4bd`, `#15a291`, `#07756b`, `#03504b`, `#0a3231`) were changed after a look at the map, see the next section.

**What speaks against it:** the steps are no longer even, and within the second hour nothing can be told apart. Six shades stay just under 10. Five shades would be above it, but with steps of 30 minutes or without the second hour. The study asked "same colour or not", not "which time is this".

## Six steps, built and shown to fresh readers

![Left: the view as built first, nine shades. Middle and right: six steps, phone and laptop](window-legend/six-steps.jpg)

**How to try it:** [window-legend/six-steps.patch](window-legend/six-steps.patch) changes the view on `claude/equal-countries-ui` (state `5788341`), with the new words for the switch and the view's own check. That check passes, 12 of 12, on laptop and phone.

Seven fresh language-model helpers, **not people**, saw one still phone picture each. The questions did not mention steps of different width.

| Version | Readers | Result |
|---|---|---|
| Six fields of equal width, two sets of colours | 3 | All fields and the three trips asked for (Frankfurt, Nuremberg, Munich) read rightly. All three noticed that the fifth field covers a whole hour, but only by comparing the numbers. All three found fields 4 and 5 hard to tell apart |
| Fields as wide as their time, clearer gap between 4 and 5 | 2 | All right again. Nobody mixed up fields 4 and 5 any more. "over 5 h 21" still seemed to stand under two fields, as for two of the three before |
| **The same, "5 h 21" under its border, "longer" above the dark end** | 2 | All right again, and nobody was unsure where the number belongs. Both missed a "more than" at the dark end, but read it rightly |

**Recommended:**

- Colours `#a8ffe9`, `#52d6bf`, `#18a695`, `#087b70`, `#054a45`; for everything beyond first `#041414`, now violet `#2a1466` (next section). On the map the neighbours are 8.6, 8.7, 8.5, 11.9 and now 28.7 apart (before 15.8). With the colours calculated first, the second hour hardly stood out from the far land.
- Every field as wide as the time it covers. So the bar itself shows that the fifth step is an hour.
- Every number under its border, "shortest" and "longer" above the two ends.

**What speaks against it:**

- The far land was darker and greyer than before (since changed, next section). All seven read it rightly as "over 5 h 21", but all seven also said that at first it looked like missing data, a shadow or a night map.
- The first three gaps stay a little below the safe distance of 10.
- In the second hour all places look alike. In the nine-shade picture the stars around the good cities look livelier.

**Not solved by the six steps alone** (see "Together with the dots"): land without colour is not explained in the legend, the visitor's own places are not marked at this zoom, and Leipzig, the best place here, has no name on the map. All seven mentioned each of these. All took the land without colour for missing data, but only by its edge along the borders.

## Which colour for the far land?

![Dark grey-green, petrol, violet](window-legend/far-land.jpg)

Far places should not look faded or missing. Six more fresh language-model helpers, **not people**, saw one phone picture each, two per colour, with one question: what does the colour that covers most of Germany mean?

| Colour beyond the second hour | First impression at a glance | After a closer look |
|---|---|---|
| Dark grey-green `#041414` | "no data" or "not reachable", both | over 5 h 21, both |
| Petrol `#022c4a` | "far away / poorly reached", both; besides, one thought of a dark map background, one of a "covered area" | over 5 h 21, both |
| **Violet `#2a1466`** | "far away" or "slow to reach", both; one more as "perhaps", after "covered area, no special value" | over 5 h 21, both |

**Recommended: violet.**

- Nobody took it for missing data.
- The ordinary map already uses violet for its longest times (6 to 24 hours).
- It is the furthest from the second hour: 28.7 on the map, petrol 15.2, grey-green 15.8. Simulated for red-green blindness it is still 16.3, petrol 10.3, grey-green 11.1.
- It is still a little darker than the second hour, so the order also holds in grey.

Dark blue was ruled out without a test: on the ordinary map it means less than an hour. Petrol is close to the sea in tone, and the good areas stand out least in it.

**Against it:** the view no longer has a single hue. Violet begins two hours above the shortest time, on the ordinary map at six hours, so for a group close together the same colour means less time. One later reader found green and violet equally muted.

## Together with the dots

![The view with violet, with the visitor's places as dots and the clearer legend words, phone and laptop](window-legend/with-dots.jpg)

[window-legend/six-steps-with-dots.patch](window-legend/six-steps-with-dots.patch) joins this view and the three trials of [europe-view.md](europe-view.md), for state `5788341`. Link: `#trials=1&window=on&dots=on&legendwords=clearer`. The view's own check passes with it, 12 of 12, on laptop and phone; that check does not switch the dots on.

Two more fresh helpers, one with the phone picture, one with the laptop picture:

- **Both took the dots for the friends' starting places** ("sure", "fairly"), not for suggested meeting points.
- **Both read the land without colour rightly and were sure**, from the line "Without colour: no travel times here yet." Without that line, readers had to infer it from the edge along the borders.
- The phone reader would meet in Leipzig, the laptop reader in Berlin, with 3 h 21 to about 3 h 50. Measured in the picture, Berlin is mostly in the second and third steps (3 h 36 to 4 h 06): a good place, but rated a little too well. The larger light patch won over the lighter small one. **Corrected later:** the central station itself is at 3 h 21, the shortest time of all, so the reader was right; the picture shows it too coarsely.
- "Usual colours" was understood on the laptop as the same times in the standard scale.

**Still open** (names: see the next section): Leipzig has no name on the map. A dot can cover the very spot one wants to see; the laptop reader noticed that in Berlin. A place just outside the picture is missed: one reader looked for the fifth dot.

## Names and minutes at the best areas

![The same map for five places, on a phone: without and with names and minutes](window-legend/names.jpg)

Left as it was, right with the trial "Minutes on the map" of another session (`claude/ideas-astro-physics`), changed for this view:

- **The towns with the shortest times get their name first**, and up to two steps of zoom earlier. Several towns are named, no single best one.
- Names of countries and of the visitor's places make room: "Dresden Hbf" moves below its dot so that Leipzig fits.
- The small dots take the colours of this view.

**Six fresh readers** (language-model helpers, not people), two for each version, one question: where should the five meet?

| | Best towns named from the map | Times |
|---|---|---|
| Without names | none of the first three; both knew Leipzig, Halle and Erfurt from geography only | a rough range from the colour |
| First version, Leipzig missing | Erfurt, Fulda; the brightest area "has no name" | exact for those |
| **Final version** | Erfurt, Leipzig, Fulda, Nuremberg, both readers the same | exact: 3 h 24, 3 h 30, 3 h 50, 3 h 58 |

- The first version was close to misleading: a visitor who does not know the country "might just pick Erfurt".
- Both readers of the final version were very sure and said the middle of the map is not crowded.
- They worked out the meaning of the two kinds of dots; nothing on the page explains it.

**Still open:**

- The visitor's own places show no time. Berlin looks good on this map, and five of the six mentioned it, but it carries no number. Solved in the next section.
- Halle still has no name on the phone at this zoom; one step closer it has.
- Far towns (Rønne, 18 h 11) seem useless to the readers. They also complain that 5½ and 18 hours look alike, and those numbers are what tells them apart. I would keep them.

## The visitor's own places carry a time too

![Phone: the five places entered (black rings) with their average time](window-legend/own-places.jpg)

**For these five places the best spot of all is one of them: Berlin Hbf, 3 h 21.** It was the one good place without a number. Checked on the page without these additions: the times of all five places agree, and Berlin's is exactly the shortest anywhere.

Two fresh readers (language-model helpers, not people), one phone and one laptop:

- **Both now propose Berlin first**, then Erfurt (3 h 24). Four readers of the versions with names but without this time all had Erfurt first.
- Both read "4 h 40" at München rightly as the average of all five if they met there, about 85% sure. Both add that at first glance it could be taken for that friend's own journey.
- Both told the black rings from the small dots, and both miss who travels longest. The page has "Longest trip" for that.

It appears with two to twelve places. With one place it would only say "0 min". The time is that of the exact tile, at every zoom.

**Still open:** the open middle of the ring shows the coarse colour of the map below, so Berlin's ring looks a step darker than 3 h 21.

## Who travels longest: is the switch found and understood?

![Phone, the same five places: on average, and the longest trip](window-legend/longest.jpg)

**The two maps give different answers.** On average Berlin is best (3 h 21), but someone travels 7 h 38 to get there. In Fulda the average is 29 minutes longer (3 h 50), and nobody travels more than 4 h 18.

Eight fresh readers (language-model helpers, not people):

- **Found:** two saw the laptop page on "On average" and were told that nobody should have a terribly long journey. Both would press "Longest trip", about 85% sure, and explained it rightly. Small doubt of both: it could mean "show the places with the longest trips". For the phone see the next section.
- **Understood:** all five who saw the map with "Longest trip" read it rightly and proposed Fulda. All say that the heading of the legend made the difference; at first glance they took the number for an ordinary travel time.
- **Changed: the words over the bar.** "shortest" right under "Longest trip" read like a contradiction (both readers). "best … longer" was no pair of opposites (both). **"best … worse"** was read without trouble (one reader). "On average" keeps "shortest … longer".
- **Tried and taken back:** no time at an own place that is out of the question, such as Berlin's 7 h 38. The first wrong guess stayed, and both readers missed the times ("I can't tell how much worse").

**Still open:** the first glance. Every number on the map could be taken for one journey until the heading is read.

## On the phone, and the card after a tap

![Phone: the closed panel, the open panel, the card after a tap on Fulda on average and with the longest trip](window-legend/phone-steps.jpg)

Five fresh readers (language-model helpers, not people).

- **Found on the phone too** (two readers). Both would first press the bar at the bottom (75 to 80% sure) and there "Longest trip" (90%). Both note that the closed bar names only places and days, nothing about average or longest.
- **The card is understood** (three readers). All explain its lines rightly and name who travels longest and shortest: Dresden 4 h 18, Hamburg 3 h 25. This answers the question almost every reader had asked: who travels how long?

**Two faults found and repaired in the patch:**

- **The tapped town and its card did not agree.** A tap on "Fulda 3 h 50" opened a neighbouring tile with 3 h 59, because a finger covers many tiles there. While zoomed out, a tap on a town with its time now opens exactly that tile. Of the visitor's own places only the ring counts: with all of Europe in view, the name "Berlin" lay over Hamburg and caught its taps.
- **The bars in the card contradicted the map.** They kept the ordinary colours, so Fulda was "best" on the map and dark red in the card. In this view they are now grey; one reader read them rightly by their length.

**For whoever decides on the card (its words were not touched):**

- "Add as place" is the big button, but someone who has found a meeting place does not want a sixth start. All three say so.
- "3 h 50 by day" stands over "Day 3 h 44" (one reader).
- The residents of the tile and the note about Delmenhorst seem out of place to all three.
- With "Longest trip", Dresden has 4 h 18 in the card (from Dresden to Fulda) and 8 h 48 on the map (the longest trip to Dresden). Right, but one reader found it contradictory.

## How to try it

- The six steps with violet, the dots (now open rings) and the clearer legend are part of `claude/equal-countries-ui` since `069b43e`. The two smaller patches here are no longer needed.
- **[window-legend/names.patch](window-legend/names.patch)** adds names, minutes and the times of the own places to that state. It needs the data files of the minutes (`s.bin`, `s-set-paris-lyon.bin`, `summits.json` in `ideas/astro-physics/summits/` on `claude/ideas-astro-physics`) beside the page's tiles. Link: `#trials=1&window=on&dots=on&legendwords=clearer&summits=on`.
- The view's own check passes with everything switched on, 14 of 14 (one check is new, for "best … worse"), laptop and phone. The page's other checks have not been run with it.
- **A fault of the minutes, repaired in this patch:** the page counted its memory wrongly while they were on and threw away every fine tile out of view. 473 packets in four jumps of the map, none after the repair. Unrepaired, the shortest time was not found within 40 seconds; now it takes about 5. The other session has been told.
