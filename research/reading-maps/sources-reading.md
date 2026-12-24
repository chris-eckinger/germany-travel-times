# A. How people read such maps

Reading depth: **FULL** = full text read; **PARTS** = parts of the full text read; **ABSTRACT** = abstract only; **SNIPPET** = search-result excerpt only (weakest, verify before relying on it).
"My inference" / "my calculation" marks what no source says. Language is English unless stated. Research done December 2026.

## 0. Short answers

- **Does a scale restarting pale-to-dark in each hue hurt?** Not for reading a value or comparing two values (one direct test, favourable). It is weak near the borders between hues, was not tested for colour-blind readers, and wide hue ranges do worse when people must rank places without a legend. The present colours have two measurable problems, see B0.
- **Is a mean over 24 hours read rightly?** No study tested exactly this. Neighbouring evidence says readers take a summary as a typical single case and underestimate the spread.
- **Is there a user study of travel-time maps from several starting places at once?** None found in any of the six languages. The core of this product is untested in the literature.
- **Which aggregate when zoomed out?** No user study compares minimum, mean, median or population-weighted mean. Only indirect evidence.

## A. User studies of travel-time and accessibility maps

1. **Hong et al. 2017, distance cartograms, PacificVis.** https://faculty.washington.edu/aragon/pubs/DistCart_PacificVis2017.pdf PARTS.
   Survey of 40 crowd workers: travel time was the top factor for short trips (42%; distance 32%); 46% said a precise travel time takes too many interactions, 41% that comparing several destinations is hard. Comparison with an ordinary map: lower mental demand (3.38 vs 5.19) and effort (2.88 vs 5.19), faster (stage 2: 133 s vs 161 s, p<.05), no difference in accuracy; 16% preferred the ordinary map. Interviews with 15 people: 67% found it clear from the beginning, 80% would adopt it.
   Limits: small, city trips by car, one origin. The exact number in the timed comparison was not confirmed. A cartogram has no obvious form for several origins (my inference), so this does not argue against tiles.
2. **Hong et al. 2014, Traffigram, CHI.** https://doi.org/10.1145/2556288.2557224 ABSTRACT. Says detailed user studies of isochronal maps are scarce and opinions conflict.
3. **Ullah, Mengistu, van Elzakker, Kraak 2016.** https://doi.org/10.1515/geo-2016-0035 ABSTRACT. Dutch railways, eye tracking plus online survey. Centred time cartograms beat geographic and schematic maps for time tasks. The version with emphasised railway lines was most liked, the one without least. Points to visible rail lines as anchors.
4. **Stewart & Zegras 2022, JTLU.** https://jtlu.org/index.php/jtlu/article/view/1760 PARTS. Workshops in groups of 3-6; 33 people completed both surveys (18 with the reachable-area version, 15 with the path-and-time version). The area version widened thinking to other people; the time version helped people think about their own trips (60% vs 17%). The area version was harder to use. Enthusiasm fell after both; the authors suspect this is partly because the tool assumed a perfect timetable, unlike lived experience. Travel time was split into walk, wait and ride.
   Limits: very small, engaged public-transport advocates, not a random sample.
5. **Stewart 2017, CoAXs.** https://ideas.repec.org/a/eee/transa/v104y2017icp150-166.html ABSTRACT/SNIPPET. Interactive maps supported learning; asks for unreliability to be modelled.
6. **te Broemmelstroet et al. 2016 (COST).** https://doi.org/10.1080/09654313.2015.1135231 PARTS (first half). 16 workshops, 13 complete evaluations, 80 practitioners. Plain travel time/distance measures were simple and intuitive across professions, although practitioners' own ratings differed little between measures. How the map looks and responds mattered as much as the measure, sometimes more. Fine grid detail built trust because people recognised places they know. Lack of real-time response was a key weakness.
   Limits: self-selected planners, not the public; the authors do not generalise.
7. **Rodriguez, Levine et al. 2005, MTI Report 05-03.** https://transweb.sjsu.edu/sites/default/files/MTI-05-03-TranspLandUseLink.pdf PARTS. Randomised simulated rental search, 236 graduate students. With accessibility information in the listing, chosen homes were 27-30% closer to the nearest major destination. The best evidence found that such information changes where people choose to live.
   Limits: students, hypothetical choice, a bundle of information, not a time map.
