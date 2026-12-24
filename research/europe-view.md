# Reading the map when all of Europe is coloured

The page that draws by regions starts with every country coloured. What does that make easier or harder to read, and what would help? First seen on `claude/always-on-tiles` at `f4af225`; patch and pictures now fit the live page of 23 December (sources `527a2ae`). Seen with Berlin alone and with Berlin, Köln and München.

Pictures, now and with the three trials: [phone](europe-view/phone.jpg), [laptop](europe-view/laptop.jpg) (own screenshots).

## Three trials

All are in [zoomed-out.patch](europe-view/zoomed-out.patch), which applies to `527a2ae` (`git apply research/europe-view/zoomed-out.patch`). All are off by default and can be tried one by one. Link: `#trials=1&dots=on&legendwords=clearer&ground=grey`.

**1. A dot at each of your places while the map is zoomed out.** The traced tile that marks a place is too small to see there, so nothing marks it at all.
- Same dark colour as the traced tile, with a white edge. It fades out between zoom 10 and 10.5; from there the traced tile takes over.
- Each dot carries the visitor's own name for the place ("Köln Hbf"). Where it collides with a name of the background map, the visitor's name wins; a town name close to a dot disappears. The background map itself is not changed.
- Names longer than 24 characters are cut. More than 12 places get smaller dots and names, and names without room are left out. Tried with the list of 49 sections.
- **This touches a decision of the owner** (20 December: no badge, traced tile outline, dark markers). That was made when the map showed Germany only. It is a proposal, not a correction.

**2. Clearer words in the legend.**

| | Now | Trial |
|---|---|---|
| several places | From your places, Mon–Thu | Average from 3 places, Mon–Thu |
| one place, short name | From your places, Mon–Thu | From Berlin Hbf, Mon–Thu |
| grey tiles in view | not connected yet. | or without colour: no travel times here yet. |
| no grey tiles, map zoomed out below zoom 7 | nothing | Without colour: no travel times here yet. |

The last row matters on phones: there the grey tiles are often not loaded, so nothing explained the blank countries.

Not covered: a grey country that has times of its own but no link to the visitor's places is also "no travel times here yet". That is true for those places, but less exact than "not connected".