8. **Wilke 2013, "Raum ist Zeit"** (German). https://doi.org/10.14279/depositonce-3755 PARTS (survey, conclusion). 40 people, not representative, asked to imagine being strangers at a Berlin station: which of two walking-time maps do you like better? 27 chose plain circles, 13 the real shapes; 13 of the 27 said they knew the other one was more exact. 29 wanted minutes, 9 metres. Liking only: nobody had to read anything off the maps, and strangers were not compared with locals (an earlier version of this note said so wrongly). Leaves open how the design of isochrone zones affects legibility.
9. **Slomska-Przech & Golebiowska 2021.** https://doi.org/10.3390/ijgi10020069 ABSTRACT. 366 people. Filled areas beat graduated symbols and isolines in performance and felt ease. Supports filled tiles.
10. **Baltzer, Haunert, Forsch 2024.** https://link.springer.com/article/10.1007/s42489-024-00167-9 ABSTRACT. Two-variable colour maps for travel times, also several targets. No user study seen.
11. **Moser, Wenner, L'Hostis 2023** (German case). https://link.springer.com/article/10.1007/s42489-023-00150-w SNIPPET. Isochrone and filled-area maps are easier to interpret, cartograms truer but harder. Judgement of the authors.
12. **GOAT, Pajares et al. 2022.** https://doi.org/10.1016/j.urbmob.2022.100033 ABSTRACT. 5 workshops, 37 professionals; usable after half a day of introduction. A public page has no such introduction.
13. **Heinrichs 2025.** https://doi.org/10.4236/jtts.2025.151005 ABSTRACT. One cyclist (n=1): 29% area difference in the 20-minute isochrone. Very weak.
14. French: a Lecfc article on what isochrone maps hide, https://www.lecfc.fr/new/articles/235-article-4.pdf SNIPPET. Dutch: thesis on dynamic isochrone maps, https://studenttheses.uu.nl/handle/20.500.12932/26910 SNIPPET (static maps ignore variation over the day). No user test found in French, Dutch, Japanese or Chinese on isochrone maps.

### Added on 24 December 2026

- **Giske, Hruby, König and others 2026, KN Journal of Cartography.** https://link.springer.com/article/10.1007/s42489-026-00229-0 FULL (methods, results, limits). 39 students of geoinformation, 344 trials on 24-inch screens: find the one area whose colour differs between two maps. In the hard task hexagons were fastest: 20 s against 29 s for squares and 85 s for municipalities with a slider, 88, 153 and 305 s with two maps side by side. A slider on one spot beat two maps side by side in the hard tasks; in the easy ones side by side gave fewer wrong clicks.
  Limits: one changed area, no gradual colours, no phone, no lay people; the times spread widely. Supports two things the page already does (hexagons; day, evening and night change the same map in place). No new idea follows.
- **Parantean 2025, master's thesis, Osnabrück and German Aerospace Center.** https://elib.dlr.de/216006/ PARTS (results). 14 people, a hexagon map of experiences in public transport with filters against four still pictures. Correct answers 77% and 84%, no significant difference; 57% preferred the interactive map, 21% the still one. The commonest complaint: no response while it loaded.
  Limits: very small. Says again that waiting without a sign costs trust, which the page already deals with.

## B. Colour

**B0. The present scale, measured (my calculation).** Hex values from the page's settings file, read only. CIE L* and colour difference (deltaE 1976); colour-blindness simulated with the Machado 2009 full-severity matrices, entered from memory. At full opacity; the page draws tiles at 0.68, which shrinks differences further. A simulation is not a user test. A second simulator (Viénot 1999) gave the same result for the closest pair.

| Range | palest L* | strongest L* |
|---|---|---|
| green up to 30 min | 85 | 45 |
| blue 30-60 min | 80 | 21 |
| amber 1-2 h | 91 | 59 |
| red 2-6 h | 82 | 10 |
| purple 6-24 h | 83 | 12 |

- **Pale blue (30-40 min) and pale purple (6-8 h) are practically the same colour for a red-blind (protan) reader: deltaE 0.7.** For a green-blind (deutan) reader 8.2; for normal vision 23.2, already the second-closest pair.
- Pale green (up to 15 min) and pale amber (1-1.5 h): deltaE 4.2 protan, 13.1 deutan.
- Strongest blue (50-60 min) and strongest purple (18-24 h): 21.9 normal, 7.8 deutan, 11.0 protan.
- The lightest colour of the whole scale is 1-1.5 h, not the shortest time. The step 50-60 min (L* 21) is far darker than 6-8 h (L* 83). A reader who follows "darker is more" without the legend gets these wrong.

1. **Braun et al. 2022, IEEE VIS.** https://arxiv.org/abs/2207.12399 FULL. The closest direct test: colours whose hue gives the order of magnitude and whose lightness restarts within it. 53 people, 5 excluded for colour vision, 48% with a meteorology degree, computer screens only.
   Extremes read rightly: restarting scale 71%, rainbow 69%, smoothed version 60%, Viridis 10%. Smallest error range when reading values (0.36 vs 0.68-1.15). Comparing two values: 98%, as good as Viridis and rainbow. Not slower, more confidence, non-experts no different.
   Limits stated by the authors: not suitable for comparing values near the borders between magnitudes; colour blindness and overall patterns not tested. It used powers of ten, not 30/60/120/360 minutes.
2. **Chen T. et al. 2025, CaGIS** (Chinese team). https://doi.org/10.1080/15230406.2025.2474770 ABSTRACT. 414 students, 42 schemes, survey plus eye tracking. A hue range of 120-360 degrees is good for identifying values but poor for comparing and ranking, and rated low; about 60 degrees is best for comparing and ranking. **Main evidence against five hues**, since "which place is better" is a ranking task.
3. **Golebiowska & Coltekin 2020.** https://doi.org/10.1109/TVCG.2020.3035823 PARTS (first half, all results). 544 pupils aged 15-20, 534 analysed, seven classes, white background. Overall accuracy: one-hue scale 77.1%, rainbow 64.9%. Without a legend only 38% ordered the rainbow as intended (101 different orders); one-hue 82%, and 91% took dark as more. **With a legend the aggregate accuracy did not differ**, and reading specific values was faster with rainbow. After use, rainbow ordering rose to 53%. Limits: pupils, a rainbow without lightness logic.
4. **Liu & Heer 2018, CHI.** https://idl.cs.washington.edu/files/2018-QuantitativeColor-CHI.pdf PARTS. Multi-hue with steadily changing lightness did well in time and error, one-hue lacks resolution for small differences, jet worst.
5. **Reda & Szafir 2021** https://par.nsf.gov/servlets/purl/10213649 PARTS and **Reda, "Rainbow Colormaps: What are they good and bad for?"** ABSTRACT. Colourful scales help people see the overall distribution; less colourful ones help with small local variations. Contradicts a blanket ban on rainbow.
6. **Dasgupta et al. 2018.** https://par.nsf.gov/servlets/purl/10101276 ABSTRACT. 39 scientists preferred rainbow although steady lightness was more accurate for judging size of differences. Liking is not performance.
7. **Schiewe 2019** (survey of German readers). https://link.springer.com/article/10.1007/s42489-019-00026-y FULL. 260 people, 43% experts, 37% on phones. Without a legend 92.6% took the darkest as the maximum, 85.4% the lightest as the minimum. Small areas with extreme values were missed by 30-40% (15-25% with a legend), large ones by 5-10%. 93% judged an average by overall darkness; over 80% ignored class limits even with a legend. Advises few classes, above all on small screens. The page's best places are pale, the harder end to spot.
8. **Quinan et al. 2019.** https://sci.utah.edu/~vdl/papers/2019_eurovis_implicit-discretization.pdf PARTS. People see bands in continuous scales, and the bands move with the data. Explicit steps at meaningful limits avoid this (my inference).
9. **Padilla et al. 2017.** https://sci.utah.edu/~vdl/papers/2016_infovis_binning.pdf ABSTRACT. Stepped scales sometimes more accurate; continuous often faster but never more accurate. Supports the stepped fields.
10. **Number of classes.** Gilmartin & Shelton 1989, http://libres.uncg.edu/ir/uncg/f/E_Nelson_Choropleth_1990.pdf ABSTRACT: legend matching 91.9% with 4 classes, 68.2% with 8 in one hue. The page has 15 fields, but at most 4 per hue (counted from the settings).
11. **Brewer & Pickle 2002.** ABSTRACT. 56 people; the same legend across maps raised comparison accuracy by about 28%. Supports the scale that stays fixed.
12. **Olson & Brewer 1997.** ABSTRACT. With suitable colours, colour-blind readers were as accurate as others, but slower. About 4% of the population is affected.
13. **Schloss et al. 2019** https://authors.library.caltech.edu/89412 ABSTRACT. Darker reads as more on light backgrounds; when colours look transparent, more opaque reads as more, which can win on dark backgrounds. Semi-transparent tiles on a dark base map are risky. **Sibrel et al. 2020**, ABSTRACT: the dark-is-more habit persists even against strong cues. **McGranaghan 1989**, ABSTRACT, 47 people: about one in five reversed the order because of the background.
14. **Soto, Schoenlein, Schloss 2023.** https://doi.org/10.1186/s41235-023-00482-1 PARTS. Five experiments. When a larger number means "worse/slower", readers can confuse number and concept; words naming the concept at the legend ends help. Suggests "quicker" and "longer" at the ends (my wording).
15. **Two-variable colour maps.** Olson 1981, ABSTRACT: readers cannot order the colours spontaneously; notes help. Evidence against showing mean and spread together in colour.
16. **Chinese:** Fang et al. 2021, COVID-19 map eye tracking, 71 people, PMC8420161, SNIPPET. Little use here.