**3. Grey land while the map is zoomed out.** The background map paints land pale green, and the legend has pale green for "up to 30 minutes". Beside coloured countries, Poland and Austria therefore look as if they had a colour, and a very good one.
- Below zoom 7 the background's land, woods, parks and hills are grey; from zoom 7 to 8 their usual colours come back. Sea, borders, names and roads stay as they are.
- Blank countries and the grey "not connected" tiles then look alike, so one line in the legend covers both.
- Checked: switched off again, every colour of the background map is exactly what it was.
- Against it: the map loses some of its friendly look, and hills are harder to see.
- Evidence, only indirect: the background changes how people order map colours. In a test with 47 people about one in five reversed the order because of it, and medium-dark backgrounds made it hardest ([McGranaghan 1989](https://doi.org/10.1559/152304089783813918), English, abstract only). That is why the grey is a light one. I found no study of a green background beside a scale with green in it.

## What readers did

**The table is about the first form of the dots, without names.** The third dot, which nobody could name on the phone, is why they now have names. One more fresh helper then saw the named dots on the phone: all three places at once and "sure", average "fairly sure". That helper still found no reason for the blank countries, which led to the last row of the table above. Two more helpers saw it: both understood Switzerland and Poland as "no times yet".

On the usual background three of the seven helpers took Poland's pale green for "quick", at least at first glance, one of them in spite of the new line. The eighth saw the grey land and did not. One reader proves little, but the cause is plain in the picture.

Five fresh language-model helpers played first-time visitors, each with its own pictures. **They are not people**, and they saw still pictures, not the page. This shows what a picture says, not how visitors behave. Each version had only two or three readers.

| Question | As now (2 phone, 1 laptop) | With the trials (1 phone, 1 laptop) |
|---|---|---|
| Where do the trips start? (three places) | Both phone readers: cannot tell. Laptop: from the list and the town names, "no markers on the map" | Laptop: all three at once. Phone: Berlin and München; the third dot has no town name at that zoom, "Cologne or Düsseldorf" |
| Whose time is the colour? | Both phone readers guessed the longest trip (**wrong**). Laptop: average | Both: average |
| Norway, Switzerland, Poland? | All: probably no data. Doubts: "no trains go there", "you can't get there", "Poland is green, so it's quick" | Both: no travel times yet, read from the legend. Both still stumbled over the two looks, grey and plain map |

So the dots and "Average from 3 places" each removed a real misreading on the phone. The grey line helped a little; two looks for "nothing" remain.

**The two latest helpers also** asked what an average over several cities is good for. They had not chosen the places themselves, so this may come from the test. Both said that the brown for "over 24 h" looks like ordinary land.

**The same in all five, with or without the trials**
- **Pale violet (6 to 8 h) first looked nearer than dark red (4 to 6 h).** All five got it right after reading the legend, and all five put it among the most annoying points.
- "Show tiles" and its slider were not understood.
- All would have liked the best places to be named. `SPEC.md` rules out a shortlist, so nothing is proposed.
- Four of the five said that nothing tells them the map can be tapped. The pictures cannot show whether people simply try it.

## About the colours: a finding, no request

The ranges with hard breaks are the owner's decision. They are good for reading off a value. The price shows at the border between two ranges, where the longer time is the paler one. The zoomed-out map now has many such borders.

Evidence:
- Without a legend, 95 to 97% of the answers in a study with 214 people took the darker colour on a light map for the larger value; two thirds called themselves map experts ([Schiewe 2024](https://doi.org/10.1007/s42489-024-00171-z), English, read in full).
- With 544 people, one-hue scales were ordered easily and rainbow scales were not, but rainbow scales did well for reading off single values ([Gołębiowska & Çöltekin 2020](https://doi.org/10.1109/tvcg.2020.3035823), English, abstract only). That second half speaks for the present scale.
- With a legend people still answer faster when dark means more ([Silverman and others 2016](https://doi.org/10.1167/16.12.628), English, conference abstract).

None of these tested a scale made of several ranges like ours. If the owner ever reopens the scale, this border is the place to look.

## "Whom does it suit best?" (idea of another session)

One fresh helper read the right-hand map of `ideas/fair-division/who_longest.jpg` on `claude/ideas-fair-division`.
- Right: strong blue around Hamburg means that Hamburg has the shortest trip. Pale does not mean a good meeting place, "fair, not quick". The most equal areas were found.
- Unclear: "apart" (between which trips?), the title ("what is *it*?"), white looks like "no data" but is the fairest, and the order of the ten legend entries.
- Missing for a decision: how long the trips are.

My judgement: it answers "who gains here?" well, but it cannot stand alone as a map for choosing. As the card already lists every trip, a visitor would hardly miss it. It was not compared side by side with "Fair to all".

## Time maps that bend the map

Such maps move places so that distance is time.
- In a Dutch rail study (40 people in the laboratory, 88 online) they did better than maps with times written along the lines, above all for questions about time ([Ullah and others 2016](https://doi.org/10.1515/geo-2016-0035), English, read in full).
- Limits: most participants worked with geodata, online they chose their map themselves (55, 12 and 21 people), and **coloured areas like ours were not among the maps compared**. When a task said "distance", many went wrong.
- For several starting places people needed one bent map per place.

Not proposed: the page's main use has several places, and a bent map would lose the towns people look for.

## Area map or single trip?

In workshops in Boston 33 people used one of two versions of the same touch-screen tool ([Stewart & Zegras 2022](https://doi.org/10.5198/jtlu.2022.1760), English, read in full): 18 saw the area within reach of a place, 15 saw single trips with their parts.
- The area map was harder to use: 57 against 70 points on a common usability scale.
- It led to more talk: people pointed at it 4.1 times each, against 1.3. With single trips one person tended to stand in front of the screen, testing own trips.
- Only 17% said the area map made them think about their own travel, against 60% with single trips.
- Some did not believe the area because the timetable leaves out known delays.

Limits: few people, all from one group that campaigns for public transport, with a leader in the room.

My reading: it supports what the page already does, the area to look at together and the card with each single trip. It also shows why the way from the map to the card matters. Whether visitors find that a tap opens the card cannot be told from pictures; it needs one real person with a phone.

An older test of map tools says that people hardly grasp such interaction from the look of the map alone, but do so after a short demonstration ([Andrienko and others 2002](https://doi.org/10.1559/152304002782008369), English, abstract only). In a study with 122 people the simpler of two map interfaces led to better decisions ([Vincent and others 2018](https://doi.org/10.1177/2399808318764122), English, abstract only). Both speak against adding more controls.

## Does a good place vanish when the map is zoomed out?

**No, no change needed.** Below zoom 6.7 the page colours each cell of about 5 square kilometres by the first of its tiles alone, not by an average. A town with a fast station could therefore look slow. Measured on the page's own values (Mon–Thu, 98,163 cells around the middle of Germany, 2.2 million tiles):

| | Hamburg, Köln, München | Frankfurt alone |
|---|---|---|
| Shown time against the residents' average, cells with 1,000 or more residents | 3 min off (middle), 90% below 12 min | the same |
| Cells of that kind in another colour range than their residents' average | 2.0% | 2.7% |
| The 20 cells with the quickest tiles | 17 of them are still among the 20 quickest shown | not looked at |

Near a single place it is coarser: of the people within 30 minutes of Frankfurt, 23% live in cells shown as "½–1 h". Whoever looks for a home zooms in, and there every tile has its own colour. Limits: two examples, Germany only, cells smaller than two screen points not looked at as pixels.

Two studies behind the question, both read in their main parts, English:

- [Oesch and others 2025](https://doi.org/10.1080/00087041.2024.2447628): 333 readers of a Swiss newspaper, most on phones, read the values of small countries on world maps. With each continent enlarged 87% were right, with the plain map in two halves 72%. Estimating an average from the colours of a whole map failed for most (15 to 36% right). **For us:** at Europe size nobody should have to judge "how good is this country overall"; the page never asks that. Enlarging parts makes no sense on a map one can zoom.
- [Gołębiowska and Çöltekin 2020](https://doi.org/10.1109/tvcg.2020.3035823): 534 pupils, seven rainbow colours against seven shades of orange. Without a legend hardly anyone agreed on the order of the rainbow colours (101 different orders). With a legend, looking up single values was as exact or more exact with many hues, and quicker; seeing a general pattern was better with one hue on maps of areas. **For us:** our ranges in different hues are good for looking up a time, but only with the legend in sight. So the legend has to stay visible on the phone. No reason to reopen the colour scale.

## What was searched

- OpenAlex, by meaning, English: travel-time map user study; uncertainty of travel time; missing data on maps; own position and landmarks off the screen; projection and legend; direction of colour scales.
- OpenAlex, by meaning, English, second round: do people find out that a map can be tapped; tests of travel-time tools with citizens. Followed the works citing [Poplin 2015](https://doi.org/10.1080/15230406.2014.991427) (63, the 40 most cited looked at).
- OpenAlex, English, fourth round, by meaning: reading coloured maps when zoomed out on phones (12 looked at, 2 read).
- OpenAlex, English, third round: how maps show "no data" (by words, 51 hits, the first 12 looked at, nothing that fits); colour of the background map under coloured data (by meaning, 12 looked at).
- OpenAlex, Chinese: 等时圈, 出行时间, 时间地图 with 可视化, 认知, 眼动. Japanese: 所要時間, 時間距離, 等時間 with 地図. Nothing that fits.
- Web: Chinese (same terms), German "Erreichbarkeitskarte, Reisezeitkarte, Verständlichkeit, Nutzerstudie, Isochronen", French "carte isochrone, anamorphose, compréhension", Dutch "reistijdkaart, isochronenkaart, begrijpelijkheid, gebruikersonderzoek". No user study in Chinese, French or Dutch.
- German: a thesis at TU Berlin showed 40 people two walking-time maps; 27 preferred plain circles to the real reachable shapes, 13 the shapes; 29 preferred minutes to metres. Not representative, says the author ([Wilke 2013](https://doi.org/10.14279/depositonce-3755), survey chapter read; the abstract says "about three quarters", the chapter's own number is 27 of 40).

No study in any of these languages tested a map like ours: coloured areas, public transport, several starting places. The searches were short, one or two per language, so this is no proof that none exists.

Also useful for the dots: Google Maps shrinks saved pins to small dots when zoomed out instead of removing them ([9to5Google, February 2025](https://9to5google.com/2025/02/07/google-maps-dot-pins-test/), a news report on a test, English). It also says that a changing mix of pins and dots confused some users; here all places change at the same zoom.

## Minutes on the map, together with the dots

The minutes are a trial of another session (`ideas/astro-physics/summit_minutes.py` on `claude/ideas-astro-physics`). Its patch and the one of this note run on one page without script errors, phone and laptop. Three fresh language-model helpers looked at still pictures; **they are not people**.

- **The numbers help.** With three places, the helper with minutes chose Hannover by 3 h 14 against Frankfurt's 3 h 15. The one without chose the same towns, but could only say "2 to 3 hours".
- **First version:** the best number had no town name beside it, and Strasbourg's 5 h 36 stood on the colour for 6 to 8 h. Both were changed: name and number now stand together, and a small square shows the colour of the exact tile (commit `a2d280cb`).
- **The square** (one helper, map from Paris): understood as the colour of the number, "fairly" sure, but at first glance "a checkbox, or the dot marking where the town is". Number and land still seemed not to fit at Limoges and Riom. The helper's own explanation was right (number for the town, colour for the surroundings), with a half suspicion of a mistake.
- **My suggestion, not tested:** put the mark on the exact tile, as a small dot in its colour with name and number beside it. That answers "where is the town?" and shows the small quick spot that the zoomed-out map swallows.
- **Names:** Bezannes, Fleury-les-Aubrais, Saint-Pierre-des-Corps and Riom stand where a visitor looks for Reims, Orléans, Tours and Clermont-Ferrand.

### Do numbers on a coloured map help, or clutter it?

**They help people find the best place more surely, and cost time.** Read in the original:

- [Han and Nacenta 2020](https://graphicsinterface.org/wp-content/uploads/gi2020-23.pdf) (English; laboratory, 25 people in the analysis, large touch screen): coloured fields with and without a digit in every cell.

  | Task | Colour alone | Colour with digits | Time with digits |
  |---|---|---|---|
  | Find a given value | about 17% right | 83 to 85% | the same |
  | Find the highest or lowest value | 44% | 76% | more than twice as long |

  Colour with digits was liked best. A value shown only under the pointer, close to our card after a tap, was slower and less often right, but still liked better than colour alone.
- **What does not carry over:** there every cell had its digit, here only the best few have one, on a phone, over a street map. That fewer numbers cost less time is my assumption.
- [Stokes and others 2022](https://arxiv.org/pdf/2208.01780) (302 people, online, line charts, not maps): the charts with the most notes were liked best, those without text least.

**Evidence for restraint:**

- [Liao and others 2018](https://doi.org/10.1080/15230406.2018.1434016) (abstract only; eye tracking, made-up and real maps): the more labels, the longer the search for a name and the more complicated the map seems.
- [Label positions, 2024](https://arxiv.org/pdf/2407.11996) (110 people for this part, online, empty maps with a white ground): the preferred label area was 12.5% of the map (median), with wide differences between people (standard deviation about 7 points). A preference, not a measure of reading. Web summaries give 17%; that is the mean of the density close around each point, not of the whole map.

**Our phone map, measured** (390 × 844, three places; the room the map program reserves for names and signs, so a little more than the letters; the first version of the minutes):

| View | Without minutes | With minutes |
|---|---|---|
| All of Germany | 14.9% | 18.0% |
| Around Hannover, zoom 7 | 6.6% | 11.4% |
| Town, zoom 10 | 17.2% | 17.8% |

**What follows (judgement):** the minutes are worth their room at middle zoom. Over all of Germany the map is already above what people liked, so there only the best few, not one for every region.

**Where the name should stand:** 329 people in the same 2024 study preferred it above the point, then below, then right, against the old map-makers' rule "top right". The dots of this note already try above first, then below. A dot for the minutes should do the same.

Searched: web search in English, Chinese (数值注记, 分级设色, 注记密度, 眼动) and German (Choroplethenkarte, Werte beschriften, Nutzerstudie); four works looked up in OpenAlex. No study found that tests numbers on a travel-time map.

**Third version of the minutes** (commit `44849e2e`: a round dot in the colour of the tile instead of the square, name and minutes beside it), together with the dots of this note:

| Part of the map covered by names and signs, phone | without minutes | with minutes |
|---|---|---|
| All of Germany | 14.9% | 16.5% |
| Around Hannover, zoom 7 | 6.6% | 17.1% |

- Two fresh language-model helpers, not people, kept the two kinds of dots apart: large and black for the places entered, small and coloured for towns with their time. Both found Hannover by its number.
- Around zoom 7 the map is now full; fewer towns there would be better.
- The dots have the full colour, the land 68% of it. So Korbach (5 h 04) seemed to contradict the land around it, although both are the same step. The legend has the same problem: [legend-colours.md](legend-colours.md).

**Fourth version** (commit `80fd34e6`), built after these remarks: fewer towns from zoom 6 on, and dots as pale as the land. Measured again in the same way: all of Germany 16.5% as before, around Hannover at zoom 7 **12.3%** instead of 17.1%. Korbach's dot now has the colour of the land around it. It runs together with all four trials of this branch without script errors. This version has not been shown to a fresh reader.

![Phone, minutes and dots together, legend in the colours of the map: all of Germany and zoom 7](europe-view/minutes-and-dots.jpg)

### Do the three trials slow the start?

Hardly, if at all. Phone size, trials switched off, eight loads each with and without the patch, in alternation, on an otherwise idle machine without a graphics card, files from the same machine: first complete picture after 2.13 s (median) without and 2.31 s with; everything at rest after 2.34 and 2.31 s. The 0.6 to 0.7 s seen in the page check came from a single run each on a busy machine.

## Over 24 hours, and land without colour (24 December 2026)

Seen on the packed trial page with 22 countries, from Berlin Hbf alone, Mon–Thu, laptop size. "> 24 h" is no rare case there: Spain, Finland, Romania, Ireland, most of Norway and northern Scotland are brown.

**The brown is hard to tell from "3 to 4 h" for red-green colour-blind readers.** Colour difference (CIEDE2000, as mixed on the map with one pale ground; colour blindness simulated in its full form):

| Colour for "> 24 h" | usual vision | red-blind | green-blind | nearest step |
|---|---|---|---|---|
| now, `#8a6d5b` | 12.3 | **5.6** | **6.0** | 3 to 4 h |
| mauve, `#886078` | 10.2 | 10.3 | 11.5 | 4 to 5 h, 40 to 50 min |
| grey-violet, `#706878` | 13.7 | 10.9 | 11.7 | differs |
| dark brown, `#602000` | 14.1 | 13.6 | 11.9 | 4 to 6 h |

For comparison: two neighbouring steps of the scale are never closer than 10.7. [Picture](europe-view/over-24h.jpg): left now, right mauve; below as a green-blind reader would see it. There Finland and the land around Berlin nearly share a colour.

**What readers said** (two fresh language-model helpers for each new colour, **not people**, one still picture each; the brown of today was not tested again in this round):
- Grey-violet: both took it for "no data" at first. That is what the owner wanted to avoid with a colour of its own. Dropped.
- Dark brown: both read "very far" at once, but both could mix it up with the dark reds around Berlin, and it drew the eye before Germany did. Dropped.
- Mauve: calm, but both were unsure between "far" and "little data", both could mix it up with the reds around Berlin, and both noted that it is lighter than the step before. All read it rightly after the legend.

**So:** mauve helps red-green colour-blind readers and is no clear gain for anybody else. A small proposal: one value in `web/settings.js` (`noConnectionColour`). About 8% of men and 0.5% of women of European descent see red and green differently, most of them more mildly than simulated here. A tap on a tile always says "more than 24 h" in words.

**Land without colour is the larger stumbling block.** All six helpers found Poland odd, blank beside Berlin, and could not match its pale green with the grey square "not connected yet". They guessed the meaning from the missing colour. That speaks for the two trials above, clearer legend words and grey land, on the new page as well.

**Studies:** none found that tests how readers take blank or grey areas on a map. A [review of 61 papers](https://doi.org/10.5194/ica-abs-12-115-2026) (2026, English, two pages, read) finds no agreed way to show missing data and says that tests with users are still needed. In an [online experiment with 1,723 people](https://arxiv.org/abs/2309.00131) (2023, English, passages read) dark meant "more" in general, and a "hole" showing the background did not change that in the way expected. Searched on the web in English, German, French and Chinese; the database OpenAlex did not answer on that morning.

## Does colour everywhere draw the eye to empty land? (24 December 2026, reading only)

**Result: nothing to change.** Nobody seems to have tested leaving out thinly populated land on a coloured map with readers. The nearest study speaks for the decision not to fade far tiles.

| Finding | Study | How good |
|---|---|---|
| With everything off a route shown almost transparent, people looked there far less (3 against 36 looks in 30 seconds), but not more at the route itself, and remembered the route no better | [Keil and others 2018](https://doi.org/10.3390/ijgi7120469), English, read in full | 69 geography students, eye movements of 56; city maps with a route, not coloured areas; the authors think the memory task may have been too easy |
| Large areas dominate a coloured map, small ones are missed; for the lowest values it is the other way round | Schiewe 2019 and 2023, see [reading-maps.md](reading-maps.md) and [small-patches.md](small-patches.md) | known already |
| With rectangles sized by the value, readers located, compared and estimated more accurately than with a coloured map | [Jia and others 2023](https://doi.org/10.3390/ijgi12020039), English, **only the summary seen** | eye tracking. No use here: our places have to stay where they are |

**What it means here (my reading).** Fading would steer the eye, but at the price of the surroundings, and the owner wants everything shown. Large thinly populated regions do take up room when all of Europe is coloured. On our map they are mostly far away in time and so in the colours of long times; whoever looks for a short time looks elsewhere. That is an inference, not a test.

**Searched:** OpenAlex by meaning in English (large areas and coloured maps; leaving out uninhabited land; attention on fully coloured maps, 10 to 15 hits each) and by words in English, German, Chinese and French (area-size bias, Flächengrößeneffekt, 面积偏差, biais de surface: 3 hits, 2 of them Schiewe's). Web, one search each in German (dünn besiedelt, unbewohnte Gebiete ausblenden), Chinese (分级统计地图 面积 视觉偏差 眼动) and Japanese (コロプレス地図 面積 錯覚). No study on the question itself in any of them.