## C. Averages, spread and reliability

1. **Conway, Byrd, van Eggermond 2018.** https://doi.org/10.5198/jtlu.2018.1074 PARTS. There is no straightforward way to handle "no connection" in a mean, so they use the median. Also admits that infrequent transport, where people arrange life around the timetable, scores badly. r5r defaults to the median, https://cran.r-universe.dev/r5r/doc/manual.html SNIPPET. OpenTripPlanner discussion, https://github.com/opentripplanner/OpenTripPlanner/issues/2148 SNIPPET: averaging only the reachable times is biased too.
   **What the night does to a plain 24-hour mean (my calculation; an example, NOT the page's own setting, where the ten night hours count 1/6 together; measured figures for that are in `../reading-maps.md`).** Day trip 45 min for 18 hours:
   - six night hours counted as 24 h each: mean about 6 h 34 min, purple;
   - six night hours counted as an average 3 h wait plus the trip: mean 1 h 30 min, amber.
   The daytime trip is 45 min (blue) in both. In such a plain mean the colour mostly shows night service, while readers are likely to take it as the length of a trip. A median over 24 hours would show 45 min in both cases and hide the lack of a night service completely; so the median is not simply better.
2. **Tseng et al. 2009** (Netherlands). https://doi.org/10.1016/s1755-5345(13)70002-2 FULL. 30 interviews, 8 formats. A plain list of five equally likely trips (such as 30, 40, 40, 40, 45 min) was understood and liked best at all education levels. Histograms were hard for less-educated people, intervals worst. Asked what they consider, 21 of 30 named the average first. Limits: small, interviewers' network, rare events not covered.
3. **Fernandes et al. 2018, CHI.** https://idl.cs.washington.edu/files/2018-UncertaintyBus-CHI.pdf PARTS. 408 people, bus-catching game with money at stake. A 50-dot plot reached 97% of the best payoff, about 5 points above no uncertainty; text giving 85% was no better than nothing, text giving 60% or 99% nearly as good as dots. The gain needs practice, which one-time visitors do not get.
4. **Kay et al. 2016, CHI.** https://idl.cs.washington.edu/files/2016-WhenIsMyBus-CHI.pdf PARTS. Survey of 172 app users: people want one number at a glance and the risk on demand. Dots as counts helped estimates.
5. **Cook, Jones, Bates 1999.** ABSTRACT. "1 in x journeys is y minutes late" was understood very differently from what was meant. **Evidence against phrases such as "9 of 10 departures".**
6. **Joslyn & Savelli 2021** (review). https://doi.org/10.3389/fcomp.2020.590232 PARTS. 36% took an 80% interval for day high and night low despite a prominent key; blur and dashes did not help; numbers did, regardless of education. 57.8% ordered the hues of the US threat scale differently from what was intended (citing Mayhorn 2004).
7. **Zhang et al. 2023, PNAS** https://doi.org/10.1073/pnas.2302491120 ABSTRACT, and **Hofman et al. 2020**, ABSTRACT. Showing only how sure the mean is makes even experts underestimate how much single cases vary.
8. **Kerns & Wilmer 2021.** https://doi.org/10.1167/jov.21.12.17 ABSTRACT. About one in five read a bar showing a mean as a limit.
9. **Kale, Kay, Hullman 2020.** https://arxiv.org/abs/2007.14516 ABSTRACT. Adding a mean slightly pushes people to ignore the spread (small effect).
10. **Wunderlich et al. 2017.** https://doi.org/10.1111/cgf.13190 ABSTRACT. 76 people, German trains; a display of delay spread was understood and gave realistic arrival estimates.
11. **Preston & Ma 2022**, air quality maps. https://arxiv.org/abs/2012.11109 PARTS. Small multiple maps, each one possible outcome, gave the most consistent choices, more cautious than ordinary maps. Some users had low confidence with them. Main sample size not confirmed. For several people: one small map each is a possible analogue (my inference), untested.
12. **Lim, Brandt, Seipel 2024**, flood maps. https://link.springer.com/article/10.1007/s43832-024-00170-1 PARTS. Map type and colour steer which location people pick; pale areas were chosen, darker blue avoided. Small groups (13 students plus practitioners).
13. **Timetable optimism.** Javanmard et al. 2025, ABSTRACT: timetables overstate access to health care by about 11%. Bills & Carrel 2021, ABSTRACT: 5.9-37.9% fewer opportunities with a cautious percentile.
14. **Waiting.** Ingvardson et al. 2018, https://www.worldtransitresearch.info/research/6838 SNIPPET. People arrive at random only for frequent services and time their arrival from headways of roughly 5-12 min. A mean over random moments overstates waiting at the stop for rare services, though not the loss of freedom.

## D. Hexagons, zoom and aggregation

1. **Karsznia et al. 2021.** https://www.mdpi.com/2220-9964/10/9/576 PARTS. 488 pupils, hexagons from 26 to 3328 square pixels. About 52-208 did best in tasks; the smallest took longer and blurred patterns; the largest were mostly poor. That is roughly 8-15 px across (my conversion). Limits: pupils, one theme, static maps, not phones.
2. **Schiewe 2019** (B7): small areas with extremes are often missed. A lone well-connected town in a slow region is exactly that case.
3. **Beconyte et al. 2022.** https://www.mdpi.com/2220-9964/11/1/64 PARTS. Population of Lithuania: suitable at the finer district level, misleading at the coarser one. Calculated, no users.
4. **He et al. 2002.** ABSTRACT. Majority aggregation removes rare classes; sampling keeps their share. **Shurygina & Samsonov 2024** (Russian), ABSTRACT: loss of information with 7-fold hexagon grids depends on the method and does not grow evenly.
5. Not found: any reader test of minimum vs mean vs median vs population-weighted mean for time tiles. My inference: a population-weighted mean answers "how do people here fare", which is defensible, but hides one good town among slow villages; a minimum shows it but makes regions look better than they are. Test both with the "find the best place" task.

## E. Contradictions

- Restarting hues help reading values (Braun, Reda) but wide hue ranges hurt ranking (Chen, Golebiowska). Golebiowska's gap largely disappears with a legend in view.
- Counts help as dots (Fernandes, Kay), but "1 in x" sentences are misread (Cook). A list of example trips avoids both (Tseng).
- Showing uncertainty improves choices (Fernandes, Preston), yet intervals, blur and dashes are misread (Joslyn).
- People ask for the average first (Tseng), yet averages hide spread (Zhang, Kale).
- Mean overstates missing night service; median hides it.
- Simple measures are understood best (COST, Wilke), but practitioners' ratings show little difference between them.
- What people like is not what they read best (Dasgupta, Joslyn).

## F. What this suggests (my inference, for the owner's rules: coloured map, few words)

1. Change the colours so that blue/purple and green/amber stay apart for colour-blind readers, and lightness falls overall from first range to last. Keep hues, fixed limits and steps.
2. Keep the legend in view, also on phones, with a word at each end.
3. Tapping a tile: time per person or place, and a few example departures over the day, not an interval or percentage.
4. Say in the legend that the colour is an average over the day including waiting and night; show missing night service separately or allow a daytime choice.
5. Keep rail lines or stations visible through the tiles; keep the base map light.
6. Zoomed out, keep tiles about 8-15 px across and test which summary lets people find single good towns.
7. A short own test (5-10 people: find the best tile; what does this colour mean; which of two is better) would fill the gap on several places.

## G. Search log

OpenAlex, meaning-based search (about 9 searches and 3 full texts):
| Words (general terms) | Language | Useful |
|---|---|---|
| user study evaluating isochrone maps and travel time map representations for public transport | EN | partly |
| colour scheme sequential single-hue multi-hue rainbow map reading experiment | EN | yes |
| visualizing uncertainty in bus arrival or travel time reliability for lay people | EN | yes |
| usability of interactive accessibility instrument in participatory transit planning workshop | EN | yes |
| effect of zoom-level spatial aggregation hexagon grid map | EN | yes |
| accounting for uncertainty and variation of departure time in transit accessibility; median versus mean | EN | yes |
| time cartogram versus isochrone | EN | failed (rate limit), not repeated |
| everyone sees averages (mean, individual variation) | EN | yes |
| 地图色彩 眼动 读图 实验 顺序配色 分级统计地图 | ZH | yes (Chen 2025) |

Web search (some queries shortened here, marked ...):
| Words | Language | Useful |
|---|---|---|
| nested / order-of-magnitude colormap | EN | yes (Braun) |
| Schloss mapping color to meaning; Soto "more of what"; Padilla binning; Reda rainbow | EN | yes |
| Quinan implicit discretization | EN | only by direct address |
| CoAXs workshops; Stewart Zegras 2022 | EN | yes |
| travel time map housing search experiment | EN | yes (MTI) |
| waiting time random arrival headway; Conway median percentile r5 | EN | yes |
| Ullah Kraak time cartogram railway | EN | yes |
| 等时圈 可达性地图 可视化 用户实验 评价 地图认知 | ZH | no isochrone reader test |
| 地图配色 眼动实验 分级统计图 色相 明度 ... | ZH | weak |
| 不确定性可视化 用户研究 地图 决策 ... | ZH | yes (air quality, floods; sources in English) |
| Isochronenkarte Erreichbarkeitskarte Nutzerstudie ...; Wilke Zeitentfernungskarten | DE | yes |
| carte isochrone sémiologie graphique lisibilité perception utilisateurs ... | FR | no reader test |
| isochronenkaart bereikbaarheidskaart gebruikersonderzoek ...; PBL Bereikbaarheid verbeeld | NL | no reader test |
| 等時間線図 所要時間地図 利用者 評価実験 ... | JA | no reader test |

## H. Dead ends

- Publisher copies refused (Taylor & Francis, IEEE, ScienceDirect, De Gruyter, Namur, lecfc and others): not bypassed; another open copy or the abstract was used, as marked.
- Not read in full although relevant: Chen 2025 (closed), Ullah 2016 (open, download failed), Wilke 2013 (open since; survey and conclusion read, the rest not).
- No reader study with several origins, on 24-hour means, or on phones with hexagon travel-time maps.
- Searched on 24 December 2026 in OpenAlex: the 21 works on maps that cite [Plumlee and Ware 2006](https://vislab-ccom.unh.edu/pdfs/PlumleeWareZoom.pdf) (the 15 newest looked at); user studies of travel-time maps from 2025 on; comparing two spots on a phone map. Still no reader study of a travel-time map with several origins.

## Searched again, 24 December 2026: when everything is coloured

OpenAlex, by meaning, in English, the first 15 results each: (1) user studies of travel-time maps and variability, from 2025; (2) maps coloured everywhere against maps that show only the reachable area. No study compares the two kinds of travel-time map. One older find touches it, **abstract only**:

- Yeh and Wickens 2001, [Attentional filtering in the design of electronic map displays](https://doi.org/10.1518/001872001775870359). Several experiments with military maps; the abstract gives no number of people. Colour and brightness helped to tell kinds of things apart. Letting people hide things by a key press cost more time than the emptier map saved. For our page (my own judgement): it speaks for a picture that can be read without touching "Show tiles", which is so today. It is no reason to remove the slider, whose question is another one: "where within an hour?"

## Read on 24 December 2026, second round: small areas, and French and German work

**Small places with the best value are missed.** Schiewe 2023, ["Sponge Maps"](https://doi.org/10.1007/s42489-022-00127-1), open, READ (full text). 219 people online, about 80% of them Germans, 82% call themselves experts. Task: find all areas with the highest value.

| Map | Small areas found | Large areas found |
|---|---|---|
| Paraguay (unknown to most), two maps | 61% and 76% | 94% and 94% |
| Germany, Hamburg and Saarland | 79% and 78% | 86% (Bavaria) |
| Germany, Bremen | 83% | 85%, no real difference |

Areas at the top were noticed more often than those at the bottom (91% against 63%, and 84% against 59%). Limits: no legend, still pictures, administrative areas and not hexagons, mostly experts. The author's cure, a distorted map, was called "very strong" in its distortion by many; not for us.

**People judge by coloured area.** Sobczak and Gołębiowska 2025, [persuasiveness of map designs](https://doi.org/10.2478/pcr-2025-0003), open, READ except parts of the results on the election maps. 151 people, 79% of them geography students. The same census was drawn in units of three sizes, each unit in the colour of its larger group. "Which group is larger in the whole region?" was answered rightly by 11% with municipalities, 95% with counties and 99% with large districts. The districts had been drawn on purpose to favour one group. They found the map with 11% about as easy as the one with 95%. Limits: one fixed order of the maps, two groups instead of times.

What this means for our page (my own judgement):

- "How long is it to this place?" is not touched by either study. "How well connected is this region?" is: a visitor will answer by the coloured land, most of which is thinly settled, and will not notice the mistake.
- The first study is an argument for the trial "Minutes on the map: at places that stand out" (`summits`): it names the small fast places that the eye passes over. It does not show that numbers are the best way to do so; nobody has tested that.
- Nothing new to build follows from the second. A line such as "x million people within two hours" would answer a question our two main uses do not ask.

**Two works on travel-time maps, neither with a test of readers:**

- Vuillemot, Rivière, Beignon and Tabard 2021, [simplified isochrone map](https://hal.science/hal-03264814v1/document) (French), READ. Paris: a plain zone in the middle and half circles at the stations, made in workshops with paper and scissors. The authors say that few people outside the project saw it. The loss would be the times between stations, which our page is about.
- Spiekermann 1999, [Visualisierung von Eisenbahnreisezeiten](https://doi.org/10.17877/de290r-8166) (German), READ. A program for visitors of the Swiss Museum of Transport: pick a town, see train times for all of Switzerland (steps of 30 or 60 minutes) or Europe (steps of two hours). He compared mental maps, time maps and isochrone maps, and chose a map coloured **everywhere**, because then every point can be read directly, with lines the reader must guess what lies between. That is reasoning, not a test; the report says only that visitors were observed and very interested. It is an early relative of our page and chose as we did.

**Searched:** OpenAlex by words (French, German: the two works above; Chinese, Japanese: noise) and by meaning (Chinese: time-space maps and a "travel clock" for the managers of transfer stations, no reader test; Japanese: tactile maps and signs, nothing on travel times; English: area size and coloured maps). Web search in Chinese, Japanese and English. Still no reader study of travel-time maps in Chinese or Japanese. **Not opened** (login page): a 2025 paper on differences between levels of aggregation, https://link.springer.com/article/10.1007/s42489-025-00199-9 .
