# Ideas from astronomy and particle physics

Written on 23 December 2026 for the travel-time map. All trials: Germany, a weekday, average over the hours 6 to 22 unless said otherwise.

**How the numbers were made.** 1.6 million tiles, of which every 81st was compared (19,989). Places: 47 ESN places and 49 random tiles, or fewer where stated. The engine ran as a native program on a shared computer with 4 cores and an unusually large cache (504 MB), so times on a laptop or phone will differ. "Right colour" means the same colour step as the exact calculation. Nothing here is built into the page.

## The short version

| Idea | Taken from | Result |
|---|---|---|
| **1. Ready-made far maps** | Fast multipole method, adaptive optics | **Works.** 279 stored maps give 92% of the tiles the right colour before any search for city centres, 82 to 85% for random points (90 to 91% with smaller cells). With the area within 100 km exact: 98.6% and 96% |
| **2. A few hours with weights** | Numerical integration | **Works as a first picture.** 4 hours instead of 16: search 38% shorter, a third of the data, 92% right for one place, 95 to 97% for lists |
| **3. One byte per value, limits on the colour steps** | Histograms that fit the analysis | **Works.** Half the memory; no wrong colour for one place, at most 0.6% for lists |
| **4. Error budget** | Every physics measurement | **A yardstick.** Walking 10% faster or slower changes 3.4% of the colours, one minute of change time 4 to 5% |
| **5. Lists: fill in and correct** | Control variates in cosmology | **Works.** 2 of 8 places finished: 98 to 99% right for ESN places instead of 52% |
| **5b. A long list changes** | Reduced basis for gravitational waves | **Works, also with regions.** Up to 8 of 49 places changed: old sum + estimate of the change is 98 to 99.9% right after 0.03 s; exact takes 1 to 6 s |
| **5c. Which tiles of a quick picture can be trusted?** | Black hole pictures from few telescopes | **Can be told beforehand.** The wrong tiles sit at the colour borders, one step off. The most doubtful tenth holds 74 to 100% of them |
| **5d. Which 8 places stand for a long list?** | Reduced quadrature for gravitational waves, Bayesian quadrature | **Helps in wide views, no extra search.** 15 to 29% fewer wrong tiles for 14 countries and Germany; near a city or for Benelux no certain gain |
| **5e. In which order to search the rest of a long list?** | Sequential Bayesian quadrature; the principle was found before by the imaging session | **Works, costs no search.** 16 of 40 places in a good order are about as good as 24 in a random one |
| **13. Keep what a change does not touch** | Timing analysis in chip design | **Works for switching countries.** The old picture has 99.9 to 100% right colours at once for places in Germany, 97% for Antwerp without the Netherlands; the unchanged values can be proved. Near the place only for the D-Ticket, failed for a moved pin |
| **14. Another day or direction from the map that is there** | Flat field of a camera | **Works for lists.** 0.3 MB per change turn the weekday map of 8 cities into Sunday with 96% right colours instead of 85 to 89%, into the other direction with 95% instead of 88%, without a search |
| **15. The last picture stays, faded** | Reference pictures of telescopes | **Works, trial ready.** After a change of direction or day the map is no longer empty for 2 to 6 s; the finished picture is the same |
| **16. Minutes at the summits** | Basins of attraction, prominence | **Works, trial ready.** 9,099 fixed points in all countries carry the exact minutes; tested for Germany, such a list holds 95 to 99% of the places that stand out, from any starting place tried |
| **17. Press play** | Light echoes of exploding stars | **Works, trial ready.** The time filter runs by itself for six seconds: railway lines shoot ahead, the land between them follows |
| **19. Save as picture** | Finding charts for telescopes | **Works, trial ready.** One button makes a picture that says itself what it shows: from where, which day, legend, places, date, address |
| **20. Hold to see before** | The blink comparator that found Pluto | **Works, trial ready.** Hold a button in the legend and the map before the last change lies there |
| **21. Best hour to leave** | Visibility charts of observers | **Works, trial ready.** The card shows the 24 hours as bars and names the good ones: Frankfurt to Görlitz 5 to 19 o'clock, about 7 h 09, otherwise up to 10 h 24 |
| **22. See the connections** | Links between star catalogues | **Works, trial ready; the owner decides about privacy.** A link in the card opens a journey planner with everything filled in |
| **23. Quickest round trip** | Planning a telescope's night | **Works, trial ready.** With 3 to 16 places a button finds the order with the least time on the way, exactly, and draws it |
| **24. One colour alone** | Narrow filters of telescopes | **Works, trial ready.** A tap on the legend leaves only that range in colour: "not too near and not too far" |
| **25. "Surprise me"** | Tour button of telescopes | **Works, trial ready.** One tap picks a random town within the times in colour |
| **26. Which limit is in the way?** | Leaving out one cut at a time | **Works on numbers, no trial.** When nobody's limits fit together: whose half hour helps. The shortest limit is the right guess in only 55 to 64% |
| **27. The rhythm of a connection** | Folding the light of a star | **Works, trial ready.** The card says "every hour at :43" or "no fixed minutes"; idea of the music session, now built |
| **28. "Quickest place"** | Basins of galaxies: where does everything flow? | **Works, trial ready.** Third position of a switch that exists; for airports, offices, clinics |
| **29. Missing town buses** | Every survey has a map of how deep was looked | **Works, trial ready.** The warning only in the towns concerned; shorter card everywhere else |
| **30. Quicker for everybody?** | A twin of the Sun is like it in every value, not on average | **Works, trial ready.** Comparing with "here" for several places: grey where the average hides that somebody loses over 10 minutes |
| **31. As many back as there** | Missing energy: what flies off to one side must be balanced on the other | **Works as a check** of a new timetable, 20 seconds for Germany. 17 countries are nearly clean; one known fault found again, two new questions (Zarrentin on Sundays, Lithuania) |
| **32. Where is "London End"?** | Finding a faint star from a bright one | **Works, trial ready.** The card names a known town: "27 km south-east of Coventry". In Great Britain 39% of the stops share their name with a stop far away |
| **33. Lights down** | The dark observatory, screens that spare the night vision | **Works, trial ready.** A dark version of the page for the evening; map and legend are dimmed alike, the colours of the time ranges stay |
| **34. Now** | The planisphere, turned to date and hour | **Works, trial ready.** One press shows the trips that set out in this hour. By day it changes little; at 22:00 it changes the colour range of 43% of the tiles that are within 3 h by day |
| **35. Names on their way** | Fine detail only where the coarse picture has seen something | **Small, trial ready.** With a long list the card names the nearest and farthest places 3 to 6 seconds after the average; now it says that they are coming |
| **36. How far to the Milky Way?** | City light can be estimated from residents and distance alone | **Works, trial ready, a question for the owner.** Two fitted numbers reproduce the light atlas for Germany closely. From 47 German places: typically 2 h 24 to a dark sky in the evening, but 7 h home at 23:00 |
| **37. From your front door** | A map of the universe shows the Moon and the farthest galaxies on one sheet, because every step outwards multiplies the distance | **Works, trial ready, an extra for the owner to judge.** One picture from the doorstep to 600 km, drawn in about 13 to 20 seconds. Says little for places far apart; nobody has tried to read it yet |
| **38. Walking the map without seeing it** | Astronomers also turn measurements into sound, partly for blind colleagues | **Works, trial ready, a question for the owner.** Arrow keys walk over the map, and a line for screen readers says time and place. Today no key does that. Not tried with a real screen reader |
| **39. "Is this time wrong?"** | Volunteers of Galaxy Zoo found what no program had looked for | **Works, trial ready, a question for the owner.** The card first tells the quickest and slowest hour, then helps to write a report that can be checked. Nothing is sent; where reports should go is open |
| **40. Towns between two places** | The diagram in which every star is a dot | **Works, trial ready, a suggestion for the owner.** Every town by its time from both places: one sees what each of the two gives up, which the average hides |
| **41. Worth seeing** | Messier's list of objects worth a look | **Works, trial ready, a question for the owner.** World Heritage sites carry a star and their time; with the slider at 2 h 50 the day trips remain |
| **42. Your places at the same scale** | The planets side by side | **Works, trial ready, a suggestion for the owner.** One picture per place, all at one scale: within one hour Berlin reaches the most of three cities, within two the least |
| **43. The area around a spot** | Aperture photometry: a star is measured by all the light in a circle | **Works, trial ready, a suggestion for the owner.** The time of the typical home within 500 m to 5 km: the centre of Bad Homburg has 50 min, its homes within 2 km typically 57 |
| **44. First colours from what is there anyway** | The first level of a particle trigger | **Promising, tested by calculation, not built.** After the shared table (0.06 s) 92 to 99% of the stops could have the right colour, without a new timetable file. In Germany 7 of 10 far stops are safe to show at once (99.3% right); in other countries fewer, and single places fail where trips take nearly a day |
| **45. The same for long lists** | Many rough measurements make a good one | **Promising, tested by calculation, not built.** After about a third of the searching 98 to 99% of the stops are right for 47 random places, but only 95 to 97% for 47 real cities |
| **46. The most doubtful region first** | How a telescope chooses its next field | **Works, too small to notice.** 98% right after about half of the work instead of 55 to 60%; the present order is already good |
| **47. Correct instead of searching again** | Kalman filter in track fitting | **Promising part of 44 and 45, tested by calculation.** Own region 96% right instead of 94% (Germany) and 96 to 97% instead of 92% (France) without a second search; long lists save about a third of the quick calculation |
| **48. Packing for a thin line** | How radio telescopes pack their data | **Worth doing, tested in the page.** Region files 9%, tile files 6% smaller in the same format, page unchanged; about 2 of 19.5 s less at 8 Mbit/s |
| **49. Another arrangement before packing** | Column formats of detectors | **No gain for tiles and timetables**, they are arranged well already. Station files 22% smaller: found earlier by the session on walks and tiles, confirmed |
| **50. The map must not wait for the names** | Trigger with a fixed time | **On a slow line: search results after 3 instead of 6 s, view complete after 15 instead of 20 s.** Tried in a copy of an older state; the names had been solved meanwhile, the shorter wait is taken over |
| **51. There before dark** | Almanacs: sunset for every place | **Works on numbers, not in the page; a suggestion for the owner.** Leaving Frankfurt at 8, 31% of the tiles still have 4 hours of daylight on 21 December, 99% in June; one line in the card would do |
| **52. A small record of everything** | Data scouting at CMS | **Lossless, calculated, not built.** What the page keeps for a list of 49 places shrinks from 89 to 26 MB of memory, packed to 7; keeping it between visits is hardly worth it |
| **53. Faults planted on purpose** | Fake signals in gravitational-wave detectors | **Works, a gap found.** The check before publishing sees missing buses and trains, but not doubled buses or rides that are all too quick; two small rules would |
| **54. Leave out what cannot matter** | Needless hits thrown away before the search for tracks | **Not worth it.** For one place 4 of 10 rides change nothing, and the neighbours' search tells which. Leaving them out saves only 14 to 21% of the search: those rides cost hardly anything already. |
| **55. How many cities in one day?** | The Messier marathon: a hundred sky objects in one night | **Works, a story to share.** 7 state capitals between 6 and 22 o'clock with an hour in each, 6 with the D-Ticket; all 16 in 46 h 29 |
| **56. Lines that drive too fast** | Removing the stripes from a telescope's scans | **Works, a real fault found.** 47 bus lines in Germany do 60 km/h or more in a straight line, 25 of them around Parchim, Ludwigslust and Hagenow; there 12 to 26% of the residents are shown 10 minutes or more too quick, all such lines together. A list for a repair in all live countries |
| **57. Under the shadow by train** | total eclipse of 2 August 2027 | **Works as a story, not as a switch on the page.** From Madrid the last Renfe train of the morning leaves at 7:20 and gives 1:53 minutes of darkness in Málaga; from Seville 8:27 for 2:56 in Cádiz; where it stays dark for over 4 minutes, no train in our data arrives in time. January timetable as a stand-in, other operators missing |
| **58. Europe's trains keep the same beat** | folding: laying all rounds of a pulsar over each other | **Works as a story, nothing for the page.** In 13 of 16 countries the trains of both directions mirror each other just before the full and the half hour, from France to Finland; in Great Britain, Spain and Ireland there is no clear common minute. Values known from the literature come out right |
| **59. Where the trains wait for each other** | conjunction: several planets close together at one time | **Works as a picture and a story; a suggestion for a post.** In Husum a change takes 9 minutes on average, in any direction, where chance would give 34; in Herzberg am Harz 8. At the typical German station changing is only 7% better than chance |
| **60. Fine colours for a far city** | stretching the brightness of a picture until faint things show | **A real gap, shown as a picture; not built, because the colour scale stays.** From Berlin, Cologne is one single colour today (98% of its tiles). With steps fitted to the view one sees which parts are quicker. No gain in one's own city. Idea 16 (minutes at the quickest spots) answers part of it without new colours |
| **61. How the towns hang together** | the web of galaxies, drawn as the shortest tree through all of them | **Works as a picture for a post, and found a gap.** 1,385 towns, each tied on by its quickest link. Most of the country hangs together with links of up to an hour; the area from Berlin to Erfurt and the Harz joins last. Bad Marienberg, with at least four bus lines in the 2026 timetable book, has one bus call a day in our data |
| **62. Is every timetable on the right clock?** | two radio telescopes find their clock error by sliding one recording along the other | **Works, found an error.** The same trips in two countries' files must lie on top of each other. All trains tested agree. Britain's coaches from the Continent to London run one hour late in our data, 17 a day; those from London are right. Reported |
| **63. The map on paper** | printed finding charts, which must carry scale and marks to be of use at the telescope | **A fault of today's page, repair ready.** Whoever prints the page gets the menu, a legend without colours and a white hole for the map. With one small file the sheet shows map, place, scale, legend and date; nothing changes on the screen |
| **64. First light** | a new telescope is tried out in a fixed order before anybody observes with it | **Three faults found, repair ready.** An iPhone opened sideways gets a laptop's limits (200 instead of 8 MB kept, three helpers instead of two); its menu has 22 pixels left; with Windows' high contrast the legend has no colours. Translation and the back button are fine |
| **65. The epoch** | every star catalogue says for which date its positions hold | **A pattern found, one line suggested.** In Germany 25 and 26 December and 1 January run like a Sunday; 24 and 31 December like a Saturday until about 15:00, then the buses thin out. The page does not say this near the map |
| **66. The mirror test** | null tests: a comparison whose result must be zero; turned round, the motions of the stars should look the same | **Passed: the timetables are sound.** Trains need the same time there and back, apart from reasons one can name. A bus that crawls one way only: about 0.1% of the trips in Germany, few in most countries. Four stops are worth a look |
| **67. Farther, but sooner** | unknown distances are explained with known ones | **Promising; picture, not built.** The core is from the session on games and film (its section 14). One line on the card: "Mannheim, 3 times as far away, is quicker to reach: 2 h 11". Silent under an hour, true for about half of the homes at 1½ to 2 hours from Frankfurt or Bamberg |
| **68. How deep does your home sit?** | gravity wells: leaving costs the same, wherever one goes afterwards | **Works as a picture and a rule of thumb; nothing to build.** A home adds much the same minutes to most far trips; the time to the main station tells roughly how many |
| **69. The bus that comes on Tuesdays** | the hunt for the rarest decays | **Passed, nothing to repair.** One timetable for Monday to Thursday could hide villages with a bus on single days only. In Germany there are about two dozen such spots among 180,000 |
| **70. A paper ring around you** | a paper dome of the night sky, seen from inside | **Works as a sheet to print and cut out; a suggestion for a stand, a present or a post.** Every city in its true direction, higher when the trip is longer |
| **71. A living map** | pupils walk the orbits of the planets on a floor plan | **A game sheet, not tried with people; a suggestion for a meeting.** Everybody stands where they come from, first by kilometres, then by travel time, and sees who moves |
| **72. The edge of the picture** | objects cut by the edge of an image are measured wrongly, so a strip along the edge is left out | **Passed, with a rule of thumb.** Where a neighbour's timetable is missing, times inside Germany are too long only in a strip of about 10 km; from Göttingen for 0.5% of the residents. Trips through a missing country with a change there suffer more (72b) |
| 6. How firm is the best place? | Look-elsewhere effect | Firm for 4 and more places, shaky for two |
| 7. Stop where all is settled | Particle triggers | True but no gain yet: a third of the rides can change nothing, skipping them saved no measurable time |
| 8. Tolerance that grows with distance | Tree codes (Barnes-Hut) | Failed: 7% fewer pairs, no time gained |
| 9. Noise added before rounding | Sky image compression (fpack) | Failed: no better than plain rounding |
| 10. Merging stops without a choice | Renormalisation | Failed: only 6.6% of the rides end at such stops |
| 11. Another order in memory | Peano-Hilbert curve (GADGET-2) | Failed: today's order is already as good |
| 18. Shared partial results only once | Search for radio bursts | 30% fewer steps, still exact, but far too little time to notice: dropped |
| 12. Position from the tile's name | Sky maps in hexagon-like trees | Already built on `claude/always-on-tiles` |

## 1. Ready-made far maps

**The principle.** To work out gravity in a galaxy one does not add up every star. A far group acts almost like one body, so its effect is worked out once and shared by all neighbours; only what is near is done exactly. Adaptive optics is alike: a telescope measures the blur on one guide star and uses the correction for everything close to it.

**Here.** Two neighbouring places reach far regions with almost the same trains. Their maps differ mainly by a constant: how much longer it takes to get to the main line.

**First test: neighbours.** The finished map of a neighbour, plus one constant for each of 8 directions, nearer and farther than 150 km (16 numbers). Only tiles farther than 4 times the distance between the two plus 20 km. 16 places, neighbours random:

| Distance of the neighbour | Wrong colour, 16 numbers | Worst place | One number for all |
|---|---|---|---|
| 1 km | 1.2 to 1.3% | | 1.8 to 2.0% |
| 3 km | 2.2 to 2.6% | | 3.6 to 4.0% |
| 10 km | 3.6 to 3.9% | 7 to 8% | 5.8 to 5.9% |
| 30 km | 4.1 to 4.7% | 9% | 6.1 to 7.2% |

Without any constant 12 to 43% are wrong.

The session on medical imaging found the same shift on its own (`ideas/medical-imaging.md`, "Motion correction": 98, 96 to 97 and 90 to 93% at 1, 3 and 10 km). New here are the numbers per direction and the maps made beforehand, which work without an earlier place nearby.

**Second test: as it would be used.** 279 anchor places in Germany, the best served tile of each hexagon of about 1,770 km². Their maps are made beforehand. For each of 11,452 small cells (about 36 km²) one stores which anchor fits best and the 16 numbers, worked out for the best served tile of the cell. A place then uses the numbers of its cell. Share of tiles with the right colour, all of Germany:

| | ESN places | Worst ESN place | Random tiles | Worst random tile |
|---|---|---|---|---|
| Stored maps alone, no search at all | 92 to 93% | 73% | 82 to 85% | 46% |
| Exact within 100 km, stored maps beyond | **98.6 to 98.8%** | 93% | **96.0%** | 84% |
| Exact within 60 km (only "to") | 98.0% | 84% | 94.4% | 83% |

With the second row, one more number is used: the middle difference at 64 tiles between 50 and 100 km from the place. Practically no tile is then two or more colour steps off (0.00% after rounding).

**The largest errors** ("99% of the tiles are within ..."):

| | ESN, middle place | ESN, worst place | Random, middle | Random, worst |
|---|---|---|---|---|
| Stored maps alone | 8 to 10 min | 45 min | 48 to 53 min | 122 min |
| Exact within 100 km, stored beyond | 1 to 2 min | 29 min | 24 to 27 min | 70 min |

**Near the place the stored maps are weak:** within 50 km, stored maps alone have 80 to 82% right for ESN places and 53 to 57% for random tiles. The high totals come from the many far tiles.

 Lists, exact within 100 km: 98.0% for 3 places, 98.5% for 8, 98.8 to 99.3% for 47. With stored maps alone: 92, 95 and 95%.

**The ESN places have it easy:** 32 of 47 lie less than 1 km from an anchor, because both are city centres. The random tiles (12 km away in the middle) show what a freely chosen point gets. Many of them probably lie in villages, where the walk to the stop and rare buses differ within the cell.

**Third test: smaller cells.** The same with 77,891 cells of about 5 km² instead of 11,452 of about 36 km²:

| | ESN places | Random tiles | Worst random tile | List of 47 |
|---|---|---|---|---|
| Stored maps alone, no search | 93 to 94% | **90 to 91%** | 63 to 66% | 98% |
| Exact within 100 km, stored maps beyond | 98.7 to 98.9% | 96.5 to 96.6% | 90 to 91% | 99.3 to 99.4% |

So smaller cells help most where there is no search yet. The price: about 156,000 searches to build Germany (reckoned: 11 to 19 hours on 4 cores) and about 1.3 MB of numbers before compression, which can be split by region.


**Size.** One map with one value per hexagon of about 5 km² (77,779 in Germany): 48 kB compressed with 256 levels, 27 kB with 64 (average of 4 anchors). The numbers for all cells would be roughly 200 kB before compression (reckoned, not built). For comparison, the "map in the head" of `ideas/living-navigation.md` had 78 to 80% right with 193 kB. The two cannot be compared directly: that trial used other places and weighed its cells by residents.

**Fourth test: are the values within 100 km ready early?** Yes. In the search by region (`claude/always-on-timetables`) a region is final once it is worked out, whatever is still missing elsewhere: the trips through other regions are already in the shared table. Measured in a browser with 3 helpers, 14 countries, 29 search regions, weekday, 8 ESN places and 8 random points, regions nearest first, files already loaded. Middle of the 16 places, seconds after the start of the search:

| | First region | All within 60 km | All within 100 km | All within 150 km | Everything |
|---|---|---|---|---|---|
| "From" | 0.27 | 0.37 | **0.39** | 0.44 | 0.78 |
| "To" | 0.34 | 0.44 | **0.48** | 0.56 | 0.91 |

The search is only one part of the wait: loading files and working out and drawing tiles are not in these times. The values were compared with the search over the whole timetable for 2 of the 16 places: none too fast, 83 ("to") and 44 ("from") of 79.5 million tile hours slower for one place, none for the other.

**What that means.** The method fits, but once the files are there it bridges only about 0.4 seconds per place on this computer. It would be worth more:
- on a first visit with a slow connection. The region files are 10.8 MB, the shared table 0.8 MB; the 3 to 9 regions within 100 km are a small part of that. The time saved was not measured;
- on slow phones (not measured);
- for lists with many places, where the time adds up (not measured).

**How it could be used**
- The first colours on opening the page: load one or two maps, show them at once, replace them as the search goes on.
- Additional places and lists: a rough colouring for each place at once.
- Far regions: with the timetable cut into regions, the near ones could be searched first and the far ones shown from the stored map meanwhile.

**What speaks against it**
- A stored map holds for one kind of day, one set of hours, one ticket choice and one walking speed. Each further combination needs its own maps, or the plain wait of today.
- Building: one search per small cell and direction, about 23,000 for Germany. From 1 to 1.8 seconds each with four running at once, that is roughly 2 to 3 hours. For all countries it is far more.
- Every new timetable makes all maps out of date.
- It is an approximation. SPEC.md decides whether it may stay on the screen or only bridge the wait.

## 2. A few hours with weights

**The principle.** To find the area under a curve one does not need every point. A few well chosen points with fitting weights do.

**Here.** The average over 16 hours from 2, 3 or 4 of them. Weights were fitted on random places and tested on other tiles and other places. Share of tiles with another colour:

| Hours | Weights | One place | List of 3 | List of 8 | List of 47 |
|---|---|---|---|---|---|
| "From": 7, 14, 17, 20 | .46 .21 .16 .18 | 8.1% | 4.9% | 3.3% | 2.7% |
| "To": 9, 14, 17, 20 | .44 .20 .18 .18 | 7.7% | 5.8% | 4.5% | 4.3% |
| Best 3 hours | | 11 to 12% | 7 to 8% | 6 to 7% | 5 to 7% |
| Best 2 hours | | 15% | 10 to 11% | 7 to 10% | 6 to 11% |

Equal weights are far worse (4 hours: 13.5 to 14.5%).

**Time**, "from", 6 places: search 0.68 to 0.42 seconds, tiles 0.27 to 0.22 seconds, pairs of departure and arrival 4.5 to 1.5 million. The last figure counts most: fewer pairs to hold, hand over and keep in the browser. For "to" the search itself gets no shorter this way.

**A cheap by-product.** If only hours 6 to 21 are asked for, searching only those saves 10% of the search and 20% of the pairs, and gave the same values (0 of 1.9 million differ). With 4 and 2 hours, 6 of 479,736 and 1 of 239,868 values of the chosen hours differed; the cause was not found.

**Limits.** The weights hold for the hours 6 to 22. Other hours need other weights; a table that predicts each hour from the four is untested.

## 3. One byte per value

**The principle.** When physicists sort measurements into bins, they put the bin limits where the later analysis cuts. Then the sorting costs nothing at the cuts.

**Here.** 255 levels between 0 and 1,440 minutes, finer for short times, with every colour limit also a level limit. Wrong colours:

| | One place | List of 3 | List of 8 | List of 47 |
|---|---|---|---|---|
| 1 byte (256 levels) | 0.00% | 0.6% | 0.36% | 0.15% |
| 6 bits (64 levels) | 0.00% | 2.5% | 1.6% | 0.6% |

When a list of 47 is changed (weights doubled, places removed), 1 byte gives 0.05 to 0.65% wrong. The page keeps 2 bytes per tile and place today. 4 bits failed: 7 to 16% wrong for lists, worse than plain rounding.

This holds for the finished average. The 24 hours of a place were not tested this way.

## 4. Error budget

**The principle.** A physics result carries a list of its sources of error. It is pointless to push one of them far below the largest. Dehnen's paper says this for gravity: the error of the short cut only has to be well below the error that comes from the data anyway.

**Here.** 16 places, "from", one of our own assumptions changed:

| Change | Other colour, one place | List of 16 | Middle shift |
|---|---|---|---|
| Walking 10% faster or slower | 3.5% / 3.3% | 3.0% / 2.7% | about 5 min |
| Every change 1 minute longer or shorter | 4.3% / 5.2% | 4.3% / 5.7% | 8 / 10 min |

So "95% the same colour" is about as exact as our own assumptions. One difference matters: these shifts all go in one direction, so the picture stays consistent, while a short cut can put wrong patches in single regions.

## 5. Lists: estimate the missing places, and take out the common error

**The principle.** Cosmologists run a few exact simulations and many cheap ones. The difference between the two, seen where both exist, corrects the cheap ones ("control variates").

**Here.** While a list is being worked out, the finished places are exact, and the others come from the stored maps of idea 1. The finished places show how far the stored maps are off. Right colour, all of Germany, 20 lists each; the range covers both directions:

| Finished | Places | Finished ones alone | + stored maps | + one correction from the finished | + a fixed correction known beforehand |
|---|---|---|---|---|---|
| 2 of 8 | ESN | 51 to 52% | 95 to 96% | 98.1% | **98.6 to 98.7%** |
| 4 of 8 | ESN | 70 to 71% | 96 to 97% | 98.6% | **98.9%** |
| 2 of 8 | random | 70% | 91 to 92% | 95.2 to 95.4% | **96.7 to 97.1%** |
| 4 of 8 | random | 83% | 94 to 95% | 96.6 to 97.3% | **97.5 to 97.8%** |
| 8 of 47 | ESN | 67% | 94 to 95% | 98.7 to 98.8% | not testable here |
| 8 of 47 | random | 81 to 82% | 90 to 91% | 97.2 to 97.5% | not testable here |

- One correction for the whole country is slightly better than one per tile.
- The simplest way wins for lists of 8: a fixed correction, taken from places outside the list. The reason: the stored map of a cell is made for its best served tile, so it is nearly always a little too fast. For lists of 47 too few places were left over to test that.
- It only helps an estimate that errs in one direction. The session on animals and brains checked it on its small file (`ideas/living-navigation.md`, their figures): that errs 3 minutes high at 2 to 6 hours and 10 low above 6 hours, and a correction brings only 80% instead of 78% for single places.

## 5b. A long list changes: new weights instead of new searches

**The principle.** Physicists who need millions of gravitational wave signals calculate a few well chosen ones and mix them ("reduced basis"). The choice is made once, and each new signal needs only new weights.

**Here.** The session on weather and earthquakes found that 12 to 16 weighted places stand for a list of 49 (`ideas/earth-weather.md` on `claude/ideas-earth-weather`). The weights come from a few control tiles, where the values of all places are known. New here: when the list **changes**, the same 16 places can stay, and only the weights are fitted again. That needs no search. ESN list of 47, 8 draws of 16 control tiles, right colour ("from" / "to"):

| Change | Same 16 places, new weights | 16 places chosen anew | Searches that saves |
|---|---|---|---|
| None | 96.3 / 97.2% | the same | |
| 8 places count double | 96.3 / 97.1% | 96.5 / 97.3% | 7 to 8 |
| 8 places taken out | 96.1 / 97.0% | 97.1 / 97.3% | 7 to 8 |
| 23 places taken out | 95.4 / 96.4% | 97.4 / 97.3% | 8 |
| Only 8 left | 93.8 / 94.6% | 100% | 10 to 11: choose anew |

| Added to a list that already has its 16 | Only new weights | New places searched too |
|---|---|---|
| 1 place | 96.9 / 97.1% | 97.0 / 97.1% |
| 4 places | 97.0 / 97.2% | 97.4% |
| 8 places | 96.7% | 97.7 / 97.8% |
| 16 places | 96.6 / 97.0% | 98.4 / 98.7% |

- So a long list can change its picture at once when places are switched on or off or weighted. The exact values follow as usual.
- An added place needs its values at the control tiles. They are there if the results of the control searches are kept for all stations.
- **Limits:** every 81st tile, Germany, the whole map, single draws down to 92.8% (23 taken out). The version with regions follows below. Not for short lists: the control searches cost more than the list.
- Which place first? The best order, with weights, gives 82 to 83% after 4 of 47 places instead of 60% for any order with a plain mean. The session on medical imaging had found this already ("golden order"); this confirms it on other draws.

### 5b with regions, several countries and real times: a better way found

**What an exact change costs today.** The page holds the exact *sum* of a long list, but only 3 single results (1 on phones). So a change needs a search for every changed place whose result is not kept, not for the whole list. That is what the estimate has to beat.

**The better way.** Do not estimate the whole new list. Keep the exact old sum, and estimate only what the **changed** places add or take away. Then the error shrinks with the share of the change. This joins idea 5 (exact and cheap results together) with 5b.

49 cities, 14 countries joined, weekday, 8 places standing for the list and 8 control tiles in the view (the method of `ideas/earth-weather.md`, 1c), 8 draws each, every 41st tile. Right colour, mean of the draws; the range covers "from" and "to" and the views all countries, Germany, Benelux, 100 km around Berlin:

| Change to the list of 49 | Old picture left as it is | Only new weights | **Old sum + estimate of the change** | worst draw |
|---|---|---|---|---|
| 1 place in or out | about 98% | 95 to 99% | **99.6 to 99.9%** | 99.0% |
| 4 places in or out | 96 to 97% | 95 to 99% | **99.1 to 99.8%** | 98.6% |
| 8 places in or out | 93 to 96% | 95 to 99% | **98.4 to 99.6%** | 97.0% |
| 8 places count double | 95 to 97% | 95 to 99% | **98.9 to 99.7%** | 98.5% |
| 16 places in or out | 89 to 92% | 94 to 99% | **96.5 to 99.4%** | 93.6% |

**Seconds** (blank page, files loaded, helpers warm, middle of 8 searches):

| View | Changed places | Exact search, 3 helpers | 1 helper | Estimate |
|---|---|---|---|---|
| All countries, 4.4 million tiles | 1 / 4 / 8 / 16 | 0.8 / 1.7 / 2.7 / 4.2 | 1.9 / 4.2 / 6.2 / 10.6 | **0.03** |
| Germany, 1.7 million tiles | 1 / 4 / 8 / 16 | 0.7 / 1.7 / 2.7 / 4.0 | run cut off | 0.01 |
| 100 km around Berlin | 1 / 4 / 8 / 16 | 0.3 / 0.8 / 1.3 / 1.8 | run cut off | 0.01 |

The exact times end at the stations; the step to the tiles comes on top. The estimate includes everything but drawing.

- **So:** the picture can follow at once, and the exact one replaces it 1 to 10 seconds later. For one changed place the old picture is already 98% right, so there it matters less.
- **What it needs:** the maps of the 8 places as one number per tile (70 MB for all 14 countries, about 27 MB for Germany), and the values of all places at the 8 control tiles. If the list did not come about through these 8, they must be searched first, for example while the page is idle.
- **An added place** needs its values at the control tiles too. Here they were taken as known. In the page the 8 control searches would have to be kept for the stations around that place, or be repeated for its region.
- **Limits:** only tiles that every place reaches were compared; the places are cities; the accuracy comes from the native engine and the seconds from the region search; the native engine walks straight across water. In the time test the arithmetic was real but the 8 maps were filled with made-up numbers. Not tried on the page or on a phone.

- **With the better choice of the 8 places from 5d** hardly anything is gained here: 20 fresh draws, 6 kinds of change, 8 views and directions, between 0.1 points worse and 0.5 better. The error is already small, because only the change is estimated.
- **Six searches aimed at the change** help more, if there is a second or two: with 16 of 49 changed 98.6 to 99.6% are right instead of 97.5 to 99.3%, worst draw 97.5% instead of 94.8%. With 8 changed it is 99.3 to 99.9%. So the picture can get better step by step while the changed places are searched.

**In five lines, for the comparison on the page**

1. **Needs, kept from before the change:** the exact sum of the old list per tile. The page has it already.
2. **Needs, kept as well:** the maps of 8 places as one number per tile (27 MB Germany, 70 MB all 14 countries), and the values of all places at 8 control tiles in the view. New control tiles when the view moves far.
3. **Needs for an added place:** its values at the control tiles, from 8 searches in the opposite direction, or from those kept earlier.
4. **Helps:** when several places of a long list change at once and their own maps are not kept. For 4 to 16 changed places the exact search takes 2 to 4 seconds with 3 helpers and 4 to 11 with one; the estimate takes 0.03 (plus the control values).
5. **Does not help:** with one changed place (the old picture is 98% right and exact takes 1 to 2 seconds), with short lists, for places whose map is still kept, and less the more of the list changes: with 16 of 49 the worst draw was 93.6% right. More than 16 was not tested.

## 5c. Which tiles of a quick picture can be trusted?

**The principle.** The picture of a black hole comes from a handful of telescopes, so many pictures fit the same data. The teams therefore make many of them, and trust only what stays the same in all. Newer work adds a check: the limit of doubt is set on examples with a known answer, because computed error bars alone turned out far too narrow.

**Here.** Lists of 25 of the 49 cities, estimated from 8 places and 8 control tiles, 12 draws, every 41st tile. For each tile four measures of doubt were tried: how near its value is to a colour step, that nearness divided by the value, the spread when each control tile is left out once, and the spread between the places.

| View | Wrong colour (from / to) | Share of the wrong tiles in the most doubtful tenth | Tiles that can be called sure, with 1% wrong among them on average |
|---|---|---|---|
| 14 countries | 4.0 / 4.1% | 74 to 78% | 87 to 92% |
| Germany | 3.4 / 3.9% | 78 to 84% | 87 to 92% |
| Benelux | 2.2 / 1.8% | 94 to 98% | 96 to 98% |
| Berlin, 100 km | 0.8 / 1.5% | 99 to 100% | 99 to 100% |

- **The simplest measure is as good as the others:** the distance to the nearest colour step. Repeating the estimate in several ways, the heart of the astronomers' method, adds nothing here.
- **A wrong tile is one step off, never two.** In a second set of draws no tile was off by two steps or more. So the quick picture is wrong only in where exactly a border runs.
- **Limits:** the 1% is an average. In the worst draw 2 to 5% of the tiles called sure were wrong. Cities only, one weekday.
- **A limit for single lists is safer than one for the average.** Risk-controlling sets take the limit from whole examples, not from the average tile. Set on 20 lists so that at most 1 list in 10 should have more than 1% wrong among its sure tiles, tried on 20 others in 8 views and directions: 22 of 160 lists (14%) went over, instead of 52 (32%) with the average limit. It did not hold everywhere ("to", 14 countries: 8 of 20). The price: 83 to 99% of the tiles are sure instead of 88 to 99%. The limit is a distance of 1 to 19 minutes from the colour step.
- **Use:** if only part of the exact work can be done at first, do the tiles near a colour border. As single scattered tiles share little work, this is worth something only in blocks. Not tried in the page.

## 5d. Which 8 places stand for a long list?

**The principle.** To sum up a long signal cheaply, gravitational-wave work keeps a few points of it, each with a weight. Bayesian quadrature chooses points and weights together: it says beforehand how alike two points are likely to be, and picks the set with the smallest expected error of the sum.

**Here.** The method so far starts from the middles of 8 groups, always includes the two slowest places, and exchanges the rest until the 8 control tiles fit best. New: the error at the control tiles **plus** an expected error from distance alone (two places are alike by exp(-distance / 300 km), strength 60 minutes), and both are made small together. No additional search, only arithmetic on small tables. The two numbers were chosen on 16 draws; this table is from 40 fresh draws of the same 49 cities.

**The two slowest places must stay among the 8.** Without them the choice is freer and up to 35% fewer tiles are wrong, but it hides gaps: tiles that some place of the list cannot reach were coloured as reachable.

| Lists of 25, 40 draws | Gaps shown as reachable, slowest two kept | Without them |
|---|---|---|
| 14 countries, Germany | 0.04 to 0.16% of the tiles (worst draw 0.9%) | 0.3 to 0.5% (1.3%) |
| Benelux | 0.03% (0.2%) | 0.3 to 1.3% (4.1%) |
| Berlin, 100 km | no gaps there | no gaps there |

So this is the usable form, with the two kept:

| Right colour, average (worst draw) | 25 places, so far | 25, new | 40 places, so far | 40, new |
|---|---|---|---|---|
| from, 14 countries | 96.3 (93.2) | 96.9 (95.1) | 95.5 (91.9) | 96.8 (93.6) |
| from, Germany | 96.4 (92.3) | 97.1 (95.5) | 96.4 (94.4) | 97.1 (94.8) |
| from, Benelux | 97.9 (96.1) | 97.9 (96.1) | 97.8 (96.0) | 98.0 (95.2) |
| from, Berlin 100 km | 99.0 (97.8) | 98.9 (97.8) | 98.9 (97.8) | 99.0 (98.0) |
| to, 14 countries | 96.2 (93.7) | 97.2 (95.9) | 96.1 (93.5) | 96.6 (95.2) |
| to, Germany | 96.6 (94.6) | 97.2 (94.8) | 96.3 (93.4) | 97.0 (95.7) |
| to, Benelux | 98.3 (96.7) | 98.6 (97.6) | 98.4 (96.8) | 98.1 (94.6) |
| to, Berlin 100 km | 98.7 (97.0) | 98.7 (97.0) | 98.6 (97.0) | 98.7 (97.5) |

- **Use it for wide views.** For Benelux and Berlin the two methods are equal within the scatter; once the new one was slightly worse.
- **What helps is the choice of the places.** The old places with the new weights gain at most 0.2 points; the new places with the old weights gain nearly everything.
- **More places help more:** 12 instead of 8 give 98 to 99.4%, for half as much searching again. 6 are not enough (95 to 98.7%).
- **The control tiles stay necessary.** Distance alone, without them: 90 to 94% on average, worst draw 72% (lists of 25).
- **Only positive weights**, as others demand for safety, changed little: the weights are positive already in 126 of 128 cases.
- **Limits:** the same 49 cities throughout, one weekday, native engine, no page.

## 5e. In which order should the rest of a long list be searched?

**The principle.** To estimate an average, take the next measurement where it lowers the expected error most, and work out the weights of all measurements anew. A proof from December 2026 says that for smooth quantities choosing one by one like this converges as fast as any choice could.

**What it means here.** After the 8 places of 5d the page goes on until every place is exact. The order is free, and the finished places can stand for the open ones until the end. The rule needs only the control tiles and the distances, both already there.

**Not the first.** The session on medical imaging had found the principle already ("golden order", `ideas/medical-imaging.md`, 5b): next comes the place that brings the control tiles closest to the average. New here are the expected error from distance, the two remote places at the start, several countries, and the comparison of the rules.

**Test.** 40 of the 49 cities, 30 fresh draws, every 41st tile, 8 control tiles, native engine. Percent of the tiles in the right colour after so many finished places; the mean of the 30 draws, in brackets the worst.

| | Order | 8 | 12 | 16 | 24 | 32 |
|---|---|---|---|---|---|---|
| from, 14 countries | random | 97.1 (95.9) | 97.3 (95.5) | 97.7 (96.1) | 98.5 (96.9) | 99.1 (98.2) |
| | **best next** | 97.1 (95.9) | 97.8 (97.1) | 98.5 (97.4) | 99.1 (98.4) | 99.5 (99.1) |
| to, 14 countries | random | 96.6 (94.8) | 97.2 (95.5) | 97.6 (96.3) | 98.5 (96.5) | 99.1 (98.0) |
| | **best next** | 96.6 (94.8) | 97.9 (97.0) | 98.4 (97.4) | 99.1 (98.6) | 99.5 (99.2) |
| from, Benelux | random | 98.0 (95.9) | 98.3 (96.0) | 98.6 (96.1) | 99.1 (97.8) | 99.5 (99.1) |
| | **best next** | 98.0 (95.9) | 98.7 (98.1) | 99.0 (98.2) | 99.4 (99.2) | 99.7 (99.5) |

- **It helped in all 8 views and directions**, on average and in the worst draw. For 14 countries and Germany a fifth to a third fewer wrong tiles after 16 places.
- **Against the golden order,** after 16 places, 14 countries and Germany: with 8 control tiles 98.2 to 98.5% instead of 96.0 to 96.6%; with 16 control tiles, for which the golden order was made, 98.7 to 98.9% instead of 98.2 to 98.5%. So half the control searches do for the same picture. For Benelux the two are close with 16. Around Berlin the golden order is then ahead by 0.1 to 0.2 points after 8 to 16 places.
- **The golden order leaves gaps,** because it does not start with the remote places: on average up to 4.4% of the Benelux tiles were coloured though one place cannot reach them. Here it is at most 0.35%, with 16 control tiles 0.07%.
- **The simple rule is nearly as good:** always take the place furthest from all finished ones. It is 0 to 0.6 points behind and needs no weights to choose.
- **New weights are what counts.** If each open place only takes the times of its nearest finished one, the picture stays at 92 to 95% up to 16 places, whatever is finished.
- **Tiles that some place cannot reach** are wrongly coloured in at most 0.35% of a view after 8 places. After 12 and 16 the best next order is no better there than chance, in Benelux slightly worse; after 24 it is mostly better. "Furthest" is best here early on.
- **Where the comparison breaks down.** The proof needs smooth quantities. Ours jump at colour borders and missed trains, so only the test counts.
- **Limits:** one weekday, 49 cities, equal weights, no page. If the page shows no new picture between the first 8 and the end, the order brings nothing.

## 6. How firmly is the best meeting place known?

**The principle.** Whoever searches many places for the largest signal finds one by chance alone. Particle physics calls this the look-elsewhere effect and demands more proof the more places were searched. We pick the best of 1.6 million tiles.

**Here.** The fear was not confirmed. 200 random lists from 16 places, "from", best of the 19,989 sample tiles. How often the best tile stays the same when one assumption changes:

| Change | List of 2 | List of 4 | List of 8 |
|---|---|---|---|
| Walking 10% faster or slower | 95% | 97 to 98% | 98 to 100% |
| Changes 1 minute shorter | 68% | 92% | 96% |
| Changes 1 minute longer | 93% | 91% | 94% |
| 4 weighted hours instead of 16 (idea 2) | 76% | 90% | 94% |

- Where it changes for lists of 4 and 8, the new one costs at most 0.7 minutes more in 95% of the lists, and it was always among the ten best before.
- Only two places are shaky: there the new best tile can be up to 11 minutes worse (95% of the lists), and tiles within 10 minutes of the best lie up to 192 km away in the middle case. This supports the rule of `SPEC.md` that the answer is the whole map and not a single best tile.
- Limit: with every 81st tile, close neighbours of the best tile are missing. In the full map the exact tile will change more often, probably to one nearby.

## 13. From chip design: keep what a change does not touch

**The principle.** Before a chip is built, a program follows the latest arrival of every signal through millions of parts. After a small change it does not start again: it works out anew only what the change can reach.

**Here.** Every finished connection carries a small mark through the search. If a part of the timetable is then left out, all values without the mark stay exact: something was removed, so nothing can get faster, and their own way still exists. The mark fits into bits of the arrival time that are free, so it needs no memory. A second look without the marked connections takes 0.02 to 0.09 s plus the step to the tiles, instead of a new search of 1.4 to 5.9 s.

**Switching a country off: works very well.** 8 places in Germany, 14 countries on, weekday, both directions, every 81st tile outside the country switched off:

| Switched off | Proved unchanged in every hour from 6 to 22 (worst place) | Right colour if the old picture simply stays (worst place) |
|---|---|---|
| Netherlands | 99% (96%) | 100.0% (99.9%) |
| Czechia | 99.9% (99.7%) | 100.0% (99.98%) |
| Denmark | 100% | 100% |

- No value was called unchanged and was not. For the Netherlands and Czechia the proof finds practically every value that really stays.
- The page starts again after such a switch and calculates everything anew. **The old picture could stay at once**, without any mark in the engine, while the exact values follow. The same comparison holds for switching a country on: the picture of the others is already right, only the new country is empty.
- A few far tiles do change: up to 0.8% by more than 10 minutes, single ones by up to 4 hours. They lie along the Dutch border and in Belgium, mostly 5 hours or more away, where one colour covers one hour or more. So the values in the card must wait for the calculation or the proof.
- **Places outside Germany** (Brussels, Antwerp, Luxembourg, Copenhagen, Aarhus, Prague): the same, 99.8 to 100% right colours, unless the way leads through the country. Without the Netherlands, Brussels keeps 99% right colours and Antwerp 97%, and only 83% and 60 to 75% of the tiles are proved. No wrong proof here either. So the old picture is an estimate that the exact values must replace, not a finished map.
- **Limits.** "Belongs to the country" was approximated: trips that stop only there. Trips across the border stayed, which the page may handle differently. Not tested: France, which more ways lead through, Friday to Sunday, several countries at once, the page itself.

**Switching to "D-Ticket only": helps near the place only.** 16 random tiles and 16 ESN cities, Germany, weekday:

| | Random tiles (worst) | Cities (worst) |
|---|---|---|
| Proved unchanged, tiles within 3 hours by D-Ticket | 60 to 63% (22%) | 37% (13%) |
| Proved unchanged, all of Germany | 3% | 2% |
| Right colour within 3 hours, marked connections left out | 92 to 93% (67%) | 84 to 85% (53%) |

One hour value of a tile was wrong by a minute: between two equally good arrivals the mark can change which one is kept. For all of Germany the quick picture is useless (17 to 29% right). The search by region probably shows the surroundings about as soon.

**Moving the pin: failed.** Here the mark says at which group of stops near the place a connection ends (16 groups). After a move only the walk to each group is corrected. Right colours for 16 random places, "to" and "from":

| Moved by | 16 groups | One number for the whole map, read from 64 exact far tiles |
|---|---|---|
| 1 km | 95 and 96% | 98 and 98% |
| 3 km | 83 and 80% | 96 and 96% |
| 10 km | 45 and 30% | 93 and 93% |

The new place has other stops with other rides, and the marks know nothing of them. The simple shift (idea 1, and "Motion correction" of the medical imaging session) stays better.

**Known already in this field:** several conditions in one pass (our searches in bundles), and Monday to Thursday as the reference for other days (the genetics session).

## 14. Flat field: another day or direction from the map that is already there

**The principle.** Every camera has pixels that are a little too bright or too dark, always the same ones. Astronomers measure that pattern once, as the middle of many pictures, and take it out of every new one.

**Here.** A village with three buses on Sunday is later on Sunday from nearly everywhere. So each tile has its own usual difference between weekday and Sunday, or between "to" and "from". Measured once from about 40 other places (middle value per tile), it turns the finished weekday map into a Sunday map without any search.

**Right colours for a list of 8 cities**, Germany, mean of the hours 6 to 22, 30 random lists, none of them among the places the pattern was measured from (worst list):

| Change | Old map simply kept | With the stored pattern |
|---|---|---|
| "to" becomes "from" | 88% (85) | **95%** (94) |
| "from" becomes "to" | 88% (85) | **95%** (94) |
| Weekday to Friday, "to" / "from" | 96 / 92% | **97 / 97%** |
| Weekday to Sunday, "to" / "from" | 85 / 89% | **96 / 96%** |

- **Lists gain, single places less.** One city: direction 84 to 88%, Friday 91 to 93% becomes 93 to 94%, Sunday 82 to 86% becomes 92 to 93%. Single random tiles go down to 64%. In a list the special cases cancel out.
- **Size: about 0.3 MB for all of Germany and one change**, rounded to 10 minutes, which costs 0.4 to 0.8 points. In steps of 5 minutes 0.42 to 0.44 MB, 0.1 to 0.3 points. The size was measured for two changes, with a pattern from 14 places. All changes would be 7 such files, each loaded only when needed. They must be made anew with every timetable (about 40 searches per view).
- **Without a file:** the finished places of the list itself give the pattern. With 2 of 8 places finished in the new view the map is right for 93% (direction), 96% (Friday) and 95% (Sunday), with 4 of 8 for 96 to 98%. With one finished place it is hardly better than the old map for the direction, and for Friday "to" worse. Stored pattern and finished places together: 96 to 98% after 2 of 8.
- **Long lists (40 cities):** the stored pattern gives 96% (direction), 98% (Friday), 93 to 95% (Sunday) at once. After 8 finished places the list's own differences are as good (96 to 98%), about like the 8 places of idea 5d.
- **Added by the session on medical imaging** (`ideas/medical-imaging.md`, "Half a scan"; their calculation, not repeated here): one finished place does help a long list if the correction is taken only by the share k/(k+2) for k finished places. ESN list with 47 places, "from" to "to", after one: 90% (worst order 87) instead of 84 (72) with the full correction and 88 (87) with none. For lists of 5 it gains nothing. Saturday from the old map: 89% for the ESN list, 95% after 5 of 47.
- **Where it breaks down.** The usual difference is not the difference for this place: a direct train that runs on Sundays only is not in it. So it is a first picture, no minutes in the card.
- **Neighbours.** The perception session gets the other direction ready beforehand, exactly. That is better where there is time and memory. This is for what is not ready yet, above all lists and other days. The genetics session showed that Friday's few other trips change many colours; the pattern is a cheap answer to that.
- **Not tested:** other countries, Saturday here (see above), the D-Ticket, the page's own weighting of the day parts, the page itself.

**Second step, not worth it: templates for single places.** Astronomers remove a sky that changes from picture to picture with a few typical patterns, fitted to each picture. The same here, 79 single places, pattern measured without the place itself:

| Change | Old map | Pattern | Pattern and 12 templates, fitted on 256 tiles 60 to 150 min away | The same, fitted on 256 tiles anywhere |
|---|---|---|---|---|
| Direction | 85% | 88% | 90% | 93% |
| Friday, "to" / "from" | 93 / 91% | 93 / 94% | 94 / 95% | 96 / 97% |
| Sunday, "to" / "from" | 82 / 85% | 92 / 91% | 92 / 92% | 95 / 95% |

The gain needs exact tiles far away, and those come last in the page. With the near ones it is 0 to 2 points, for 12 more files per change; rounding them to make them small costs another 0.1 to 1.1 points. 3 to 5 of the 79 places had too few tiles at that distance and are left out of the near column.

### A pin moved by a few hundred metres

Old map plus one number for the whole map. 16 random tiles and 16 ESN cities, both directions, right colours (worst place):

| Moved by about | Old map unchanged | Number read from the exact tiles 60 to 150 min away | Number from 16 far tiles |
|---|---|---|---|
| 0.5 km (the next tile) | 92 to 96% (85) | **99 to 100%** (97) | 99 to 100% (97) |
| 1 km | 84 to 90% (63) | **96 to 98%** (82) | 98 to 99% (93) |
| 2 km | 74 to 84% (58) | **95 to 96%** (83) | 98% (93) |

Places here are tiles of about 500 m, so a move of 300 m within one tile was not tested. The search by region has the surroundings first, so the middle column needs no extra search; how soon they are there in the page was not measured here. Tiles under 60 minutes are too near: 85 to 98%. The marks of idea 13 add up to 3 points for "from" and nothing for "to".

### How to build it (for the tiles session)

All values are the minutes the map colours: the mean over the chosen hours, one value per tile and place.

**A. A pin was moved**

1. Keep the old values of this place until the new ones are complete.
2. Show the new exact values as they arrive, as today.
3. As soon as at least 20 exact tiles with 60 to 150 new minutes are there, take `new - old` on each of them. The **number** is the middle one (median). The **spread** is the distance between the quarter points (75% minus 25%).
4. **Show it only if the pin moved at most 3 km and the spread is under 6 minutes.** Then each tile without an exact value gets `old + number`. Otherwise do as today.
5. Every exact value replaces the estimate at once. Work the number out again when more exact tiles arrive.
6. In a list, use `old + number` for the moved place only and put it into the weighted mean as usual.

What to expect on the tiles that are not exact yet (150 minutes and more), 32 places, both directions, right colours (worst case):

| Moved by | Old map | With the number, always | With the number, spread under 6 | Share of cases with spread under 6 |
|---|---|---|---|---|
| 0.5 km | 94% | 99% (97) | 99% (97) | 60 of 62 |
| 1 km | 87% | 97% (82) | 98% (94) | 47 of 62 |
| 2 km | 80% | 96% (83) | 96% (83) | 44 of 62 |
| 3 km | 77% | 94% (69) | 96% (86) | 33 of 64 |
| 5 km | 71% | 91% (70) | 94% (90) | 10 of 64 |
| 10 km | 58% | 84% (54) | too few cases | 1 of 64 |

Why 3 km: with a spread under 6, 6% of the tiles are more than 15 minutes off there, and at 5 km only one case in six passes. The limits 20 tiles, 3 km and 6 minutes were chosen on these same 32 places, not checked on others. In the test all exact tiles between 60 and 150 minutes were there, not only the first 20.

**B. The day or the direction was changed, list of places, no file**

1. Keep the old values of every place.
2. For each tile, take the places whose new value is already exact there. The **difference** is the mean of `new - old` over these places, with their weights.
3. Show `old mean of the list + difference` on this tile once **at least 2 places** are exact there, for more than 8 places at least 4. Before that, do as today.
4. When all places are exact on a tile, the formula gives the exact mean by itself.

Expected: 93 to 96% right colours with 2 of 8 places, 96 to 98% with 4 of 8, 94 to 97% with 4 of 40. The test had equal weights and whole finished places; the formula uses only the tile itself, so finished regions should do the same. Not for a single place, and not when the list itself changes.

**For both: when it must not be shown**

- **No minutes** in the card, no ranking and no "best tile" from estimated tiles, until the exact value is there.
- Not across a tile that cannot be reached in the old or the new values: leave it as it is today.
- Not when two things change at once (for example pin and day).
- Not tested: other countries, a changed choice of hours, phones, the page itself. Whether the change from estimate to exact is visible as flicker has to be looked at in the page.

## 15. The last picture stays, faded, until the next one is there

**The principle.** A telescope keeps showing its reference picture and replaces it field by field as new exposures come in. Nobody looks at an empty sky while waiting.

**Here.** When the direction or the day changes, the new page wipes the map and stays grey: first colours after 2.1 to 2.8 s at laptop size and 3 to 6 s at phone size (state for the launch, 527a2ae; phone size with the page's own thread slowed four times, no real phone). Of all the changes looked at here this is the one a visitor sees.

**The trial.** The old colours stay, at 40% of their strength over grey, and each region changes to the new colours as soon as they are there. The wait is not shorter, but the map is never empty.

![Before the change, today while waiting, and with the trial while waiting](astro-physics/waiting_colours.jpg)

- **How right is the old picture?** 47 cities in Germany, one place or lists of three, tiles by their new time: 82 to 99% have the same colour. Only within 60 minutes after the change to Sunday it is 72%. The others are one colour step off; more than one step is 1% at most.
- **It cannot be mistaken for the result.** Every faded colour differs from every full one, except the grey beyond the filter, which is grey in both. A tapped tile still says "Calculating…", no old minutes are shown. A first version of the trial did not fade most colours; the screenshot showed it.
- **The end is the same.** 5 finished pictures each with one place at phone size and three places at laptop size, also after quick switching and moving the map: equal pixel for pixel.
- **The legend says it** while old colours are in view: "Faded: as before the change." At phone size the page hides this line of the legend; there only "Calculating 1 of 1" at the bottom tells it.
- **It goes at once** when the places or their weights change together with the view.
- **To try it:** `python3 -I waiting_colours.py <folder of the page>`, then open the page with `#trials=1&waiting=faded`. Without the address nothing changes. It fits `docs/trial` of 527a2ae and `docs/page` of 29edef6.
- **Not tested:** real phones, long lists (they go another way), the comparison with a tile, memory.

**A moved pin (idea 14) has no use at present:** the new page has no pins that can be moved.

## 16. Minutes at the summits, like heights on a hiking map

**The principle.** Astronomers divide the universe into basins: each galaxy belongs to the point its stream leads to, and a basin counts only if it returns in most of the reconstructions. The same can be done with a map of travel times: every place that is quicker to reach than all the land around it is a summit, and its *prominence* is how many minutes one loses before it gets better elsewhere.

**Source.** [Valade and others 2024](https://arxiv.org/abs/2409.17261), basins of attraction in the local universe, full text. Prominence itself is the mountaineers' measure. **Where the comparison breaks down:** there a basin follows a flow; here it is only the shape of the finished map, no route is followed.

**What a visitor gets.** The colours say "2 to 3 hours". They do not say "Erfurt 2:03", nor that Kinding, a village in the Altmühl valley with a stop on the fast line, is reached in 4:54 while the land around it takes up to two hours longer. A few numbers on the map say both, without a tap and without the legend. It stays the map of everything, no shortlist.

![The map from Berlin without and with minutes at the summits](astro-physics/summits.png)

(Drawn by a script with the page's times and colour steps, not a picture of the page. The numbers are the average of the hours 6 to 22.)

**What was found** (Germany, one place at a time):

- From Berlin there are 21,628 summits, most of them one bus stop. 1,295 stand out by 30 minutes or more and have at least 50 tiles, without islands and land cut off by water.
- **They are fixed places.** On changing the direction or to Sunday 89 to 95% are still within 1 km (by chance 3 to 4%).
- **They are the same from everywhere.** One list of 2,371 points, made from the maps of Berlin, Hamburg, Frankfurt, Munich, Cologne and Rostock, contains 95 to 97% of the summits seen from Freiburg, Regensburg, Osnabrück, Dresden and Saarbrücken (98 to 99% of the large ones; a random tile 8%). For at least 95% of those found, the listed point has the same minutes as the true summit.
- **So the page need not search.** It would load the list once (some 10 to 20 KB, estimated) and write the values it already has. The search itself would take 0.6 to 0.9 s for all of Germany (native, one core).

**On the page, as a trial** (off unless the address has `#trials=1&summits=on`):

![The trial at phone size, from Berlin, from Hamburg, Cologne and Munich together, and from Paris](astro-physics/summits_on_page.jpg)

- **All countries alike:** 9,099 points, from the page's own calculation for three cities in each of 24 views that cover all countries. A point counts when it stands out by 20 minutes or more for two of the three.
- **Few numbers far out, more on zooming in.** What comes first: minutes by which it stands out, size of its land, and people living there. Without the people Halle hid Leipzig. From zoom 6 on the points come up to 0.7 zoom steps later, because the map was too full there: 19 instead of 30 towns around Hanover on a phone at zoom 7.
- **One mark per town: a dot on the spot, the name, the minutes.** The names are those of the background map itself (fetched once, OpenStreetMap), so the spelling is the same; the background's own name of that town gives way. Names of countries stay in front. Points without a name within reach were left out, and so was the second point of the same name within 12 km.
- **The well-known town wins.** A point within 10 km of a city was moved to the middle of that city, and the time is the one for that spot: Orléans 1 h 57 from Paris instead of Fleury-les-Aubrais 1 h 39. A test reader had looked for Reims, Orléans, Tours and Clermont-Ferrand and called the small towns an odd choice.
- **The dot has the colour of the exact tile, as pale as the land** (the page's colour strength over the pale land of the background map; found by the reading session: at full strength a dot looked slower than land of the same time). Far out the land shows the colour of coarser tiles; a reader (a language model, asked by the reading session, not a person) saw 5 h 36 at Strasbourg on the colour for 6 to 8 h and wrote that it "makes me trust the map a bit less". A square before the number was tried first; the next reader took it for a checkbox at first glance and missed the exact place of the town.
- **A version without dots** is ready: `python3 -I summit_minutes.py <folder of the page> without-dots`. The page takes away the background map's own town dots, because they look like place markers. For the coloured ones the reading session asked two readers (language models, still pictures): neither mixed them up with the black dots of the visitor's places. Without dots the map is calmer, but 5 h 41 at Strasbourg stands on the colour for 6 to 8 h again.
- **What finds no room is left out.** The name stands above the dot, else below or beside it. The visitor's own places keep 24 points free.
- **The minutes are exact at every zoom.** Far out the page holds one tile of about seven or 49, so the number would have been that of a neighbour. The points therefore are a small fourth class of the region files, worked out like the others. Compared with the tiles at a zoom where all are there: 275 of 275 equal in each of five views (from, to, Sunday, longest trip, filter), Paris with its additional timetables among them.
- **The rest of the map is unchanged:** tile picture equal pixel for pixel with and without the trial, 9 views.
- **Cost:** 0.37 MB to load once, when it is on (0.26 MB and a list of 0.11 MB packed); with three places complete after 13.5 to 13.7 instead of 11.2 to 13.0 s (one run each).

To put it in: copy the three files of `astro-physics/summits/` into the folder `regions-…` of the page, then `python3 -I summit_minutes.py <folder of the page>`. Fits 527a2ae (`docs/trial`) and the live state 29edef6 (`docs/page`), also together with idea 15.

**Limits.** The number is that of one tile, usually the best one at the station, for moved points the city's middle; the rest of the town can take longer. **Long lists show no numbers yet** (seen with 30 places; they are worked out another way). New tiles need a new list, made by four programs in about ten minutes; new timetables alone only make it a little less apt, the minutes stay right. "Short and fair" is not on this page, so not tested. No real phone.

**A fault, found by the session on reading maps and mended.** The page's count of its memory did not know the new class of points. It took the memory for full at every move and threw away all fine tiles out of view. Four jumps between Leipzig and Hanover with three places: 376 pieces thrown away before, none now. The times shown were right all along. Anyone who copied `summit_minutes.py` earlier should take the new one. The dots also change colour now when only the colours change.

## 17. Press play: the map spreads from your place, like a light echo

The games and film session had the same idea a few minutes earlier ("time lapse", idea 18 in `ideas/games-film.md` on `claude/ideas-games-film`), without a button; this is the trial for both.

**In the sky.** When a star explodes, its light runs outwards and lights up dust clouds one after another. A series of pictures shows how far the light has come, and so also the shape of what lies in between.

**Here.** A small play button beside "Show tiles" lets the time filter run by itself, in six seconds from the shortest time to all. Lines of railway shoot ahead, Brussels and Lyon light up long before the villages near Paris, and only then the land in between fills.

![Paris: after 2 h 15, 4 h 45, 9 h, and all](astro-physics/spread.jpg)

As a film: [spread.gif](astro-physics/spread.gif) (put together from single pictures with the times the trial showed them).

- **Nothing new is calculated.** It is today's filter, moved by the page instead of the finger. Every picture is one that the slider can show too, and the time stands beside it.
- **The clock runs evenly in minutes.** The first version went from slider step to slider step; zoomed out, nothing seemed to happen for half of the time. Now it runs to the time that covers 95% of the regions in view, the rest comes at once.
- **It ends where it began:** pressing again, a change of direction, or the end brings back the filter as it was; dragging the slider takes over. Pictures before and after are equal pixel for pixel. The half-way state is never stored.
- **Speed:** the page needs 20 ms per picture at phone size, 88 ms with the processor slowed four times, 49 ms at laptop size. On the test machine, which draws without a graphics chip, that made only 3 to 5 pictures a second. No real phone was tried.

**Where the comparison breaks down.** Light spreads once, from one moment. The times here are means over the hours of the day, so the film is not one journey; it says "within 2 h 15 on average".

**Trial:** `#trials=1&spread=on`. To put it in: `python3 -I spread_play.py <folder of the page>` (29edef6, `docs/page`), also after ideas 15 and 16; run it last. **Inspiration**, and a suggestion for the owner: whether it helps anybody or is only nice to look at was not tested with people. In a [study of an interactive map of the past](https://minds.wisc.edu/bitstreams/ee67a01d-e16f-41e8-9365-73fc8e0f6249/download) (2020, summary only) play and pause were among the controls users found most useful; there the film ran through real time.

## 18. Work out shared partial results only once (not worth building)

**In the sky.** A radio burst arrives later at lower frequencies, by an unknown amount, so thousands of delays are tried. Neighbouring trials add up mostly the same numbers; [ESAM](https://arxiv.org/abs/2412.10678) (2024, full text) keeps every partial sum that occurs twice, for any pattern, and needs about a tenth of the additions with the same result.

**Here.** A tile takes the smallest of "time at the stop + walk" over seven stops. If two stops differ by exactly the same walk for several tiles, because all of them walk through the same junction, the smaller of the two needs to be found only once.

**Counted** (Germany, every 200th block of 128 tiles): 6.95 steps per tile one by one, 4.84 with sharing: 30% fewer, still exact to the second. Rounding the walks to a minute gives hardly more (35%). Radio trials share far more, because they are regular.

**Dropped:** the steps are only a part of the tile step, and that takes about half a second for all of Germany; each block would hold about 100 additional rows (about 70 come from the stops today). A visitor would not notice. Time was not measured, only steps. (`shared_minima.c`)

## 19. Save as picture: a map that explains itself, like a finding chart

**In the sky.** Whoever asks a large telescope for an observation sends a finding chart along. The night team was not there when it was planned, so the chart must say everything itself: whose it is, the target marked, scale, directions, which light it shows ([Vogt 2018](https://arxiv.org/abs/1807.02114), full text, with the observatory's list of rules). If a program makes it from the plan itself, mistakes in the plan show up in the chart.

**Here.** The map goes round in chat groups as a screenshot. There the legend may be cut off or hidden, and nobody can tell which day, which direction or which places are meant. The trial adds a button "Save as picture" under "Show". The picture holds the visible map and around it: from where, kind of day and hours, average or longest trip, filter, the places with number and name, the colour scale, date, address and credits.

![The picture from Berlin; from Hamburg, Cologne and Munich with the minutes of idea 16; and the button](astro-physics/picture.jpg)

- **All text comes from the page's own settings,** so heading and map cannot disagree.
- **No half-finished picture:** while the page is still calculating, the button says so and makes none.
- **Tried:** 1, 2, 3 and 14 places, phone and laptop size, longest trip, filter, different weights; with the minutes of idea 16 switched on, and with ideas 15 and 17 built in but not switched on. Made in 0.2 to 1.1 s, 1.1 to 1.8 MB. Nothing is loaded until the button is pressed (6 KB), and without the trial the page shows no button.
- **Not tried:** a real phone and its share menu, Safari and Firefox, the comparison with a tile (the button refuses there), other dayparts. Whether people use it is open: a screenshot costs them nothing.

**Where the comparison breaks down.** A chart is made for one trained reader, ours for friends who have never seen the page. So the picture must also say what the numbers mean, not only what is shown.

**Careful with addresses,** because a picture that was passed on cannot be taken back:

- House numbers and coordinates are taken out of the names ("Kaiserdamm 12a" becomes "Kaiserdamm"). A name the visitor wrote stays, apart from a number at its end.
- The traced tile of a place is left out, and the plate with the name stands in the middle of a field of about 2 km, not on the spot.
- Closer in than zoom 10.5 no picture is made while a place is in view: there the quickest tiles alone would show where it is. Further out they still show the neighbourhood, to about a kilometre.

**Credits** are in the picture: OpenStreetMap, OpenFreeMap, OpenMapTiles, the German timetable with its licence, and the address of the legal notice with the sources of all countries.

## 20. Hold to see before: the blink comparator

**In the sky.** Pluto was found in 1930 with an apparatus that shows two photographs of the same sky in turn. All that stayed the same stands still, and the one thing that moved jumps to and fro. (General knowledge, no source read.)

**Here.** After a change of day, direction, place or filter a visitor sees a new map and has to remember the old one. The trial adds a button to the legend: hold it, and the map before the change lies there; let go, and the present one is back. Photo apps use the same grip for "before and after".

![From Göttingen: Sunday, and Monday to Thursday as long as the button is held](astro-physics/blink.gif)

**What one sees.** On Sunday the hour's reach around Göttingen shrinks to the railway lines, and the villages between them drop out. Seen one after the other with a wait between, that is easily missed.

**Evidence.** The session on perception (`ideas/perception.md`) found, in excerpts: switching between two photos in the same spot found differences about 6 s faster than side by side (Josephs, Drew and Wolfe 2015); a short blank between two pictures hides changes (Rensink and others 1997). Today the page has such a gap: 15 s for a new day in this container, and 0.4 s for going back to a view that is there already.

**What it does and does not do**

- The heading says what was different: "Before: Mon–Thu", "Before: within 58 min".
- Nothing is calculated again; the page keeps a copy of the last finished picture (at phone size 8 MB of memory, two copies). No download.
- **It cannot mislead:** only finished maps are kept. The button is there only when the old picture covers the whole view; it goes away when the map is moved too far and comes back with it. While it is held, the minutes of idea 16 and the marks of the places are hidden, because they belong to the present map.
- Steps of a dragged slider do not count as a change.
- **Checked** at phone size: day, direction, filter, dragged slider, moving away and back, keyboard; the map after letting go is equal pixel for pixel. With ideas 15, 16, 17 and 19 switched on at the same time.
- Also a place added, at laptop size ("Before: 1 place").
- **Not checked:** a real phone. The swap took 0.2 to 0.4 s here without a graphics chip; it should be quicker with one.

**Where the comparison breaks down.** On the photographic plates one dot moves before a still background. Here whole areas change at once, so the eye gets "less everywhere" at a glance, but not how many minutes. That is what the comparison with a tile is for.

## 21. Best hour to leave: the observers' chart for one star

![Three cards from Frankfurt: Görlitz, Helgoland, Paris](astro-physics/hours_chart.jpg)

**In the sky.** Before a night, observers draw for each target how high it stands hour by hour. The hours in which it stands well are dark, the others pale, so one sees at a glance when to look. [Visplot](https://arxiv.org/abs/2604.14151) (read in part: model, drawing, use) has done this for ten years at the Nordic Optical Telescope, in the browser.

**Here.** The card of a tapped tile shows 24 bars: how long the trip takes when one leaves in that hour, in the colours of the map. Hours that do not count in the value are pale. One sentence names the window: "Good hours to leave Frankfurt: 5:00 to 19:00". (Until 23 December it also said how long the trip takes then and otherwise; that was cut to keep the card short, the bars show it.) The hour is always the one of leaving; "to your places" therefore says "to leave here". The sentence is left out where every hour that counts is good and no other costs an hour more, as within a city. Screen readers get all 24 times in words. It replaces the line with the parts of the day. Trial: `#trials=1&hours=on`, off by default. It needs no new calculation and no download.

**What it shows (all from Frankfurt, Mon-Thu, except where said).**

| To | Card today | Good hours | Otherwise up to |
|---|---|---|---|
| Görlitz | 7 h 25 | 5 to 19, about 7 h 09 | 10 h 24 |
| Paris, Gare de Lyon | 5 h 31 | 4 to 19, about 5 h 02 | 10 h 26 |
| Schotten-Einartshausen (village) | 2 h 43 | 7 to 21, about 2 h 40 | 8 h 30 |
| the same on a Sunday | 2 h 52 | 6 to 16, about 2 h 42 | 8 h 52 |
| Helgoland | 21 h 58 | 13 to 2, 12 h 15 to 23 h 42 | a day or more |

Helgoland is the clearest: one boat in the morning, and every hour one leaves later in the evening is an hour less of waiting.

**The rule for "good".** At most 15% or 20 minutes slower than the middle one of the hours that count; the longest run of such hours, also over midnight. A first version measured against the best hour: one lucky hour then cut the window short (Paris "5 to 11").

**Checked.** On 29edef6: from and to, Mon-Thu and Sunday, one and two places, phone and laptop, with all other trials on. In 7 of 7 spots the bars, weighted by the parts of the day, give the value of the card (within 1 minute). Nothing changes in the card without the trial.

**Where it breaks down.**
- A bar is the average over one hour. The last train may go in the middle of an hour that already counts as bad, so the window can end too early, by an hour or more. For the last way home the real departures are needed (see 13c of the notes on fair division).
- One slow hour ends the window although later hours are good again (Sunday above: 16 to 17 is slow, 17 to 18 is good). The bars show it, the sentence does not.
- On a phone the card grows from 283 to 356 of 844 points ([picture](astro-physics/hours_phone.jpg)). With two places and the line "if everyone checks the timetable" of the games and film notes it is 399. The order proposed: time, bars, places, that line, "Best stop" (not built yet), residents. If that is too much, the sentence alone would do.
- Not shown for "longest trip" and in a comparison. Not tested on a real phone, nor read by anybody.

**Neighbours.** The notes on earth and weather (6) and on fair division suggested one sentence for long trips; this is the picture to it, with the same message.

**Read without use.** [Gnuastro's colour pictures](https://arxiv.org/abs/2401.03814) (full text): bright parts in colour, faint parts in grey on white, so that both ends of a wide range stay visible. Our map has steps for the whole range already, and grey means "no connection" here.

### Second version: a row per place

![The hours of four places as rows, for Görlitz and Kassel](astro-physics/hours_rows.jpg)

**In the sky.** The Clear Sky Chart tells amateur astronomers when observing is worth it. Cloud, clarity and steadiness of the air each have their own row, the hours stand below each other, and a good hour is a column that is good in every row ([Wikipedia](https://en.wikipedia.org/wiki/Clear_Sky_Chart); only the search excerpt read, the layout is partly from memory).

**Here.** With several places, one chart of the average hides who has it bad at which hour. `&hours=on` now does the right one by itself: one chart for one place, rows for two to six (`&hours=average` always shows the one chart, for comparison). The rows put each place's hours into the line it already has, in place of its single bar. Above stands "Good hours to leave for all: 5:00 to 17:00": the longest run of hours in which every place stays within 15% or 20 minutes of its own middle hour. With one place, or more than six, the single chart appears as before.

**What it shows.** Görlitz from four cities: Hamburg would be fine until 19:00 or later, Freiburg and Kiel are not after 17:00. The average chart cannot say that.

**Tried.** One, two, four, six and seven places, from and to, Mon-Thu and Sunday, phone and laptop; no script errors. The card is 379 px high on a phone with four places, 27 px more than without any chart. Long names are cut on phones and laptops. A screen reader gets all 24 times per place, which is a lot to listen to; not tried with one.

**Where it breaks down.** Every place is judged against itself, so "good" does not mean short. All are assumed to leave at the same hour; when all should arrive together, the hours differ.

### The card with all trials for it

![The card today, and with four trials switched on](astro-physics/card_with_all.jpg)

Best hour to leave, "if you check the timetable", "Best stop" and "Show this spot to others" were switched on together (phone size, 10 taps with one and two places): all lines appear in the agreed order, no script errors. **But the card grows from 283 to 437 of 844 pixels and then hides the very tile that was tapped** when it lies in the middle of the screen. "Best stop" and the timetable line also arrive a moment later and push the buttons down.

A way back to about today's height, calculated and not built:
- with one place leave out the line "← Frankfurt: 2 h 00", which repeats the first line: about 20 px;
- fold the note on missing timetables into one line that opens: about 45 px;
- put the two small buttons side by side with shorter words: about 50 px.

That makes about 320 instead of 437 px.

## 22. See the connections: the card links on, like a star catalogue

![A card with the link, and a journey planner opened by such a link](astro-physics/journeys.jpg)

*Left the card, right the planner, for another trip: Frankfurt to Görlitz.*

**In the sky.** The star catalogue SIMBAD knows a little about every object and links from each one to the archives that know the rest. Its makers say why: a link to the full catalogue is better "rather than overloading" the own database ([Wenger and others 2000](https://arxiv.org/abs/astro-ph/0002110), section 3.4, read in part).

**Here.** The card says "7 h 25". The next question is: with which trains? The map cannot answer that and need not. A link in the card opens a journey planner with start, destination, day and hour filled in. Trial: `#trials=1&journeys=transitous` or `&journeys=google`, off by default. No new data, no calculation.

| Planner | For it | Against it |
|---|---|---|
| [Transitous](https://transitous.org/) | Free and open, no advertising, no borders; takes the day and hour | The form of the link is seen on its home page and tried out, not documented. Its rules (open licence, not commercial, few requests) are written for programs; whether a plain link falls under them is not said. Our repository has no licence file |
| [Google Maps](https://developers.google.com/maps/documentation/urls/get-started) | Documented, needs no key and no permission | A large advertising company; no way to pass the day or hour |
| bahn.de | Best known | No official description of such links found |

**Privacy: for the owner to decide.** `SPEC.md` says that a visitor's places stay on their device. Nothing is sent until somebody taps the link, and the card says beforehand who then learns both spots. The name given to a place ("Anna") is not sent, only the middle of the tile. The privacy page would need a sentence.

**Tried.** From and to, Mon-Thu, Saturday, one and two places, phone; with the other trials. Transitous opened four times with public spots: start, destination and time were filled in and connections came. Google Maps was not opened. No link for lists of more than 6 places, while comparing, or before the calculation is finished.

**Does the planner say the same as the map?** The map gives the average over an hour, with the waiting; the planner lists single trips without it.
- Frankfurt to Görlitz, leaving 9 to 10: about 6 h 47 from the planner's trips, the map says 7 h 00 (not exactly the same spot).
- Frankfurt to Schotten-Einartshausen: about 3 h 13 against 2 h 44. The independent tester found the reason: our connection exists (Frankfurt 9:49, Friedberg, Nidda 10:58, bus 362), but the bus leaves 4 minutes after the train arrives. Our rule for that change needs exactly 4 minutes, Transitous 5, so it leaves this connection out. No fault in the data; which of the two is right for Nidda is open. It shows how one minute in a rule for changes can become half an hour in the country.
- By default Transitous allows only short walks and missed the hourly connection to that village. The link asks for walks of up to 60 minutes.
- The map takes most trains from 7 January and buses from 13 January 2027. The link uses the 13th, because on the 7th fewer buses ran to the village (still school holidays in Hesse, I think).

**Draft of the question to Transitous.** Not sent. Only for the owner to send, if the link is wanted.

> Hello, I run a small free website without advertising: a map that shows how long trips by public transport take from chosen places to everywhere else. All travel times are calculated in the visitor's browser; it does not use your API.
>
> May I add a plain link to your journey search? It would open your page with start, destination, day and time filled in, and only when a visitor clicks on it, for example:
> https://api.transitous.org/?fromPlace=50.10778,8.66284&toPlace=51.15326,14.98456&time=2027-01-13T08:00:00Z&maxPreTransitTime=3600&maxPostTransitTime=3600
>
> Is that all right with you? Is this the right address and form for such links, and will it stay stable? Are walks of up to 60 minutes too heavy for your server? The source code is public but has no open licence yet: is that a problem for a plain link?
>
> Thank you for running this service.

**Risk.** Whoever sees another time there may doubt the map. A sentence "single trips, without the waiting" may be needed. The card grows by one or two lines.

## 23. Quickest round trip: visit all places in the best order

![Seven European cities in the quickest order, on a phone](astro-physics/round_trip.jpg)

**In the sky.** A telescope loses time whenever it turns from one star to the next. So the night is planned like a round trip: in the order with the least turning. For 100 stars that took a fifth of the time a random order takes ([Handley, Petigura and Misic 2023](https://arxiv.org/abs/2310.18497), most pages read).

**Here.** Whoever enters several places may want to visit them all: a tour through cities, friends in turn, an Interrail trip. With three to 16 places a button "Quickest round trip" stands under the list. It names the order, the time of every leg and the total, and draws the line on the map. "Back to Frankfurt" can be switched off, then the trip ends anywhere. "Number the places this way" puts the list into this order. Trial: `#trials=1&round=on`.

**Why it costs little.** The page already searches from every place. Only the times at the tiles of the other places are missing, also outside the view; the page can already ask for single tiles. No new data and no server.

| Tried | On the way | In the order of the list | Waiting after the press |
|---|---|---|---|
| 6 German cities, laptop | 23 h 24 | 13 h more | 8 s |
| 7 cities in 6 countries, phone size | 41 h 35 | 21 h more | 14 s |
| 14 cities in 6 countries, laptop | 53 h 07 on a Sunday | not noted | 29 s |

The orders of the lists were mine and not sensible ones, so the hours saved say little about real visitors.

**Checked.** The order is exact, not a guess: in 400 made-up cases it equalled the best of all orders (`round_trip_check.mjs`). For 16 places it takes about 20 ms. From and to, Mon-Thu and Sunday, with my other trials: no script errors. Not on a real phone.

**Where it breaks down.**
- Stars set, cities do not; opening hours, nights and the length of stays are not counted.
- Every leg is the average of the hours that count, with the waiting. Whoever picks good trains needs less. The best order for one certain day can differ.
- Fares, seat reservations and sights on the way do not enter.
- Above 16 places the button is missing. Improving a first guess step by step would go further, but found the best order in only 54 of 60 cases, and then "quickest" would be untrue.

**Is it wanted?** `SPEC.md` asks for a map of everything, not for a route. This is an addition for visitors with several places, and for the owner to decide.

## 24. One colour alone: tap the legend

![Only 1 to 2 hours, only half an hour to an hour, only 2 to 6 hours from Frankfurt](astro-physics/colour_band.jpg)

**In the sky.** A narrow filter lets through one colour of light only, for example the red of glowing hydrogen. Threads and shells of gas then stand out that otherwise drown in the light of the stars ([a survey of the whole sky, begun by amateurs, 2025](https://arxiv.org/abs/2510.22900), read in part).

**Here.** A tap on a part of the legend, say "1–2 h", leaves only those tiles in colour; the rest turns grey. A second tap, or "Show all", brings everything back. Trial: `#trials=1&band=on`.

**What for.** The slider answers "what is near enough?". It cannot answer **"not too near and not too far"**: a day trip, a weekend away, a place to meet halfway. It also shows the shape of a range: the hour around Frankfurt is a star with rays along the suburban lines, not a circle.

**Tried.** Phone and laptop size, one and two places, alone and with my other trials: no script errors, 25 to 130 ms per tap in the test browser. Nothing is calculated anew. The slider and the tap switch each other off, so they can never leave an empty map together. With "Minutes at the summits" the numbers on grey tiles go as well; a saved picture says "In colour only: 1–2 h". Not on a real phone.

**Where it breaks down.**
- Nobody sees that the legend can be tapped. The page would have to say so once.
- The parts are about 50 px wide and 45 px high on a phone; that is enough for a finger, but not generous.
- The ranges are fixed. "Between 1½ and 3 hours" is not possible; that would need a second handle on the slider.
- The legend grows by one line (31 px) while a part is chosen.

## 25. "Surprise me": the map picks a town

![Left: only 1 to 2 hours from Frankfurt, a town picked. Right: a town within 4 hours of Paris and Lyon together](astro-physics/surprise.jpg)

**In the sky.** Telescopes with a computer have a "Sky Tour" button. It turns the telescope to the best objects that can be seen here and now, so that beginners need not know any names ([maker's help page](https://www.celestron.com/blogs/knowledgebase/why-is-the-sky-tour-button-on-my-hand-control-not-working-when-i-want-to-see-best-of-tonight); known from the search result only, page not opened).

**Here.** A button "Surprise me" in the legend. It picks a town at random among those on the visible map that are in colour now. A ring shows where it is, and the usual card opens with the times. Trial: `#trials=1&surprise=on`; with `&band=on` (idea 24) it becomes "somewhere 1 to 2 hours away".

**What for.** The map shows where one *could* go, but thousands of tiles suggest nothing. One tap gives a name to look up. It is no "best" town and says so by being random; the map stays as it is.

**How it picks.** From the list of towns of the trial "Minutes at the summits": the 40 most important in view, never the visitor's own places (within about 5 km), none twice before all others were shown. If the card or the legend would hide the town, the map moves a little.

**Tried.** Phone size, Frankfurt, 1 to 2 hours: 45 taps, 45 different towns, all between 1 h 01 and 1 h 58. Laptop size, Paris and Lyon together, within 4 hours: 15 taps, 15 towns, 2 h 29 to 3 h 59. With nothing to suggest it says so. No script errors. Not on a real phone.

**Faults found on the way.** The first version also suggested Frankfurt to somebody from Frankfurt, and often hamlets such as a stop called "La Gare".

**Where it breaks down.**
- The list knows what is quick to reach, not what is worth seeing. Castles, lakes and old towns are not in our data.
- One time is the average of the day; the way back in the evening is not checked.
- It loads the list of towns (about 100 kB packed) as soon as the trial is on; a finished version should do so at the first tap.
- One more row in the legend, about 36 px.

## 26. Which limit is in the way? Leave out one at a time

An addition to "How many can manage it?" (fair-division note, section 27, branch `claude/ideas-fair-division`), where everybody names the longest trip they accept.

**In physics.** A collision counts only if it passes every one of a list of conditions, called cuts. To see what each cut does, physicists switch off one at a time and look at what the others let through; they call it an "N−1" plot. (Cuts and how they are tuned: [Hance and Robles 2025](https://arxiv.org/abs/2502.08615), read in main parts. The paper says that tuning is commonly done by hand or skipped. The one-at-a-time view is common knowledge of the field, not from this paper.)

**Here.** Loosen one person's limit at a time and leave the others alone. The answer is a sentence: **"No place keeps all three limits. It works if Munich allows 38 min more."**

**Example.** Hamburg at most 3 h, Cologne and Munich at most 4 h each: no place fits.

| Who gives way alone | How much |
|---|---|
| Munich | 38 min |
| Hamburg | 1 h 40 |
| Cologne | does not help, however much |

Hamburg has the shortest limit, so most would ask Hamburg first. Asking Munich costs less than half as much.

**Test** (`which_limit.py`: 47 German places, 1,000 random groups per row, averages from 6:00 to 22:00, every 81st tile):

| Places, limits | Nothing fits | Then one limit alone solves it | With at most 1 h more | The cheapest one is the shortest limit | If something fits: half an hour more makes the area larger, best / worst choice |
|---|---|---|---|---|---|
| 3, 3 to 6 h at random | 39% | 97% | 44% | 63% | 1.9 × / 1.0 × |
| 3, one 2 h 30, others 5 h | 49% | 98% | 49% | 59% | 2.3 × / 1.0 × |
| 4, at random | 57% | 83% | 34% | 64% | 2.3 × / 1.0 × |
| 4, one short | 63% | 93% | 45% | 57% | 2.5 × / 1.0 × |
| 6, at random | 81% | 54% | 22% | 55% | 2.5 × / 1.0 × |
| 6, one short | 80% | 69% | 27% | 56% | 2.9 × / 1.0 × |

- **Guessing goes wrong often.** The shortest limit is the one to loosen in only 55 to 64% of the cases where one alone is enough. With 3 or 4 places the second cheapest costs 42 to 72 minutes more (middle).
- **The wrong person's half hour is wasted:** in the middle case it adds nothing at all.
- **Often it is no small step.** An hour from one person is enough in only a quarter to a half of the cases. The sentence must give the minutes and not promise "nearly".

**How it differs from section 27.** There the closest place spreads the excess over several people ("Hamburg 20 min over, Cologne 5 min over"). Here one person gives way and the others keep their word. Both are one pass over times already in memory.

**Where it breaks down.**
- It needs limits per place, which the page does not have; the owner has not decided on them. So no trial, only the sentence for that case.
- It can read as pressure on one person. "It works if ..." is meant as an answer, not a demand.
- Limits and groups are made up. Every 81st tile only: with all tiles somewhat more groups fit, and the minutes come out a little smaller.

**Kind:** method, taken over literally.

## 27. The rhythm of a connection: "every hour at :43"

![Four cards: almost every hour at :43; about every 9 min; every two hours; no fixed minutes](astro-physics/rhythm.jpg)

**In the sky.** Some stars grow brighter and fainter again and again. With few and scattered observations the pattern cannot be seen. So one tries a period, lays all observations over each other round by round, and looks whether they fall into line. This is called folding; the classic way to choose the period is [Stellingwerf 1978](https://doi.org/10.1086/156444) (summary only).

**Here.** The departures of a day are laid over each other hour by hour, then two hours by two hours. If they fall into line, the card says so: "Leave Frankfurt **almost every hour at :43**". Trial: `#trials=1&rhythm=on`.

**Not my discovery.** The music session measured it first (`ideas/perception.md`, section 8, branch `claude/ideas-perception`): the share of trips that repeat is high and says something the average does not. It proposed this line and built nothing. New here: the way to find the minutes, and a trial that works.

**What for.** An average of 2 h does not tell anyone when to go. ":43" can be remembered. And "no fixed minutes" is a fair warning: look it up every time.

**How it works.** The page already holds the departures behind a tile's average. On a tap one tile's list is worked out again: every trip worth taking, door to door. No search, no download, no change to the engine. A minute counts when a trip leaves within one minute of it in at least nine of ten rounds between 6:00 and 20:00.

**Checked.** From the list of trips I worked out the page's 24 hourly averages again: 11 connections (Darmstadt, Mainz, Kassel, Fulda, Stockheim, Görlitz; to and from Frankfurt), all hours within 0.7 minutes; the page rounds to whole minutes. Phone and laptop size, with four other trials, no script errors. Not on a real phone.

**40 random towns, from Frankfurt:** 25 have a rhythm, 15 have none. In 23 of the 25 one sets out at :43, every hour or every second hour.

**Three sentences that were not honest at first**
- "Every hour at :30", though one trip leaves at 7:29. Now the earlier minute is named, so that nobody comes too late.
- "Every hour", though one hour is missing. Now "almost every hour".
- Other trips in between were left out. Now "and 9 other trips".

**Where it breaks down.**
- The minutes are those at the door, with the walk to the stop already taken off. Somebody who knows the train as "the :58" may be puzzled.
- They belong to the page's sample day, without delays and building works. It helps to remember, it is no timetable.
- Only for one place. With several places everybody has minutes of their own.
- One or two more lines on a card that is already long on a phone. It could stand in the place of the four times of day.
- The trial "Waiting for the departure" (games and film) changes the same line of `regionmap.js` in the same way. Whoever joins the two keeps that change once.

## 28. "Quickest place": one goal is enough

![Three airports on average; the same region with "Quickest place" and the lines between the areas; six airports in all of Germany](astro-physics/quickest_place.jpg)

**In the sky.** Where does our supercluster of galaxies end? Astronomers do not look for a gap. They follow the flow: every point belongs to the goal towards which it moves, as rain belongs to a river. So space falls into basins. The newest map ([Valade and others 2024](https://arxiv.org/abs/2409.17261), read) repeats this with 1,000 possible flows and counts how often a point ends at the same goal. For our own galaxy the answer is not firm: about 58% one basin, 39% the other.

**Here.** The switch "On average / Longest trip" gets a third position, **"Quickest place"**: each tile shows the time of the place that is quickest from there. **Dark lines part the areas of the places**, like the watersheds on a map of rivers. Trial: `#trials=1&nearest=on`, with two places or more.

**What for.** Average and longest trip both suppose that every place is needed. Often one is enough:
- Which airport? (left picture: on average no area is good; middle: each airport has its own)
- A job with several offices, a clinic with several houses, a chain of climbing halls.
- "Where can I live and have one of these three close by?"

**Is one goal per tile honest?** The 24 hours of the day take the part of the 1,000 flows (`whose.py`, 47 places, 300 draws each, tiles up to 6 h from the quickest, 6:00 to 22:00):

| | 2 goals | 3 goals | 5 goals |
|---|---|---|---|
| the same goal wins in all 16 hours | 86% | 79% | 72% |
| it wins in fewer than 12 of the 16 | 3% | 5% | 7% |
| the second is within 10 minutes | 2% | 4% | 7% |
| changing the goal by the hour would save over 10 minutes | 2% | 3% | 4% |

So yes: much firmer than in the sky. Only a narrow strip between two basins changes with the hour. The card lists all places, quickest first, so that a narrow lead can be seen there.

**Checked.** Laptop and phone size, both directions, three and six airports, alone and with eleven other trials, comparison with a spot: no script errors; at the tapped spots the value is the smallest of the times listed. No new search, no download. The lines cost 14 to 50 ms each time the map is painted (one of 18 paintings: 299 ms), on this computer, not on a phone.

**Where it breaks down.**
- The lines say where the area of a place ends, not whose area it is. One sees it by the short times in its middle, or taps. On a phone the sentence that explains the lines is not shown, as with the other explanations of the legend.
- The line looks firm where the lead is one minute. Close to a line the answer is a tie; the card shows it.
- An airport is only as good as its flights. The map knows nothing of them.
- Weights do not count, as with "Longest trip".
- A third position makes the switch fuller, for everybody with two places or more.

**From the fair-division session**, which came to the same view (`ideas/fair-division.md`, section 38, branch `claude/ideas-fair-division`; its numbers, not repeated here):
- **A map with pins often misleads.** With 47 cities as places, the nearest one by air is not the quickest for 15% of the residents and costs over 10 minutes for 11%; with 10 random places 20% and 16%.
- **With two or three friends' homes the view could confuse:** the homes themselves are then the best places, although one is looking for a place to meet. Perhaps it should appear only from some number of places on. Not tried on readers.

**Related:** `ideas/between-cities.md` (branch `claude/ideas-genetics-search`) asks the same for fixed big cities, as a picture; here it is the visitor's own places.

## 29. Missing town buses: say it where they are missing

![Koblenz today and in the trial; Delmenhorst; Valenciennes](astro-physics/gaps_near.jpg)

**In the sky.** Every large survey comes with a second map: how deep was looked at each point ([Rykoff and others 2015](https://arxiv.org/abs/1509.00870), read in main parts). An empty spot then means either "nothing there" or "not looked closely", and the reader can tell which.

**Here.** Every card in Germany says "Town buses are missing in some towns, for example Delmenhorst", in Koblenz too, where that is of no use. Whoever reads it ten times no longer reads it in Delmenhorst. In the trial (`#trials=1&gaps=near`) the card says it only where it is true: "**The town buses of Delmenhorst are missing on this map.** Real trips can be quicker." It also says so on every tile when one of the visitor's own places lies in such a town, because then every time starts there.

**Not my discovery.** The session for medical imaging came to the same from the atlases of birds and plants (`ideas/species-counting.md`, section 2b, branch `claude/ideas-medical-imaging`): a small checked list of towns, only confirmed ones. It was not built. This is it.

**The list:** 31 towns in Germany (1), France (8), Great Britain (3), Latvia (8) and Slovenia (11), all of them named already by the page or by the notes of the country. For countries where more than towns is missing (Spain, Slovakia and others) the sentence of today stays.

**Added later: 37 towns with a hint** (Germany 12, France 24, Finland 1). The session for genetics and web search compared the bus lines drawn on the open map with our trips (`trials/lines-on-the-open-map/`, branch `claude/ideas-genetics-search`; map data © OpenStreetMap contributors, ODbL). None of them is confirmed at the company, and often only some lines are missing. So the card says less there: "Some bus lines around Meppen may be missing on this map. Real trips can be quicker." Eleven of the 31 towns (the eight in France and the three in Great Britain) get their buses with the next timetables; `gaps_near.py <folder> --new-timetables` leaves them out. Until then they stay, because the live page still lacks them.

**Changed on 24 December: it depends on the way to the station.** The session for genetics and web search hid the buses of 20 German towns that have them (`ideas/genetics-search.md`, "How wrong is a map with a gap?"): the map is then too long by 0 minutes below 1 km from the station, 1 to 3 at 1 to 2 km, 5 to 10 beyond. So now:

| Tile, or one of the places, from the town's station | The card says |
|---|---|
| below 1 km | nothing |
| 1 to 2 km | "**Town buses are missing here:** real trips are often a few minutes quicker." |
| over 2 km | "**Town buses are missing here:** real trips are often 5 to 10 minutes quicker." |

If the place lies in such a town and not the tile, the card names the town. The 37 towns with a hint keep "may be missing", also from 1 km on. The station is the one with the most trains in our own timetables; 57 of the 68 towns have one, in the others the sentence stands everywhere. Fits `web/` and `docs/trial` of `099ef3f8`. Tried there with 14 taps each at phone and laptop size: 27 right; one tap on the phone was not taken by the page (Helsinki, right after a place had been added), the same tap was right on the laptop. The minutes come from German towns; for the other countries they are assumed.

**Repaired at the same time.** With a place in one of these towns, tiles in Finland or Spain lost the sentence of their own country. Now both are shown. Checked at nine taps on a simulated phone. Known: in Kölleda the card names the neighbour Sömmerda, whose circle reaches that far.

**Checked.** Phone and laptop size, seven spots: Koblenz and Strasbourg silent; Delmenhorst and Valenciennes speak; Zaragoza keeps Spain's sentence; with Delmenhorst as a place, Oldenburg and Hamburg speak too. No script errors. Not on a real phone.

**Where it breaks down.**
- **Silence is not a promise.** The sentence of today says "in some towns, for example", so there are more than the list names. In a town that nobody has checked the card would now say nothing. The list "Countries" keeps the general sentence. The more towns are checked, the better the trade.
- Middle and radius (4 to 10 km) were set by hand from the middle of the town, not from the area of the bus company.
- Leeds has too many buses, not too few; that is not in the trial.
- The list has to be kept: a town goes when its timetable comes in.

## 30. Quicker for everybody? Grey where somebody loses

![Hamburg and Berlin compared with a home in Schwerin: today and in the trial](astro-physics/for_everybody.jpg)

**In the sky.** A star counts as a twin of the Sun only if temperature, gravity and metal content each lie within a limit of the Sun's ([Taniguchi and others 2026](https://arxiv.org/abs/2601.15387), read in parts). An average of the three would let a star through that is far off in one of them.

**Here.** With several places, "Where is it quicker than here?" compares averages. Example: a couple lives in Schwerin, one works in Hamburg, the other in Berlin. Today all of Hamburg is blue, "quicker". From most of Hamburg the way to Berlin is longer than from Schwerin, though. In the trial (`#trials=1&whom=on`) those tiles are **grey: "quicker on average, but over 10 min longer for one of the two"**. What stays blue is good for both. In Hamburg that is the middle of the city.

**How often it matters.** Average of 6 to 22 o'clock, places and "here" drawn by chance within Germany (`for_whom.py`), share of the quicker tiles on which somebody loses more than 10 minutes:

| Places | All within 2 h of here | Up to 10 h |
|---|---|---|
| 2 | 29% | 42% |
| 3 | 45% | 58% |
| 5 | 58% (only 77 cases) | 77% |

A tile where nobody loses at all existed in 97 to 100% of the cases. Where "here" already lies well between the places there is hardly any grey: near Hanau, for Frankfurt and Mannheim, almost nothing changes.

**Checked.** Colour of the map against the times on the card, 24 taps in three runs at phone size, both directions, two and three places, alone and with seven other trials: all right. Before that one tap was wrong: phones let go of the hours behind a value when an area is out of view, and such an area came back blue. The grey is now kept with the value. Not on a real phone; the extra time for painting was not measured.

**Where it breaks down.**
- Ten minutes is set by hand, the same step as the first blue.
- One more sentence in a legend that already has two. Fresh readers have not seen it.
- Grey is also the colour of "not calculated yet" in other places of the page; the two could be mixed up.
- It does not say who loses; the card does, after a tap.
- Only for "On average", not for "Longest trip", and not for long lists.

**Kind:** inspiration; a suggestion for the owner.

## 31. As many back as there: the missing energy of a timetable

**In particle physics.** Some particles leave a detector unseen. They are noticed because what flies off to one side must be balanced on the other; if it is not, something is missing ("missing energy", general knowledge of the field). And a dead wire is found by following a known track and asking whether the expected signal is there ([Mondal 2026](https://arxiv.org/abs/2605.17381), full text).

**Here.** Buses balance too: what runs there runs back on the same day. The genetics session looks for lines with *no* way back (`trials/one-way-lines`, branch `claude/ideas-genetics-search`) and names the gap: "A line that lost some but not all trips back is not found." This check finds those. For every connection with 8 or more trips over 5 km or more it counts all trips there and back, whatever the line. It names a connection if on one kind of day at most 60% as many run back, although another kind of day is balanced, and if on half the way or more, leg by leg, too few run back.

**The timetables balance very well.** In all 17 countries tried, 94 to 98.5% of the counts lie between 0.8 and 1.2 trips back for one there. That is why the few others stand out.

| | Connections | Named at first | Still short leg by leg |
|---|---|---|---|
| Germany | 18,057 | 75 | 11 |
| Great Britain | 8,636 | 15 | 2 |
| France | 5,301 | 16 | 4 |
| Netherlands | 2,762 | 12 | 6 |
| Belgium | 1,698 | 5 | 2 |
| Lithuania | 569 | 4 | 2 |
| Czechia, Slovenia | 3,867 | 10 | 2 |
| Sweden, Norway, Denmark, Finland, Ireland, Latvia, Estonia, Luxembourg, Slovakia | 7,807 | 13 | 0 |

**What they are.** I looked at the single trips of 13 of the 29. None was compared with the operator's own page.
- **Known fault found again (2):** X7 Market Harborough-Northampton, Monday to Thursday 17 there, 1 back. It also pulls down the count for line 17 next to it, which is itself complete.
- **New question, Zarrentin am Schaalsee (1):** on Sundays line 8859 runs six times to Boize (9:05 to 19:05, every two hours) and no trip starts there. On weekdays and Saturdays every bus to Boize comes back about 35 minutes later. Six Sunday trips back may be missing.
- **New question, Lithuania (2):** Šiauliai-Kuršėnai, Monday to Thursday 79 there, 44 back. Line 41 is listed only outbound (34 trips), beside line M2 at the same or nearly the same times, which runs both ways. It looks like a line entered twice, once without its way back.
- **Trains listed twice, Belgium (1):** Ciney-Arlon at weekends, six trains, each there two times with the same stops and minutes. A second copy changes no travel time, but anything that counts departures counts it. Exact copies over the whole weekday: 119 of 75,385 trips in Belgium (70 of them trains), 378 of 848,342 in Germany, 30 in Slovenia, 5 or fewer in each other country.
- **Harmless (5):** rings, whose way back is another street or another line (738 near Wildau, WE3 Dormagen, 8500 beside X850 in Germering, 52 beside 7291 in Dokkum), and a line that ends at another stop on the way back (443 Havířov).
- **Not cleared up (2):** W/540 Brandenburg on Saturdays, Ilirska Bistrica-Postojna. The other 16 were not looked at.

**What it is good for.** One more look at a *new* timetable before it goes live. A list of this length can be read by hand, and a list that suddenly grows says that something was lost. For today's files it is good news: few connections stand out at all.

**Where it breaks down.**
- Trips missing in both directions, or a whole line, stay unseen. For that there are the lists of towns without buses.
- A connection that is short on all four kinds of day is not named, because some lines really are one-sided.
- On-demand taxis had to be left out in Germany, by their names: their "trips" end somewhere else each time.
- Rings give false alarms: 5 of the 13 I looked at were harmless.

**Kind:** method, a check for whoever builds the timetables. Nobody visiting the page sees it.

## 32. Where is "London End"? A known town on the card

![The card of a tile near Priors Hardwick: today and in the trial](astro-physics/star_hop.jpg)

**In the sky.** Amateur astronomers find a faint object by starting at a bright star and going a known distance in a known direction ("star hopping", general knowledge of the hobby; no paper read).

**Here.** A tapped tile is called after its nearest stop. Abroad that often says nothing: the tile in the picture is "Near London End", which is not in London but 27 km from Coventry. How many stops share their name with a stop more than 10 km away (`ambiguous_names.py`, stops with rides from Monday to Thursday):

| | Ambiguous | The commonest |
|---|---|---|
| Great Britain | 39% | Post Office (814 stops), Church (489), Primary School (441) |
| Estonia | 31% | Liiva (22) |
| France | 28% | Mairie (1,017), Bourg (689), Centre (536) |
| Norway | 24% | Haugen (50) |
| Latvia 22, Lithuania 18, Sweden 15, Ireland 13, Finland 11% | | Skola, Mokykla, Fridhem, Main Street, Koivula |
| Czechia 3, Germany and Slovakia 1, Belgium, Denmark, Luxembourg, Netherlands, Slovenia under 0.5% | | |

**Trial** (`#trials=1&where=on`). A quiet line under the name: "27 km south-east of Coventry", "11 km south-west of Dijon", "in or near Berlin". A city within 40 km goes first, because more people know it; else the nearest town; beyond 100 km the line is left out. The names come from the background map (OpenStreetMap, credited on the page already). The file has 658 cities and 5,319 towns, 56 KB packed, and is loaded at the first tap only.

**Checked** on a simulated phone: 12 tiles in 5 countries, the line is there each time; I recalculated distance and direction for one of them. Also together with the other trials.

**Limits**
- The name stays "London End" when the tile becomes a place, in "quicker than London End" and in a shared link. The same line could help there; not built.
- Straight-line distance from the middle of the town, not a travel time. "8 km south" can still be a suburb.
- The towns come from the map squares fetched for idea 16, so a few remote ones may be missing.
- One more line on a card that is already long in Great Britain.

**Kind:** inspiration; a small repair for every country but a few.

## 33. Lights down: a dark version of the page

![The same view on a phone set to dark: today and in the trial](astro-physics/night.jpg)

**In the sky.** Eyes used to the dark lose that quickly when a bright light goes on, so observers keep lamps and screens low (general knowledge of the field). [Rempel, Mantiuk and Heidrich](https://web.uvic.ca/~agrempel/night_display.pdf) (read in full; their list of uses includes telescopes and phones at night) tested it in a dark room with 5 people: light text on dark was read faster, 2.71 instead of 3.08 seconds. In an earlier test they describe, people set maps brighter than text, probably because a map needs several shades told apart.

**Here.** The page is white, also on a phone that is set to dark. Many people plan a trip in the evening.

**Trial.** `#trials=1&night=auto` follows the device, `&night=on` is always dark. Text panels become dark; the map is only dimmed, to 72% of its brightness (my choice). The colour fields, the bars on the card and the slider are dimmed by the same share, so a colour on the map is still found in the legend. The colours of the time ranges are not changed in the settings.

**Checked** on a simulated phone and a simulated laptop:
- Light of the whole screen (1 = all white): map 0.63 before, 0.22 after; with an open card 0.74 and 0.14; with the panel open 0.80 and 0.09.
- Map, legend and slider are all at 72% of today's brightness. The first version forgot the slider, which then showed other colours than the map.
- A phone set to light looks as today with `night=auto`.
- Text on the panels has a contrast of at least 4.9 to 1 (4.5 is the usual minimum), calculated from the colours.
- It also runs with all my other trials switched on.

**Does it help everybody?** No. [While and Sarvghad 2024](https://arxiv.org/abs/2409.10841) (full text, 104 people counted) gave charts in light and dark: about as many did better with one as with the other, at every age, and often not with the one they preferred. They advise offering both. So it is a choice, not a new look.

**Limits**
- Not seen on a real phone or in a dark room.
- Dimming brings all colours about a fifth closer together (colour difference deltaE 1976, calculated from the colours in the settings). The closest pair I compared, the darkest blue (50 to 60 minutes) and the darkest violet (18 to 24 hours), goes from 22 to 18.
- The background map stays the light one, dimmed. A truly dark map would need new tones for the time ranges, and those are the owner's decision.
- The pages for sources and credits, and the comparison view, were not looked at in the dark.

**Kind:** inspiration; a dark version is common on other pages, the matching legend is the part to keep in mind.

## 34. "Now": turn the chart to this hour

![Leipzig on a weekday: the average by day, "Now" at 22:10, and the button](astro-physics/now.jpg)

**In the sky.** A planisphere is a star map with a disc on top. Before anything else one turns it to today's date and the hour, and it shows what is up now (general knowledge of the hobby; a short search for papers found nothing usable).

**Here.** The map opens with an average over the day. Whoever wonders "how far do I still get tonight?" has to choose the kind of day, make a new part of the day, take its eight hours out and put one in.

**Trial.** `#trials=1&now=on` puts "Now" in front of "Mon–Thu". One press shows the trips that set out in the hour that runs (from a quarter to, the next one), on today's kind of day. Heading, card and a line under the button say so: "Trips that set out between 22:00 and 23:00 on an ordinary day (Mon–Thu). Delays, closures and holidays are not in it." It is not kept: another kind of day or a reload brings back what was set before. Whoever returns to the page later gets the hour that runs then.

**How much it changes** (`now_or_average.py`; 47 places, 19,989 tiles in Germany, a weekday; only tiles within 3 hours by day):

| Setting out at | Other colour range than by day | More than 6 hours | Longer by (median) |
|---|---|---|---|
| 8:00, 12:00, 17:00 | 4% | 0% | 0 to 1 min shorter |
| 20:00 | 10% | 2% | 11 min |
| 21:00 | 21% | 10% | 28 min |
| 22:00 | 43% | 29% | 1 h 30 |
| 23:00 | 63% | 44% | 3 h 21 |

So by day the button says little new; in the evening it shows what the average leaves out.

**Fast.** All 24 hours are in the results already. On the same kind of day the map only changes its colours, nothing is calculated; on another one it is calculated as after a press on "Saturday".

**Checked** on a simulated phone with the clock set to a Tuesday 22:10 and a Friday 23:50 (which gives Saturday, 0:00 to 1:00): heading, card, what is kept, the way back, the return after three hours, the reload; the five buttons fit at 390, 360 and 320 pixels (at 320 "Mon–Thu" takes two lines); also with ten of my other trials.

**Limits**
- It is a timetable for an ordinary day, not live. On 25 December it would show an ordinary Friday or Saturday. A list of holidays is not built.
- One average for the whole hour: at 22:40 it still counts trips from 22:05.
- The clock is Central European Time, as everywhere on the page, also for a visitor in London.
- Whoever presses "Morning" while "Now" is on stays on today's kind of day.
- Not on a real phone.

**Kind:** inspiration.

**Repaired beside it** in idea 27: "every two hours: 6:46, 6:59, 7:51" contradicted itself; it now says "the same minutes every two hours".

## 35. Names on their way: a card that is not finished says so

**In the detector.** [ATLAS](https://arxiv.org/abs/2603.13409) (full text) looks at everything coarsely first and works with the full detail only on what this first look has let through; one stream even keeps only a small summary (4.5 kB instead of 1.5 MB per event), so that more events fit.

**Here.** Long lists already work that way: only sums are kept, and after a tap the page works out this one tile for every place. I first thought that the names were missing and nearly built it again: the card says "weighted mean over 49 places", looks finished, and only later adds the three nearest and the three farthest places. With 49 places on a simulated phone that took 3 to 6 seconds once the average stood there, and 4 to 7 in earlier runs.

**Trial.** `#trials=1&follow=on` adds one grey line in the meantime: "Nearest and farthest places: calculating…". The names then take its place. Checked at three tiles. Nothing gets faster.

**Could it be faster?** One search in the opposite direction, from the tapped tile, should give all places at once; three other sessions have noted that (`ideas/medical-imaging.md`, `ideas/living-navigation.md`, `ideas/earth-weather.md`). Today it is one search per place, but only through the part of the timetable near the tile. Which of the two is quicker is not measured.

**Kind:** inspiration.

## 36. How far is it to the Milky Way?

**In astronomy.** The light above a town grows with its residents and falls roughly with the distance to the power of 2.5 ([Walker's law](https://www.nps.gov/subjects/nightskies/lightpollution.htm), and [his paper of 1977](https://ui.adsabs.harvard.edu/abs/1977PASP...89..405W/abstract); both known to me from a search summary only). The [light atlas of 2016](https://arxiv.org/abs/1609.01041) (full text, except some pages) says for each country how many people can no longer see the Milky Way.

**Here.** The page already knows the residents of every tile. So it can say how bright the night sky is, without a satellite picture, and then: how long does it take to get to the stars, and home again?

**Does the estimate hold?** Two numbers were fitted to two figures of the atlas, the light per person and how soft the middle of a town is. The other four are a check.

| Germany | Atlas | Estimate |
|---|---|---|
| Area over 1.5 times natural brightness | 74.2% | 74.2% (fitted) |
| People without the Milky Way | 41.6% | 43.6% (fitted, nearest whole step) |
| Area without the Milky Way | 4.8% | 4.9% |
| People over 1.5 times natural | 96.0% | 97.4% |
| People under a sky too bright for night vision | 2.7% | 6.1% |
| Area under such a sky | 0.1% | 0.2% |

The middle of large towns comes out too bright; that does not matter here. Known dark places come out dark (artificial light, natural sky = 174): Pellworm 22, Winklmoos-Alm 29, Spiekeroog 31, Westhavelland 51, Rhön 75. The Eifel national park has 151 and just misses the limit of 87, although it is a recognised dark sky park.

**What it shows** (Monday to Thursday, 47 places in Germany, every 81st tile, so the nearest dark tile can be a little nearer in reality):

- Out, leaving between 18:00 and 19:00: the quickest dark sky is typically **2 h 24** away.
- Home from there, leaving between 23:00 and 24:00: typically **7 h**. Only 13% of the places are home within 3 hours.
- Choosing the tile for both ways helps some: 30% are then home within 3 hours. Berlin: 1 h 51 out and 1 h 55 back. Munich: 2 h 13 and 2 h 09.
- Cologne needs 3 h 02, Dortmund 4 h 01.

![Dark sky around Berlin and Munich](astro-physics/dark_sky.jpg)

**Trial.** `#trials=1&stars=on`: tiles under a bright sky are grey, the others keep their colour. The small orange islands around Berlin are dark sky within two hours. With "to the places" and "Night" the same map shows the way home. The card has a line for the sky. Legend and card say "estimated from residents". Checked on a laptop and a simulated phone, and built together with all other trials. Without the trial the card has no such line. One extra file of 101 kB, loaded only with the trial.

**Where the comparison breaks down.** Moon, clouds, hills, a street lamp next to you, greenhouses and industry are not in it. Light per person is the German average. The page has no residents for Poland, Austria and Switzerland; I added 34 of their towns near the border from memory, rounded. Other countries get no statement and stay coloured. A 23:00 departure can mean waiting for the morning.

**More general.** The same step makes other maps from data that is already there: how many people live within 20 km, how quiet, how lonely.

**Kind:** method. **Question for the owner:** a nice extra, or beside the point of the map?

## 37. From your front door: near and far in one picture

**In astronomy.** The [Map of the Universe](https://arxiv.org/abs/astro-ph/0310571) (Gott and others 2003, parts of the full text) shows satellites, planets and the most distant galaxies on one sheet. Sideways is the direction, upwards the distance, and every step upwards multiplies the distance. Shapes stay right in the small. The authors want the view of someone on Earth, in which near things are large, and point to the New Yorker cover "View of the World from 9th Avenue".

**Here.** A map shows either the streets around you or the whole country. This picture shows both: 1 km gets as much room as 100 km. The colours are those of the map. One sees at a glance in which direction "near" ends early. From Frankfurt the first hour ends at 10 to 15 km in most directions, the two hours reach far along the railways, and Cologne at 150 km is as near as places at 50 km elsewhere.

![From the middle of Frankfurt to 600 km, on a laptop and on a simulated phone](astro-physics/front_door.jpg)

**The trial.** `#trials=1&front=on` puts a button "From your front door" under "Show". The picture is drawn from the bottom upwards, ring by ring, while the map behind it goes outwards. Touching it tells distance, direction and time. Closing brings the old view back.

**Checked** from Frankfurt, laptop size and simulated phone, also with eight other trials switched on: done after about 20 and 13 seconds. The time at ten towns was compared with the map close up: from 0 to 7 minutes apart (Munich 4 h 30 instead of 4 h 23), because far rings use the coarse tiles of the zoomed-out map.

**Where the comparison breaks down.** Everybody sees the same stars, but each front door has its own picture, so two of them are hard to compare. The picture also shows angles and distances, not areas: a wide patch near the bottom is a few streets, the same patch at the top is a region.

**Limits.**

- It needs a sentence of explanation, and nobody has tried to read it yet. A map is understood without one.
- With two distant places it says little: near the first one everything has the same colour. It is a picture for one place.
- There is no button to save it, on purpose: the lowest part gives away where the place is.
- It stays bright with the trial "night". The names are chosen without knowing which town is larger. Fine light cracks stay between some tiles.
- Not tried: a real phone, the direction "to", other countries, a slow connection.

**Verdict.** An extra for curious people, not a way to use the map. A suggestion for the owner.

## 38. Walking the map without seeing it

**In astronomy.** Most of what telescopes measure was never visible, so a picture is only one way to show it. Some astronomers turn data into sound, partly for blind colleagues and visitors. A test with 58 people ([Guiotto Nai Fovino and others 2024](https://arxiv.org/abs/2402.09953), full text): they could hear the dip a planet leaves in the light of a star, but saw it better. Changing pitch and length of the tones together helped no more than pitch alone.

**From the neighbouring field.** Thirteen blind and low-vision people tried charts built for screen readers ([Zong and others 2022](https://arxiv.org/abs/2205.04917), parts of the full text). Moving through the data in steps gave them a feeling for the space and control over what they hear. The order of the words matters, more words are not always better, and some warned that adding sounds can confuse.

**Here.** On the page of today the arrow keys move the map, but no key asks "how long to here?". Whoever cannot use a mouse learns only the times of places they already know by name and search for. `ideas/living-navigation.md` has a hidden text that sums up the map; this is the other half, going there oneself.

**The trial.** `#trials=1&walk=on`. Reach the map with the Tab key. A ring marks the middle. After each arrow key a line says the time first, then the place: "1 h 34, near Wölfersheim-Melbach Bahnhof". Plus and minus say how far a step now goes, H says distance and direction from the first place, Enter opens the card. The line is marked so that screen readers read it out. With `walk=tones` a short tone comes first, lower for longer trips. With mouse or finger nothing changes.

![The ring in the middle and the line under it, two steps from Giessen](astro-physics/walk_keys.jpg)

**Checked** in an automatic browser at laptop size. An answer usually comes about 0.7 to 1.2 seconds after the key. In twelve long jumps the time was that of the map each time. The card can differ by a few minutes, because it waits for finer tiles. In one of ten runs the page gave no answer for more than 12 seconds after long jumps to the Netherlands and Belgium, and Enter did nothing. That did not happen again and is not explained.

**Where the comparison breaks down.** Astronomers listen to a curve in time. A map has two directions, and a tone does not say where one is. So the words carry the message, and the tone is only an extra.

**Limits.** Not tried with a real screen reader, and by nobody who needs one; that would come before anything is built in. On phones, screen readers move by swiping, and that is not solved here. The tones were calculated and played, but not heard. Some stops abroad are written in capitals, and where no stop is near, coordinates are read out.

**Verdict.** Closes a real gap for few people, and helps everybody who works with the keyboard. A suggestion for the owner; without the tones, unless somebody asks for them.

## 39. "Is this time wrong?" Visitors as observers

**In astronomy.** Galaxy Zoo asked the public to sort a million galaxies ([twelve years of it](https://arxiv.org/abs/1910.08177), full text). Two things came of it. Many answers to one simple question, about 40 people for each picture in the first round, gave a result that could be used. And volunteers met objects nobody had asked about, such as [Hanny's Voorwerp](https://arxiv.org/abs/0906.5304) (summary), a cloud of gas that may be a light echo.

**Here.** Whoever lives in a village knows its bus better than any check of ours. If a line is missing, they see it at once, and today they cannot tell anybody: the page has no such place. The other half is false alarms. The map shows an average with walking and waiting; people remember their best train.

**The trial.** `#trials=1&report=on`. The card gets a quiet line "Is this time wrong?".

- First it answers the likely misunderstanding: "It is 1 h 38 if you leave between 11:00 and 12:00, and 1 h 52 between 18:00 and 19:00." In Winterberg the same line says 3 h 57 and 12 h 48, where the card says 7 h 08.
- Then it asks for one trip: when, with which line, how long.
- Below stands the whole report, with the state of the timetables, so that it can be checked. Places appear as their nearest stop, never with the visitor's own name for them, the address or coordinates. Where there is no stop, the position is rounded to a tenth of a degree.
- The button copies the report. Nothing is sent.

![The card, and the form that takes its place](astro-physics/wrong_time.jpg)

**Checked** with one place, two destinations, three screen sizes in an automatic browser, and together with other trials. There the browser refused the clipboard; then the text is marked, to be copied by hand. The copying itself was not seen to work.

**Where the comparison breaks down.** Galaxy Zoo asked everybody about everything. Here people write only when something annoys them, and only about places they know. So reports find single faults; they do not say how good the map is.

**Limits.**

- **A report needs an address to go to, and that is the owner's decision.** The legal notice still has an empty field for the contact.
- Somebody has to read the reports. Two or three about the same town are a stronger sign than one.
- Two stops together can still say much about a person. That is why every word is shown first.
- Only with one place on the map; with several, nobody knows which trip is meant.
- On a very small phone the line "Nothing is sent from here" lies under the lower panel. Not tried on a real phone with its keyboard open.

**Verdict.** The sentence with the quickest and the slowest hour is useful even without reports. The rest waits for the owner.

## 40. Towns between two places: the astronomers' diagram

**In astronomy.** A photograph of the sky does not show what kinds of stars there are. Draw every star as a dot instead, colour one way and brightness the other, and the kinds stand apart: the Hertzsprung-Russell diagram. Astronomers keep both pictures and jump between them; what is marked in one is marked in the other ([linked views](https://arxiv.org/abs/1205.4747), full text; [an example with stars of a sky survey](https://arxiv.org/abs/1705.01233), summary).

**Here.** Two people look for a place between them. The map shows one colour per tile, the average. It hides how the way is shared. The chart gives each of the two times its own direction: every known town is a dot, sideways the time from one place, upwards from the other.

**The trial.** `#trials=1&between=on`, with exactly two places that count. A button under "Show" opens the chart. A tap on a dot tells both times, "Show on the map" goes there with the card open.

![Frankfurt and Munich: every town by its time from both](astro-physics/two_axes.jpg)

**What one sees.** Frankfurt and Munich: the lower left edge runs Mannheim, Stuttgart, Ulm, Augsburg. Whoever moves along it gives one person time and takes it from the other. Everything further up and right is longer for both than some town on the edge. Erfurt lies almost on the dashed line, about equally long for both, but Stuttgart is shorter for each of them. The average on the map does not say that.

**It picks nobody.** All towns are drawn alike, in the colours of the map; the edge is not marked and there is no list. The answer stays the map.

**Checked** on laptop and phone size in an automatic browser, and with six other trials on. 328 towns in 5 seconds for Frankfurt and Munich, 36 in 3 seconds for Leipzig and Berlin. The average of both times was compared with the map close up at 19 towns: up to 10 minutes apart (Hanover 4 h 19 instead of 4 h 09), because far out one tile stands for its neighbours. So the times are called "about".

**A trap on the way.** The first version showed 8 towns between Leipzig and Berlin, without Halle and Wittenberg, and looked finished. The map keeps only the average of regions it is done with, and the chart left out what had no times. Now these regions get their times back while the chart is open, and should towns still be missing, the chart says how many.

**Where the comparison breaks down.** The groups of stars come from physics. Here the shape comes from two places and the railway, and only the edge means something.

**Limits.** Only two places. Only towns of the list made for idea 32, so a good village is missing. A town is its middle, not its best corner. In the crowd at the top right many names do not fit. Where one person comes twice as often (weights), the chart does not show it. Not tried on a real phone or with other countries.

**Verdict.** Works, and says something the map cannot. A suggestion for the owner.

## 41. Worth seeing: a short list of sights with their time

**In astronomy.** The sky holds far too much to look at. Beginners therefore take [Messier's list](https://en.wikipedia.org/wiki/Messier_object) of about a hundred objects that are worth the look, and ask only which of them stand well tonight. (From general knowledge; a search for papers on the list found none.)

**Here.** The map knows how long it takes to every spot, but not where one would want to go. The visitor has to bring the goals along. A fixed, neutral list of goals turns the map into an answer to "Where could we go on Saturday?".

**The list** is the World Heritage list, because others have chosen it. Spots and names come from [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) (CC0, free for any use): 475 sites in Europe give 661 points, 29 KB. Of sites with many parts only those with an article in twelve or more languages are taken; 14 sites without one clear spot are left out.

**The trial.** `#trials=1&sights=on`. Each sight has a star, its name and the time. The best known come first, and zooming in brings more. **What the slider hides loses its star too:** set it to 2 h 50 from Frankfurt, and the sights of a day trip remain.

![From Frankfurt: all, and within 2 h 50](astro-physics/worth_seeing.jpg)

**Checked** from Frankfurt (laptop size), Leipzig (phone size), with the slider, and with the other trials built in and four of them on, the dark map among them. Without the trial link nothing is added to the map. Twelve times were compared with the map close up: seven within 10 minutes, four 13 to 15, and the Rhine Gorge 23 minutes too long (about 3 h instead of 2 h 37). Far out one tile stands for its neighbours, so the time is rounded and called "about". The exact tiles of idea 16 could mend this.

**Where the comparison breaks down.** Messier's objects stay where they are for everybody. How far a sight is depends on the visitor, and the best one may be a lake that is on nobody's list.

**Limits.**

- A large area is one point: the time to "Hainich National Park" holds for its middle.
- Some names are stiff ("Zollverein Coal Mine Industrial Complex") or say little: "Jewish Cemetery" is the one in Worms, a town missing from the list of idea 32.
- The World Heritage list has many churches and mines, and no beach, zoo or pretty small town.
- The stars cover names of the background map; both together are a little crowded far out. Together with the minutes of idea 16 not tried.
- Opening times are unknown. Not tried on a real phone.

**Verdict.** Works, and the first trial here that gives a visitor an idea where to go. Whether the page should know sights at all is for the owner.

## 42. Your places at the same scale, like the planets in a row

**In astronomy.** Everybody knows the picture in which the planets stand side by side at the same scale. Nobody ever sees them like that, but only then does one grasp how large Jupiter is. (General knowledge; a search for papers on how well such pictures work found nothing that fits.)

**Here.** With several places the map shows one common colour for each tile. How far each place reaches by itself is lost. Whoever hesitates between two flats, or wants to show friends "from us one gets nowhere", needs the places next to each other.

**The trial.** `#trials=1&scale=on`, with two to six places. A button under "Show" opens one picture per place, all at the same scale, each with its place in the middle: what is reached within 1, 2 or 3 hours, in the colours of the map, with a thin circle for the distance and the area below.

![Frankfurt, Berlin and Munich within one hour and within two](astro-physics/to_scale.jpg)

**What one sees.** Within one hour the three city centres reach about the same: Berlin 610 km², Munich 590, Frankfurt 500. Within two hours Berlin is the smallest, 3,900 km² against 5,100 and 5,800: around Berlin there are few other cities, while from Frankfurt fast trains open Mannheim and an island near Bonn. On a phone, Kassel (170 km²) beside Münster (250 km²).

**Checked** in an automatic browser: three places at laptop size in 9 to 12 seconds, two at phone size in 3 to 4, together with four other trials, and the map's view returns on closing. If more than one percent of a picture has no times yet, it says "not complete" instead of an area.

**Where the comparison breaks down.** A planet has an edge. A reach frays into islands around stations, and its size depends on the hour chosen.

**Limits.**

- Area is not what counts for people: a small area full of shops and friends beats a large forest. The curve of residents reached (`medical-imaging.md`, 5o) measures that; this is the picture for it.
- Only what lies inside the picture is counted. Within two hours Cologne lies outside that of Frankfurt.
- Far out one tile stands for its neighbours, so the areas are rounded. They were not compared with the exact tiles.
- The view shows where the places are, so there is no button to save it. Not tried on a real phone.

**Verdict.** Works and is understood without a legend, so I believe; nobody else has looked at it yet. A suggestion for the owner.

## 43. The area around a spot: measured like a star

**In astronomy.** A star fills many pixels of a picture. Nobody measures it by one pixel: a small circle is laid over it and all the light inside is added up ("aperture photometry"). How large the circle should be follows from how wide the star's light is spread. ([Kaur and Joshi 2022](https://arxiv.org/abs/2209.03015), read in full: an introduction for amateurs.)

**Here.** A tap gives the time of one tile, a few hundred metres across. But who looks for a home seldom knows the street; they know "somewhere in Bornheim". One tile can be the lucky one beside the station.

**The trial.** `#trials=1&around=on`. A button in the card, "The area around it", draws a circle of 500 m, 1, 2 or 5 km. The card then says how long it takes from the homes inside: the time of the typical home (half of the residents need less, half more), the span for most (the middle 80%), and a bar in the colours of the map. Every resident counts the same, so fields and forest count nothing.

![Bad Homburg within 2 km, and Bornheim on a phone within 1 km](astro-physics/around_here.jpg)

**What it shows.** From the middle of Frankfurt:

| Tapped | This tile | Typical home within 1 km | within 2 km | Most, within 2 km |
|---|---|---|---|---|
| Bornheim | 16 min | 18 min | 18 min | 14 to 24 min |
| Centre of Bad Homburg | 50 min | 54 min | 57 min | 50 min to 1 h 03 |

So in Bad Homburg the tapped tile is among the best of the town, and a flat somewhere in it would more likely take 57 minutes. In Bornheim it hardly matters where.

**Checked** in an automatic browser at laptop and phone size: the same numbers on both, there in about a second; the circle goes when the card is closed; works together with four other trials. The first version left the circle on the map after closing and covered half of it on the phone. Now, on a phone, the card shrinks to its name and the area while the circle is open.

**Where the comparison breaks down.** Astronomers also measure a ring outside the circle and subtract it, because the sky itself shines. Travel times have no such background, so nothing is subtracted. And a star is round; a quarter is not, so the circle also takes in homes beyond a river or a railway.

**Limits.**

- A tile belongs to the circle when its middle does. At 500 m that is only a handful of tiles.
- Residents outside Germany are partly estimated.
- On a phone the legend still covers the lower edge of the circle. Not tried on a real phone.
- It answers for a spot that was tapped. It makes no list of best quarters, which `SPEC.md` rules out.

**Verdict.** Works. I think visitors looking for a home would use it; nobody has been asked. A suggestion for the owner.

## 44. First colours from what is there anyway: the first level of a trigger

**In particle physics.** At the LHC 40 million bunch crossings a second are too many to look at. A first level decides within microseconds, and only from coarse signals that the detector delivers anyway; the exact calculation comes later, and only for what passed. How good such a quick decision is, one measures against the exact value: far from the limit it is right nearly always, near it often not ([Pollmann 2019](https://arxiv.org/abs/1901.10767), read in full; [ATLAS 2026](https://arxiv.org/abs/2603.13409), read earlier).

**Here (a method).** The search by region goes: the place's own region, then the shared table, then every region. After the second step the times at 38,780 stops all over Europe are already known, and that takes 0.06 s. Today they are only passed on. The idea: colour a far tile at once as **time at one stop of the shared table + a stored extra time**. Which stop and how many minutes is worked out beforehand and is the same for every place.

It is a relative of the scout view (`medical-imaging.md`, 5v, 5w). The scout calculates its own rough timetable of trains and long-distance buses, a new file of 1.24 MB (`research/regions-and-shared-table.md`). This one **needs no new timetable**, and all buses around the place are in it.

**Test** (`first_level.py`, `first_level_judge.py`), with the page's own search program and files (state 29edef6), Monday to Thursday, "Overall". Places are random stops of the country, 96 judged, the rest learnt from. Judged are stops, not tiles; the own region counts as exact.

| to / from | right colour, all stops | outside the own region | two steps off |
|---|---|---|---|
| Germany | **94 / 94%** | 93 / 94% | 0.1% |
| Sweden | 92 / 93% | 88 / 89% | 0.1% |
| Spain | 96 / 97% | 92 / 93% | 0.0% |
| Norway | 94 / 94% | 88 / 88% | 0.0% |
| Denmark | 95 / 96% | 90 / 91% | 0.1% |
| Finland | 99 / 100% | 80 / 89% (few stops) | 0.0% |

- **48 places are enough to learn from** in Germany: 93.6 and 93.8% of all stops, against 94.1 and 94.2% with 384. So a new timetable would need only a short calculation.
- **Not comparable one to one with the scout** (92 and 93% for Germany): it was judged on tiles, half of its places were cities, and nothing in it counts as exact.

**Which colours are safe to show early?** Each stop knows how steady its extra time was. Shown are only stops with a chance of 95% or more, outside the own region:

| to / from | shown | right among them | worst place |
|---|---|---|---|
| Germany | 70 / 72% | **99.3 / 99.3%** | 97 / 97% |
| Sweden | 49 / 53% | 98.3 / 98.6% | 58 / 64% |
| Spain | 63 / 69% | 98.4 / 98.6% | 1 / 18% |
| Norway | 52 / 55% | 97.6 / 97.4% | 60 / 75% |
| Denmark | 62 / 63% | 97.4 / 98.2% | 78 / 87% |

**The places where it fails, and a veto.** In Spain and Sweden these are remote places from which most of the table's stops are more than a day away; there the times stand at the limit of 24 hours and an added number means nothing. The place shows this before anything is drawn. Rule: if more than a tenth of the table's stops are a day away, no quick picture. That stops about one place in ten there (2 to 3 of 96 in Germany).

| worst place among the safe colours, to / from | without the veto | with it |
|---|---|---|
| Sweden | 58 / 64% | **92 / 92%** |
| Spain | 1 / 18% | **84 / 89%** |
| Norway (not looked at before) | 60 / 75% | 60 / 75% |
| Denmark (not looked at before) | 78 / 87% | 83 / 89% |

**So this veto helps where it was found, and hardly elsewhere.**

**Why Norway fails, and a better rule.** The trips to the bad stops take nearly a whole day (true times about 1,300 to 1,435 minutes), so single hours stand at the limit of 24 hours at the *destination*. A rule about the place cannot see that. Rule per stop instead: safe only if sure *and* the estimate is under 18 hours. Worst place among the safe colours, to / from (Great Britain, France and Czechia had not been looked at before):

| | sure | sure and under 18 h | shown early, before | after |
|---|---|---|---|---|
| Norway | 60 / 75% | 79 / 77% | 52 / 55% | 17 / 19% |
| Sweden | 58 / 64% | 76 / 83% | 49 / 53% | 31 / 34% |
| Spain | 1 / 18% | 79 / 89% | 63 / 69% | 53 / 58% |
| France | 79 / 74% | 94 / 90% | 69 / 71% | 41 / 42% |
| Great Britain | 78 / 96% | 92 / 97% | 57 / 59% | 56 / 56% |
| Denmark | 78 / 87% | 82 / 89% | 62 / 63% | 57 / 60% |
| Czechia | 87 / 93% | 87 / 93% | 60 / 66% | 59 / 66% |
| Germany | 97 / 97% | 94 / 92% | 70 / 72% | 64 / 65% |

Better in most countries, a little worse in Germany, and in Norway little is left to show early. The next test goes for the cause itself.

**Hour by hour** (`first_level_hours.py`, `first_level_hours_judge.py`). The extra time is added in every single hour, each hour stops at 24 hours, and only then comes the average. Still one stored number per stop. Fresh runs, no 18-hour rule, table stops allowed from 70% of the places instead of 90%, so the first columns differ a little from the tables above. To / from:

| | right, far stops: average | hour by hour | worst place among the sure: average | hour by hour |
|---|---|---|---|---|
| France | 91.2 / 93.3% | 92.9 / 94.0% | 79 / 74% | **97 / 96%** |
| Germany | 93.1 / 93.4% | 92.9 / 93.4% | 96 / 91% | 96 / 97% |
| Sweden | 89.1 / 90.5% | 89.6 / 91.3% | 87 / 78% | **91 / 94%** |
| Spain | 91.1 / 93.2% | 91.4 / 94.0% | 37 / 41% | **77 / 95%** |
| Norway | 89.3 / 89.8% | 88.8 / 92.1% | 67 / 83% | 61 / 87% |

About as much is shown early as before (54 to 73%). So this replaces the 18-hour rule nearly everywhere and costs no coverage. **Norway "to" stays unsolved**: one place there has only 61% right among its sure colours (the next one 86%). A separate extra time for each of the 14 hours brings little more (at most 0.7 points) for 14 times the data. Quick colours still must not pass for finished.

**What it could bring.** Before the first far colours only three things are needed: the shared table (1.3 MB, loaded today as well), the region of the place (0.3 to 0.75 MB) and the extra times (about 0.2 MB for the large tiles of a wide view, the estimate of the regions session). On a line of 4 Mbit/s that is about 4 to 5 seconds of loading, or 1 to 2 if the shared table is there before the click. Today the whole view takes about 45 seconds there. This is reckoned from file sizes, **not measured**, and nothing is built in the page.

**Where the comparison breaks down.** What a trigger throws away is lost for ever. Here nothing is lost: the full search replaces every quick colour.

**Limits.**

- Stops, not tiles. For tiles the walk is added, and several stops can serve one tile.
- One kind of day, all connections, places and stops in the same country, without the additional timetables of Paris and Lyon.
- Every kind of day and every ticket needs its own extra times, and so does every new timetable.
- "Sure" is a promise about the average. `SPEC.md` and the rule that an estimate must not pass for a finished value still hold: quick colours have to look unfinished.

**Verdict.** The best candidate so far for early colours on slow lines, because nearly everything it needs is loaded already. Passed on to the session on regions.

## 45. The same for long lists: errors average out

**In astronomy and particle physics.** One quick measurement is rough, many together are good: chance errors go both ways and cancel in the sum. A shift that is the same in all of them does not cancel.

**Here (a method).** For a list the map shows the average over all places. So take the first level of idea 44 for every place, average at the stops of the shared table, and add the extra time **once for the whole list**, not once per place. The regions in which a place lies are worked out exactly for that place.

**Test** (`first_level_lists.py`): 40 random lists per size, places and stops in the same country, all with equal weight. Share of stops with the right colour, to / from:

| places | 1 | 4 | 8 | 20 | 47 | worst list of 47 |
|---|---|---|---|---|---|---|
| Germany | 94 / 94% | 97 / 97% | 98 / 98% | 99 / 99% | **99 / 99%** | 99 / 99% |
| France | 92 / 92% | 97 / 97% | 98 / 98% | 99 / 99% | 99 / 99% | 99 / 99% |
| Great Britain | 91 / 92% | 95 / 95% | 97 / 97% | 97 / 98% | 98 / 98% | 97 / 98% |
| Norway | 93 / 94% | 97 / 97% | 98 / 98% | 98 / 98% | 99 / 99% | 98 / 98% |

**Time** (`first_level_time.py`), Germany, one core, seconds of searching with files already read, one run, to / from:

| places | first level, all steps | all 20 regions with judged stops |
|---|---|---|
| 1 | 0.5 / 0.4 | 2.2 / 1.8 |
| 8 | 2.3 / 1.8 | 5.9 / 4.7 |
| 47 | **10.6 / 7.9** | 34.4 / 25.2 |

So about a third of the searching. The step to the tiles is not in these times. There the gain should be larger, because the far tiles need it once and not 47 times. That is reckoned, not measured.

**Compared with what there is.** With the best order of places, a list after 4 of its places has about 82 to 89% of the colours right (`medical-imaging.md`, 5b, and "best order" above). Stored maps reach 98 to 99% (idea 1), but need tens of thousands of searches for every timetable; this needs 48 or more.

**Real cities do worse** (`first_level_cities.py`). The lists above consist of random stops, mostly villages. For 49 German university towns, extra time hour by hour, all stops, to / from:

| places | learnt from 96 random stops | learnt from 96 other towns |
|---|---|---|
| 1 | 91.1 / 92.3% | 92.7 / 92.5% |
| 8 | 94.5 / 96.5% | 95.6 / 96.3% |
| 20 | 95.2 / 97.2% | 96.4 / 96.9% |
| 47 (one list) | 94.9 / 97.4% | **96.6 / 97.3%** |

So 95 to 97% instead of 99%. Beyond 20 cities it hardly gets better: what is left is a shift that all cities share, and that does not cancel. Probably cities have better connections than the places learnt from; learning from towns helps in one direction only. The towns were chosen as the densest groups of stops, at least 10 km from the judged cities.

**Limits.** The random lists were drawn from the same 96 places, so they are not independent. Lists across several countries were not tried. Two thirds of the first level's time goes into the places' own regions, searched twice; whether the second search can continue the first was not looked at.

**Verdict.** Lists profit more than single places: more accurate and more time to save. Worth building only if the comparison on tiles, which the session on regions is making, confirms it.

## 46. The most doubtful region first: the next field of a telescope

**In astronomy.** The DESI survey picks the next field two minutes before the present one is finished: every open field gets a score, and the highest is next. Progress is counted not in minutes but in "effective time", that is in how much certainty was gained; when the goal is reached, the shutter closes ([Schlafly and others 2023](https://arxiv.org/abs/2306.06309), the parts on planning, effective time, next field and exposure read; the rest not).

**Here (a method).** After the first level (idea 44) every far stop has a quick colour and a chance of being wrong. The exact search then goes region by region: those in view first, then the nearest. The score instead: **expected number of wrong colours in the region, divided by the work it takes**. Nothing is left out, only the order changes.

**Test** (`first_level_order.py`): 96 places each, share of all stops with the right colour. "Work" is the number of judged stops in a region, not measured seconds. "Nearest" means nearest in travel time, a stand-in for the page's straight-line order; what is in view was not considered.

| | order | at the start | after 1/4 of the work | 1/2 | 3/4 | work until 98% are right |
|---|---|---|---|---|---|---|
| Germany, to | nearest | 93.6% | 96.1% | 97.7% | 98.9% | 60% |
| | doubtful first | 93.6% | 96.3% | 98.0% | 99.3% | **53%** |
| Germany, from | nearest | 94.0% | 96.5% | 97.9% | 99.0% | 55% |
| | doubtful first | 94.0% | 96.7% | 98.2% | 99.3% | **49%** |
| France, from | nearest | 94.8% | 96.3% | 97.7% | 98.9% | 59% |
| | doubtful first | 94.8% | 96.7% | 98.1% | 99.3% | **52%** |

**Why so little?** The nearest regions are the doubtful ones anyway: short trips have narrow colour steps. The present order is already good.

**A by-product.** In 9 to 19% of the cases a region expects fewer than 2% wrong colours, and there really only 0.6 to 0.8% were wrong. Such regions can safely come last. Leaving them out is not an option, `SPEC.md` wants every tile exact.

**Where the comparison breaks down.** A telescope may stop at "good enough". This map may not.

**Verdict.** Works, but 0.2 to 0.4 points at any moment are nothing a visitor would see. **Not worth building by itself**; if idea 44 is ever built, it is a cheap addition. The regions in view must stay first in any case.

## 47. Correct the first result instead of searching again: the Kalman filter

**In particle physics.** The track of a particle is fitted hit by hit. When a new hit arrives, the finished fit is not thrown away: old result and new measurement are combined, each weighted by how uncertain it is. (Textbook knowledge; no paper read for this idea.)

**Here (a method).** The place's own region is searched twice: first alone, then again with everything that comes back over the shared table, for trips that leave the region and return, mostly by fast train. For long lists the two searches take two thirds of the first level's time (section 45). Can the first result be corrected instead?

**Is the second search needed at all?** Yes. For 96 random places per country, all stops of the own region: in Germany 28 to 30% of the stops get a shorter average by it and **8% another colour**, in France 6 to 7%, Norway 4%, Sweden 3 to 4%, Spain 1 to 2%. Half of these stops become quicker by more than 1.5 to 2.5 hours in Germany, France, Sweden (Norway half an hour). At single places nearly the whole region is wrong.

**The correction.** The trick of idea 44, now inside the own region: time at one stop of the shared table + stored extra time. It replaces the first result only where it is quicker by more than **three times its usual error**. Right colours in the own region, to / from:

| | first search alone | corrected | worst place, before | after |
|---|---|---|---|---|
| Germany | 93.7 / 94.3% | **95.9 / 96.1%** | 40 / 49% | 71 / 67% |
| France | 91.6 / 91.7% | **96.0 / 96.9%** | 1 / 1% | 47 / 72% |
| Sweden | 96.5 / 96.5% | **98.1 / 98.6%** | 44 / 38% | 90 / 89% |
| Norway | 96.6 / 96.0% | 95.8 / 96.1% | 73 / 59% | 77 / 68% |

Without the threshold the average gets worse in places (Germany "to" 90%). I tried once, twice and three times the error and chose three from these same figures, so they are a little flattering. Norway "to" loses.

**This also concerns the page as it is today.** Its very first colours are those of the own region alone (`regionsearch.js`, step 1); the final ones follow a moment later. With the correction they would be right more often, but only after the shared table, so a little later. The figures count all stops of the region; the page shows first what is in view, near the place, where the first search should do better. Not measured.

**For long lists** the second search can simply be left out of the first level. Error from that alone, everything else exact: 99.2 to 99.7% of the stops keep their colour with 47 places in Germany, 99.3% in France, 98.7% in Sweden (a list is spread over many regions, so each stop is rarely in the own one). From the times in section 45, 47 places would take about **6.7 / 5.2 s instead of 10.6 / 7.9 s**, against 34 / 25 s for the full search. Reckoned, not measured.

**Where the comparison breaks down.** The Kalman filter's combined result is the best possible one. Here it is an estimate, and the exact search must still follow.

**Verdict.** Useful as part of idea 44 and 45: a third less work for lists, and fewer gross errors near the place. Nothing to build by itself.

## 48. Packing for a thin line: the same files, 9% smaller

**In astronomy.** A radio telescope delivers more numbers than its line and disks can take. The CHIME telescope first sorts the bits of all numbers by their place (all highest bits together, then the next), so that an ordinary packer finds long runs ("Bitshuffle", [Masui and others 2015](https://arxiv.org/abs/1503.00638), the part on packing without loss read, the rest not). And packing may take long, as long as unpacking is quick: it is done once, but read often.

**Here (a method), two tests** on the page's files (state 29edef6).

**1. Sorting bits or bytes: no.** For every column of ten region files the best of 13 ways was taken (as it is, bytes or bits sorted, differences). Together only 0.8% smaller. The file format has used up this kind of gain already.

**2. Packing more patiently: yes.** The page unpacks "deflate". That format allows better and worse packers, and the result is unpacked by the same browser function. **No change in the page, no change in the format, the unpacked bytes are identical** (compared for every region file).

| files | now | libdeflate, level 12 | zopfli, 15 rounds |
|---|---|---|---|
| 52 region files | 24.9 MB | **22.7 MB (91.4%)** | 22.5 MB (90.7%) |
| 54 station files | 13.6 MB | 13.3 MB (97.5%) | 13.2 to 13.3 MB |
| 1,080 tile files | 150.1 MB | 140.9 MB (93.9%) | not run on all |
| time to pack, 4 cores | | 37 s for everything | over 4 minutes for the first two rows |

**In the page** (`slow_line.js`, automatic browser, laptop size, line held at 8 Mbit/s by the test server, one place in Frankfurt, three to five runs in turn). Only the region files were replaced, packed with zopfli:

| | from the click until the view is complete | loaded in that time |
|---|---|---|
| now | 18.9 to 20.1 s, on average 19.5 | 16.6 to 17.3 MB |
| packed again | 17.0 to 18.3 s, on average **17.7** | 14.9 to 15.6 MB |

So nearly 2 seconds on such a line, and the tile files are not even in it. On a fast line nobody will notice.

**What it needs.** The program that writes the files calls libdeflate instead of zlib (`repack.py` shows it, with the check). It has to be done before the files get their names, because the page treats a name as "never changes". Returning visitors load the files once more, as with every new timetable.

**Earlier results that fit.** The storage session measured stronger packers (Brotli 11% less) and dropped them, because the browser has to unpack them itself. This keeps deflate and gets most of the way.

**Where the comparison breaks down.** The telescope also rounds its numbers to the noise. Timetables have no noise to round.

**Limits.** One place, one line speed, no real phone. Containers (stations, tiles) were only added up, not written as files.

**Verdict.** **Worth doing**: the cheapest gain in this note. No trial needed, nothing visible changes.

**Taken over.** The session on walks and tiles has built it into its packing (commit `a771151b`): 221.4 to 208.6 MB, every stream compared. Not published yet.

## 49. Another arrangement before packing: little left to find

**In astronomy and particle physics.** Detector data are stored column by column, as differences from a prediction, with bytes or bits sorted, and are then given to an ordinary packer (section 48). **Here (a method):** is there an arrangement of our files that packs better and costs nothing to read?

| files | tried | result |
|---|---|---|
| Region files | 13 arrangements for each column | 0.8% (section 48) |
| **Tile files** (150 MB; 10 of the 14 MB loaded before the first click) | the order of the stops within a tile's list, which the reader does not care about: by walking time (today), by last use, the same backwards, by number | **today's order is the best**, the others are 6 to 12% larger |
| Station files (13.6 MB for 54 files) | differences with folded signs and sorted bytes for coordinates and name positions | **10.3 instead of 13.2 MB**, both with libdeflate |

- **In the tile files the walking times are 60 to 75% of the size**, and hardly packable: they are close to chance. Only predicting or rounding them would help. Others have tried both (`STORAGE-RESEARCH.md`, `ideas/earth-weather.md`), so I stopped there.
- **The station files were found twice.** The session on walks and tiles had the same rearrangement earlier (coordinates 6.0 to 2.8 MB with rounding to metres, name positions 1.3 to 0.55 MB) and has not built it. This is a second witness, without rounding. It needs a few lines in the page, and it only concerns names and search: the map itself does not wait for these files.

**Sample:** 60 streams of the coarse tiles and 9 each of the middle and fine ones, by lot; all station files.

**Verdict.** Nothing to build for the tiles. For the stations, the other session's proposal is confirmed.

## 50. The map must not wait for the names

**In particle physics.** The first trigger level decides within a fixed time from the fast detectors. The slow ones are read later, and only for events that were kept. (General knowledge, no paper read for this section.) **Here (a method):** which files does the first view load that it does not need, and who waits for whom?

**Found.** The names of all stations (13 MB with all countries, 3.7 MB for Germany alone) share the line with the timetables of the first place.

- **Published page:** they are asked for when a tile is tapped. Held back until the line is free, the view is complete after **14.9 instead of 19.2 s** (three runs each, every run better).
- **Newer page** (branch of the walks and tiles, `docs/trial`): tapping no longer loads them. **Touching the search field still does.** In addition, a finished address answer waits up to 4 s for the names.

Tried in a copy of the newer page: name files are only asked for while the view is complete, and the answer waits 1 s instead of 4.

| 8 Mbit/s, "Frankfurt" typed, first result taken | today | tried |
|---|---|---|
| Results shown, visitor waited until all was loaded | 6.0 s | **3.0 s** |
| View complete | 20.0 s | **15.0 s** |
| Results shown, visitor typed at once | 10.2 s | **6.6 s** |
| View complete | 45.2 s | **41.3 s** |

Times count from the touch on the search field, 1.1 s of typing and 1.2 s before the choice included. Today: two runs (waited) and three (at once). Tried: one and three.

**What it costs.** In the first search of a visit our own station names may be missing from the list; the address search knows many stops, but not all. How often one is missed was not measured. If the address search does not answer, the names must be loaded at once. The tried version does not do that yet: it would wait for the map.

**Limits.** The address search was answered by the test program at once; the real one takes longer. The test line serves files in the order asked and knows no priorities, a real server may do better. Only laptop size, one place.

**Afterwards.** The session on walks and tiles answered: the packed page I tried was older than its source. There, touching the search field already loads only about 0.8 MB of small files. So most of the gain in the table was won before, in another way. New from here is the shorter wait: 1 s, stations that come later are added below, and the full wait stays when no address is found (its commit `a771151b`, not published yet; the times there I have not measured).

**Verdict.** The finding was right for the page in use; of the remedy, the shorter wait is taken over.

## 51. There before dark

**In astronomy.** Almanacs tabulate sunrise and sunset for every place; Japan once even divided the light part of the day into six "hours" that were shorter in winter. (General knowledge; a search for papers on such hours found nothing that helps here.) **Here (an inspiration):** for a walk, a castle or a Christmas market the travel time matters less than the question **how much daylight is left on arrival.**

**Calculated.** 47 German places, weekday, every 81st inhabited tile; sunset from the date and the position, no data needed. Share of the tiles where at least 4 hours of daylight are left:

| Setting out at 8 | 21 December | 21 March | 21 June |
|---|---|---|---|
| Berlin | 17% | 67% | 99% |
| Frankfurt | 31% | 76% | 99% |
| Hamburg | 23% | 63% | 95% |
| Munich | 21% | 58% | 98% |
| Mean of 47 places | 18% | 54% | 94% |

- **In December the early train counts.** From Frankfurt at 6, 7, 8, 9 and 10: 72, 51, 31, 16 and 5% of the tiles. In June it hardly matters.
- **Getting home is no problem:** nearly all tiles that pass in December (18 of 18% after rounding) also have a way home after dark that ends before midnight.
- **No map of its own is needed.** On 21 December the sun sets between 15:42 and 16:41, but with one sunset for the whole country only 1.9% of the tiles land on the wrong side. The slider for the longest time shows nearly the same picture.

**What could be built (a suggestion, not tried in the page).** One line in the card, only from October to March: "Leave at 8:00, there at 11:40, **4 h 20 min before sunset**." The times by hour are there already (idea 21), the sunset is ten lines of calculation.

**Where it breaks down.** Whoever visits friends or goes to a concert does not care; the line must not push others aside. Mountains hide the sun earlier. The timetable is a typical week, not the date itself.

**Verdict.** Easy to understand and cheap; for the owner to decide.

## 52. A small record of everything

**In particle physics.** The CMS detector can keep only few collisions in full. For many more it keeps a small record of what the trigger had worked out anyway, 100 to 1,000 times smaller ("data scouting", [Mukherjee 2017](https://arxiv.org/abs/1708.06925), read in full). **Here (a method):** what is the smallest record of a place from which its colours come back?

**The page has such a record already.** For each place of a long list it keeps the values at the points where trains cross from one region to another. When the map moves, only the regions in view are searched again. But the record is stored wastefully, and it is gone after the visit. Measured with the search of the page in use (version `29edef6`, all countries) for 50 places, 49 of them ESN towns:

| | from the places | to the places |
|---|---|---|
| Kept now (16 bytes per value) | 89 MB | 86 MB |
| **Crossing and clock once for all places, 4 bytes per place** | **26 MB** | **26 MB** |
| Packed (differences, deflate) | 7.1 MB | 5.7 MB |
| Unpacking all 50 | 0.04 s | 0.04 s |

Crossing and clock say the same for every place: the time stands in the key already, up to whole days. That held for all of 1.6 million values looked at (every seventh). So nothing is lost.

**What it brings.**

- **Lighter:** about 60 MB less while a long list is open, 80 MB if packed. This memory stays occupied when the search helpers have gone to rest. The newer page on the branch of the walks and tiles keeps the values in the same form (read in its code, not measured there).
- **Keeping it between visits: hardly worth it.** It would save about 8 s on one core, 2 s on four (reckoned from 0.15 s per place and loading 12 regions). The areas seen before come back from storage already; only moving to a new area after a reload would gain.
- **As a file for the ready-made lists: no.** 6 to 7 MB per list, direction and kind of day is more than the page loads for the calculation itself.

**Limits.** Sizes calculated, not built into the page; memory in the browser not measured. On a phone lists count as long from 7 places on; there the gain is 1.3 MB per place.

**Verdict.** A small, safe repair for long lists on weak devices, not urgent.

## 53. Faults planted on purpose

**In astronomy.** Gravitational-wave observatories push their own mirrors to fake a signal, to see whether their search finds it ([Biwer and others 2016](https://arxiv.org/abs/1612.07864), summary). One such fake was forgotten and, 19 years later, first taken for a real collision of stars ([Fong and others 2026](https://arxiv.org/abs/2602.21615), summary and first page). **Here (a method):** `prep/check_update.py` runs before a new timetable is published. Does it notice when something is wrong? Other sessions have tested their own checks with planted faults, this one had not been.

**Trial.** Weekday timetables of Ireland and Denmark from the repository, one fault at a time, then the rules of the check. Where a town, line or station is drawn by lot: 24 draws per country.

| Planted fault | Ireland noticed | Denmark noticed |
|---|---|---|
| Nothing changed | no alarm | no alarm |
| All trains, or everything, one hour late | yes | yes |
| A railway station moved by 5 km | 22 of 24 | 24 of 24 |
| A town without buses (5 km around a stop) | 20 of 24 | 14 of 24 |
| A town with half its buses | 11 of 24 | 9 of 24 |
| One railway line gone | 5 of 24 | 10 of 24 |
| One bus line gone | 0 of 24 | 0 of 24 |
| One trip in ten gone, everywhere | yes | **no** |
| **All buses twice, 5 minutes apart** | **no** | **no** |
| **All rides a fifth quicker, or a fifth slower** | **no** | **no** |

- **It sees what is missing, not what is too much or too fast.** With 80% more bus calls the first lines do show the number, but the result says nothing needs a look. Yet these faults make the whole map too good, and nobody complains about that.
- Single lines are too small for it. That is no fault: lines come and go with every timetable.

**Two more rules close the gap** (`new_rules.py`), each for trains and buses apart, for a whole country: how many calls, and how long the rides between the same two neighbouring stops take. Friday against Monday to Thursday served as a harmless change, in 22 countries:

| | Harmless change | Planted fault |
|---|---|---|
| Ride times | 0.997 to 1.007 | 0.80 and 1.20 |
| Number of calls | 0.986 to 1.055 | 2.0 |

An alarm from 3% on for the ride times and from 15% more calls on would have stayed silent on all 22 Fridays and caught all four faults in both countries.

**Limits.** A Friday comes from the same edition; a really new one differs more, so the limits have to prove themselves at the next update. A single company whose rides are wrong disappears in the national number. Exact doubles (same stop, same minute) harm no travel time.

**Verdict.** Worth adding: about 20 lines. Not built into `prep/`, that is for whoever looks after the check.

**Now a patch (24 December).** `check_update.patch` adds both rules to `prep/check_update.py` (state of `c9abb456`; `git apply ideas/astro-physics/check_update.patch`). They print "look at this" with country, place and figure; they never change the result 0 or 1. The timetable files do not name the company, so squares of 25 km stand in for it.

| What is named | From |
|---|---|
| many more stop calls, whole country | +15% |
| many more stop calls in a square, hardly any new connection | +25%, 97% served before |
| other ride times between the same stops, whole country | 3% either way |
| other ride times in a square | 30% of at least 100 pairs over a tenth quicker (or slower) |

| Trial | Named |
|---|---|
| Friday against Monday to Thursday, 22 countries (nothing wrong) | 0 |
| the live page's edition against the next one, 21 countries | 2 places, both right (below) |
| an older edition of 13 countries against the next one | 1: France, Saturday, buses +16%. Looks right: most of the largest rises start near zero, in towns that were missing (Nîmes, Valence, Arras); doubles were not searched for |
| Great Britain backwards: the old edition with its extra buses as the new one | 13, among them squares around Bath, Bristol and the West Midlands |
| Ireland, Denmark: every bus twice, 5 minutes apart; every ride a fifth quicker or slower | all |
| Ireland, Denmark, Czechia: all bus lines around a town a fifth quicker or slower | 58 of 60 |
| the same for half of the lines there | 52 of 60 |
| the same for a quarter of the lines there | 1 of 60 |

**The two places are Žďár nad Sázavou and Kladno**, +28% bus calls each. No trip near Žďár has a twin within five minutes: the town lines were put back on purpose on 23 December (`countries/czechia.md`). So the line asks "Something in twice, or lines added?".

**Limits.** A small company among many others stays unseen. Exact copies (same minute) are not seen, but the search is not misled by them either. A Saturday held against a weekday names 16 of 22 countries: the rule supposes the same sort of day. The check takes longer; how much was not measured cleanly.

## 54. Leave out what cannot matter: filtering hits before the search

**Principle.** A particle detector sees thousands of hits, and few of them belong to an interesting track. The search for tracks tries combinations, so every needless hit costs time. A quick filter that throws needless hits away beforehand keeps 99% of the good ones. Source: Coccaro, Schiavi, Zaio, "Filtering hits for speeding up online track reconstruction at hadron colliders" ([2604.11648](https://arxiv.org/abs/2604.11648), full text; simulated data, and the authors have not yet measured the time saved in a whole chain).

**Here.** The hits are the rides from stop to stop. A trip matters for a place if at least one of its boardings improves the result of some station. Is that the same for the neighbours? Then the first search in a town would be the filter for the next ones.

**Trial.** Germany, Monday to Thursday, engine of the coming page, one core.

| Place | Rides of trips that matter, "to" | within 50 km | beyond 200 km |
|---|---|---|---|
| Munich | 59% | 91% | 55% |
| Hamburg | 58% | 91% | 55% |
| Fulda | 54% | 79% | 52% |
| village near Bamberg | 42% | 55% | 41% |
| at least one of eight places | 82% | | |

"From" looks the same. The neighbours agree: of the rides that matter 4 km from Munich's middle, 99.9% matter for Munich too; for Augsburg 96%, for Hamburg 77%.

Then the search with only the rides that mattered for others (6 places each, 8,000 homes drawn by residents, "to"):

| Learned from | Used for | A minute or more too slow, Munich / Hamburg | 5 or more | Other colour |
|---|---|---|---|---|
| the place itself | itself | 0 / 0 | 0 / 0 | 0 / 0 |
| the middle of the town | 0 to 10 km | 6.0% / 18.6% | 0 / 0.04% | 0.3 / 0.6% |
| the middle and four more | 0 to 10 km | 0.9% / 0.8% | 0 / 0 | 0.1 / 0.1% |
| the middle of the town | 20 to 40 km | 80% / 83% | 28% / 80% | 3% / 32% |

**Not worth it.** The search fell from about 1.25 to 1.05 s, 14 to 21% (one run was slower throughout), although 41% of the rides were gone. The rides that change nothing are dismissed after a glance; the time goes into those that do change something. Against it stand the work of building a smaller table and results that are slightly too slow.

**Where the time goes instead** (counted, mean of four places, "to" / "from", millions): 31.8 / 31.8 rides read; 6.2 / 3.8 boardings that may improve something; from these 11.0 / 6.5 visits to neighbouring stops, and 17.2 / 10.3 updates tried in all, of which 7.9 / 4.7 end at the first comparison. Neighbouring stops already lie side by side in memory (84% of the walks lead to a number at most 8 away), so nothing is left to gain there; idea 11 had tried another order.

**What it is good for.** It says where the search still has something to save: not in fewer rides, but in the work done for each improvement (walks to neighbouring stops, lists of departures). And a far region needs only half its rides for one place; as a smaller file that would need one file per direction, which nobody has tried.

**Where the comparison breaks down.** In the detector a lost track is one of many. Here a lost ride makes a whole village slower than it is.

**Limits.** "From" was measured for the shares only, not for time and error. Leipzig and the village were not finished (time limit). A first run gave nonsense (99% of homes wrong), because the engine numbers the trips by their start and the file does not; repaired, and the first line of the second table is the check for it.

## 55. How many cities in one day? The Messier marathon

![Two routes through state capitals in one day](astro-physics/marathon.jpg)

**In astronomy.** Amateurs try to see all of Messier's roughly one hundred objects in one night, the "Messier marathon"; the art is the order. Professionals have the same task with a price on every hour: which observations fit into the night, when each object is visible only for a while? The usual way is to plan each night as if it were the last. In made-up examples that was not the best plan in 35 to 43 of 100 cases. Source: Rahab Lacroix and others, "Scheduling Ground-Based Telescope Observations with Uncertain Nights" ([2603.18730](https://arxiv.org/abs/2603.18730), full text).

**Here.** How many of Germany's 16 state capitals can one visit in a day? The engine gives the earliest arrival between all 16 main stations for every minute; then every order is weighed (exact, starts every 10 minutes). Monday to Thursday.

| Stay in each | 6 to 22 o'clock | with the D-Ticket only | 24 hours without sleep | with the D-Ticket only | All 16 | with the D-Ticket only |
|---|---|---|---|---|---|---|
| 30 minutes | 8 | 7 | 12 | 9 | 37 h 41 | 52 h 03 |
| 1 hour | **7** | **6** | 10 | 8 | 46 h 29 | 59 h 07 |
| 2 hours | 5 | 4 | 7 | 7 | 61 h 15 | 74 h 13 |

The seven with an hour each: Berlin 6:20, Potsdam 7:50, Magdeburg 9:58, Hanover 12:28, Bremen 14:45, Hamburg 16:53, Kiel 19:21.

**Is planning worth it?** Hardly. Always taking the next city that can be reached soonest finds as many in ten of the twelve cases, and one fewer in the other two (24 hours, all trains), if one picks the best city and time to start.

**What it is good for.** A story for sharing, like the "middle of Germany" of another branch, or for the D-Ticket. As a feature for own places it would come close to idea 23 (quickest round trip); it is not suggested.

**Where the comparison breaks down.** A star is seen from the telescope without a trip; here the trip is the point. Nobody spends an hour in Hanover and has seen it.

**Limits.** Timetable without delays; one late train breaks the chain. The weekday is repeated for trips over 24 hours. An hour counts from the arrival at the station to the next departure wished for, so waiting comes on top. The connections were not looked up at the railway, but both routes hold to the minute in the finished day of 24 December 2026 (trains of 7 January 2027, trains only, 5 minutes for a change; `marathon_check.py` prints every train).

**Building works, looked up on 24 December 2026.** The line Berlin to Hanover is being rebuilt from 2 October 2026 to 11 December 2027 and long-distance trains go by Magdeburg ([Deutsche Bahn](https://lehrte-berlin.deutschebahn.com/verkehrskonzept/fernverkehr.html), read by the session of the old maps). The left route takes these trains from Potsdam to Magdeburg and on to Hanover, so **it may not hold after that**; the picture says so. For the other stretches the search found no closure in the first days of January 2027; between Hamburg and Kiel some are announced from 14 March to 27 August 2027 (search result only, not read). The 24-hour and all-16 routes in the table were not checked.

Which nights are open to walk around in was not asked.

## 56. Lines that drive too fast: stripes in the scans

**In astronomy.** An infrared telescope sweeps over the sky, and its detectors drift, so every sweep is a little too bright or too dark: the picture gets stripes. The same piece of sky is therefore swept in two directions; where sweeps cross they must agree, and from the differences each sweep's own error is found without knowing the sky. Source: Graciá-Carpio, Wetzstein and Roussel, "The JScanam Map-Maker Method Applied to Herschel/PACS Photometer Observations" ([1512.03252](https://arxiv.org/abs/1512.03252), full text).

**Here.** A line is a sweep, the ride between two neighbouring stops a piece of sky. Many lines share such rides. `destripe.py` gives every line one factor and every ride one time, in turns, until both fit. A line at 0.4 needs less than half of the time that the others need on the same roads. This closes part of the gap of idea 53, where the check before publishing did not see rides that are too fast.

**Germany, Monday to Thursday** (state of 24 December): 18,293 of 21,671 lines share enough rides. Half of them lie between 0.95 and 1.06. 80 are at 0.67 or below. Being quicker can be right (express buses), so the speed in a straight line stands beside it: **47 of the 80 do 60 km/h or more over all their rides, 26 do 80 or more.** The middle line does 26.

- **25 of the 47 belong to one company, Verkehrsgesellschaft Mecklenburg Vorpommern** (28 of its 487 lines are among the 80, these: 703, 708, 801 to 813, 816, 821, 822, 826, 830, 832, 839, 840, 846, 848, 91, 5504, 5505). Example, line 807: Brunow, Platschow, Pampin, Drefahl at 10:36, 10:37, 10:38, 10:39.
- The others: Regionalbus Ostbayern 8224, 8225, 8226, 8228, 8404, 8405, 8408, 8411; Rhein-Neckar 9839, 9852, 8944; Landsberg 8940, 8170; NVV - Faisy 242, 389; Schwäbisch Hall R55, R66N; Neckar-Donau A25; Federl 558; Calw BW1; Omnibusverkehr Franken 529.2; Augsburg AST 243.
- They look like lines on demand, whose lists have too few minutes, as in the ten lines already repaired (`countries/germany-drivable.json`); none of the 47 stands there. What the operators say: see "The list for a repair".

**Would a visitor notice?** Yes, there. First the 80 lines alone: they were slowed to the pace of the others and the homes within 40 km reached again, leaving at every full hour from 6 to 20 o'clock (middle of the 15 starts):

| From | 5 minutes or more too quick | 10 or more |
|---|---|---|
| Parchim | 19% of the residents | **17%** |
| Hagenow | 14% | 12% |
| Ludwigslust | 13% | 10% |
| Schwerin | 8% | 5% |
| Bad König (one named line) | 0% | 0% |

**Other countries.** Names worth a look, not checked: Estonia GoBus 80B (107 km/h), Finland Ihastjärven Linja 7039 (73), France ILEVIA 75F (61). In the others the named lines mostly have ordinary speeds, so they are express lines or loops, not faults. Netherlands: Transdev Flex, 500 trips, takes five times as long as the others.

**Does it find planted faults?** In Germany 2% of the ordinary lines (363) were made faster or slower:

| Rides times | 0.3 | 0.45 | 0.6 | 1.8 |
|---|---|---|---|---|
| Found | 292 | 270 | 59 | 262 |

Of the 17,834 others 3 to 5 were named. So it sees gross faults, not a line that is a third too quick.

**The list for a repair, all 21 live countries.** Comparing lines misses a fault that all lines of an area share. So a second test, `too_quick.py`: rides between stops less than 3 km apart that do more than 60 km/h together (75 outside Germany, where country roads allow more), even with a minute more. No motorway explains that. The lists are in `astro-physics/drivable/`, in the form of `countries/germany-drivable.json`, for `prep/drivable_lines.py` (trips above 60 km/h get 40 km/h in a straight line, never earlier).

| Country | New lines | Trips that change, four kinds of day |
|---|---|---|
| **Germany** | **316** | **14,576** |
| France | 6 | 240 |
| Norway | 2 | 54 |
| Finland | 5 | 16 |
| Great Britain | 4 | 6 |
| Sweden | 2 | 2 |
| The 15 others | 0 | 0 |

- **On demand?** For Ludwigslust-Parchim the operator's own words: "Abfahrtzeiten in Rufbusfahrplänen sind Richtzeiten", the time agreed with the passenger lies up to 20 minutes before or after ([conditions, 15 December 2024](https://www.vlp-lup.de/wp-content/uploads/2024/12/20241204-Ergaenzende-Befoerderungsbedingungen-und-Tarifbestimmungen-zum-Rufbus.pdf)); [line 806](https://www.vlp-lup.de/wp-content/uploads/2024/09/FPL_806_2025-11-05.pdf) is marked "RUFBUS" and prints several villages with one minute. Landsberg 8940 is on demand too ([fahrplan.guru](https://www.fahrplan.guru/linie/deutschland/bayern/landsberg-am-lech/ruf-8940)). **For most other lines it was not looked up**; pages of Stade (robot check), the Upper Palatinate, Bentheim and Saxony-Anhalt could not be read. The proof there is only that no bus can drive these times. How long a ride really takes is written nowhere that was found.
- **Left as they are:** lines on fast roads (Netherlands 903 on the harbour road, Sweden 617 on the E4, Norway 301 on the E134), 11 German lines with many rides of 5 km or more, and T11 (Bentheim) and C7 (Münster area), because the link with the Netherlands holds trips of them. No express bus was seen in the German list.
- **Dry run** on a copy: only times inside trips change, nothing gets earlier, all links fit (`checks/links_fit.py` passes). The end of a German trip comes 24 minutes later in the middle, at most 113. **3,768 trips then take over 90 minutes, the longest 179**; the general rule would split such trips, this program does not. Somebody who books a call bus is probably driven more directly, so these long ones may be too slow.
- The program stopped at trips with a wait on the way. `drivable/drivable_lines.patch` lets it use up the wait first. `country-data/germany/built/drivable-lines.json` has to be deleted before the run, else the program thinks it is done.
- **Effect with all German lines:** 10 minutes or more too quick today from Parchim for 26% of the residents within 40 km, Hagenow 16%, Ludwigslust 15%, Schwerin 12%; Neunburg vorm Wald 2%; Salzwedel, Korbach, Landsberg, Nordhorn, Stade and Bad König below 1%. So it matters in one region.

**How sure is each line? (24 December, after a question from the lead.)** The first 47 came only from comparing lines on the same stretches, on one weekday. The list adds the test of the rides between near stops and all four kinds of day; in Germany 272 of 320 named lines came in by that test alone. (320 counts four that are in today's list already.) Every trip that would change does more than 60 km/h in a straight line over its whole way. The lines are now marked in three groups:

| Germany | Lines | Such trips on the four days |
|---|---|---|
| **Impossible:** at least half of these trips, even with a minute more, do over 80 km/h in a straight line, over the whole way or between near stops; a bus may not drive faster on a country road | 98 | 4,243 |
| **On demand:** said by the operator or another source (`on_demand.json`), or by the name (AST, Ruf, Flex) | 91 | 8,708 |
| **Only suspected:** 60 to 80 km/h; a real quick country bus is not excluded | 131 | 3,369 |

- The operator of Ludwigslust-Parchim names its on-demand zones [on its list of timetables](https://www.vlp-lup.de/fahrplaene/) (link texts "Rufbuszone", read by a helper): nearly all lines from 800 to 850, 5504 and 5505. That corrects what is said above, that only few lines were confirmed.
- **The files `<country>-drivable.json` now hold the first two groups only**; the third is in `<country>-suspected.json` and should be left alone until somebody has looked. In the third group are 12 lines that are also far quicker than others on the same stretches; these are the ones to look at first.
- **Hardly anything is lost:** with the two sure groups (185 new lines, 11,608 trips) the share of residents shown 10 minutes or more too quick today, and put right, is 26% around Parchim, 16% Hagenow, 15% Ludwigslust, 11% Schwerin. Neunburg vorm Wald falls from 2% to below 1%, since its lines are only suspected.
- Other countries, sure groups: France 4 lines (124 trips), Norway 1 (4), Finland 2 (3), Great Britain 2 (3), Sweden none. The dry run passes `checks/links_fit.py` again. 3,403 German trips take over 90 minutes, the longest 164.
- Small vans may drive 100 km/h on country roads. So "impossible" is meant for a bus that keeps to the stops in its list.

**Suggestion.** This repair with the two sure groups, and `destripe.py` and `too_quick.py` once per new timetable.

**Limits.** The limits 0.67 and 1.67 and the way of averaging were set after a first run in which too many ordinary lines were named; the planted test ran on the same timetable. If all lines on a road have the same fault, nothing shows. Only Monday to Thursday, trains left out. The effect was worked out with a small search of its own, not with the engine: straight walks, 2 minutes for a change, only trips within 60 km. An attempt with the engine failed, because the prepared input at hand was older and mostly lacks these trips.

**Where the comparison breaks down.** The sky is the same for every sweep; an express bus really is quicker than the bus that stops everywhere. So a factor is a question, not a fault.

## 57. Under the Moon's shadow by train (works as a story; picture `eclipse.jpg`)

**Principle.** During a total eclipse the Moon's shadow draws a narrow path over the Earth. Whoever stands inside sees minutes of darkness; a few kilometres outside there is none, and nobody can come later.

**Meaning here.** A travel question with a deadline to the minute. On **2 August 2027**, a Monday, the path crosses the south of Spain at about 10:45. Who gets there by train on the same morning, and how long is it dark at the end?

![Picture](astro-physics/eclipse.jpg)

**Trial.** `eclipse.py` calculates the shadow from the positions of Sun and Moon (planetary tables DE421); `eclipse_trains.py` searches backwards for the last departure from every stop, there 5 minutes before the darkness, 5 minutes for a change.

| Darkness | Last departure from Madrid | Córdoba | Seville | Granada | Málaga |
|---|---|---|---|---|---|
| any | 7:20 (Málaga, 1:53) | 9:07 (Málaga) | 8:27 (Cádiz, 2:56) | 7:36 (Málaga) | is there |
| 2:30 or more | none | 8:40 | 8:27 | 7:36 | 10:13 (Benalmádena) |
| 3:00 or more | none | 7:09 | 8:27 | 7:36 | 9:53 (Fuengirola) |
| 3:30 or more | none | none | 6:37 (tram from Cádiz) | none | none |
| 4:00 or more | none | none | none | none | none |

- **40 minutes on the suburban train from Málaga along the coast give over a minute more of darkness.** That is the useful find: the closest place in the shadow is not the best one.
- Algeciras has 4:27, but no train in our data arrives there before the darkness. One has to sleep there.
- **Check of the shadow:** Ceuta 4:49 (published 4:48), Cádiz 2:56 (2:54), Málaga 1:53 (1:48), starts the same to the minute ([Instituto Geográfico Nacional](https://astronomia.ign.es/en/web/guest/eclipses-de-sol-y-luna/eclipse-total-sol-de-2-de-agosto-2027), read; its table of all municipalities did not load).

**Where it breaks down.** The trains are those of Thursday, 7 January 2027, since the timetable for August is not out. **Only Renfe is in our data**; Iryo, Ouigo, coaches and Andalusia's country buses are missing, so more is possible than the table says. Extra trains, full trains and delays are not in it either. In the USA 20 million people are estimated to have travelled for the eclipse of 2017, and 31% more people per hour were in fatal crashes in the three days around it (95% interval 15 to 49%; [Redelmeier and Staples 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10964155), read, the figures only as captions). Whoever arrives at 10:26 for a darkness at 10:48 has no margin.

**Method or inspiration.** A literal use of astronomy, a story for the map. As a switch on the page it would be used once. **Suggestion:** do it again when the timetable for August is out, then perhaps as a post with a link to the map with Málaga and Cádiz as places.

## 58. Europe's trains keep the same beat (works as a story; picture `symmetry.png`)

**Principle.** The single flashes of a pulsar drown in noise. Astronomers cut the recording into rounds and lay all rounds over each other; what repeats piles up. Idea 27 does that with one connection, here it is done with whole countries.

**Meaning here.** In a timetable that repeats every hour, trains of the two directions of a line meet at a fixed minute. If all lines of a country share that minute, changes work equally well in both directions. Planners call it the symmetry minute. The timetables should give it away by themselves.

![Picture](astro-physics/symmetry.png)

**Trial.** `symmetry.py`: for every pair of neighbouring stations, the minutes at which trains leave for the neighbour and at which they arrive from there, 6 to 20 h, only minutes kept in at least five hours. Half their sum is the mirror minute. Weekday, all 21 live countries; five have too few such pairs (under 100).

| Country | Pairs of stations | Mirror minute | Times chance |
|---|---|---|---|
| Belgium | 1,480 | 59.7 | 13.0 |
| Netherlands | 1,127 | 59.7 | 8.2 |
| Latvia | 144 | 59.9 | 8.4 |
| Slovakia | 1,402 | 59.6 | 9.2 |
| France | 2,455 | 59.5 | 10.2 |
| Sweden | 810 | 59.5 | 8.5 |
| Luxembourg | 180 | 59.5 | 7.6 |
| South Tyrol and Trentino | 193 | 59.4 | 10.5 |
| Finland | 182 | 59.3 | 6.2 |
| Czechia | 4,138 | 59.0 | 6.9 |
| Denmark | 869 | 59.0 | 5.2 |
| Norway | 411 | 59.0 | 5.6 |
| **Germany** | 12,078 | **58.9** | 8.9 |
| Ireland, Spain, Great Britain | 166, 1,284, 4,841 | none that stands out | 3.3, 2.6, 1.8 |

- **Control:** with stations paired at random the highest value is at most 2.2 times chance.
- **Check against what is known:** [Wikipedia](https://de.wikipedia.org/wiki/Symmetrieminute) (read by a helper) names 58½ for most railways of Central Europe, the full hour for the Netherlands since 2007 and for Belgium, and the German minute for Czechia. Found: 58.9, 59.7, 59.7 and 59.0, so within half a minute. It says nothing about France, Sweden, Denmark, Norway or Finland.
- The minute repeats after half an hour, so 29 and 59 cannot be told apart. The Netherlands and Latvia also peak at the quarter hours, as many trains there run every half hour.

**Where it breaks down.** Public times are rounded to minutes and small stations often show arrival and departure as one, which shifts the result by up to half a minute. The day is one weekday of January 2027. That neighbours share a beat does not say that anybody agreed on it: planners who like departures at the full hour arrive at it by themselves.

**What it explains on our map.** Why "from the places" and "to the places" look so alike in most countries. Not calculated how much weaker that is in Great Britain and Spain.

**Method or inspiration.** A literal method. **Suggestion:** a picture for a post; nothing for the page. Before that, somebody should ask whether railway people know it already; for Central Europe they do.

**Seen on the way, all done before by others or by me** (looked up before building): when a place "sets", meaning the last way home (`fair-division.md`, 13); buses that miss a train by a minute (`planned-changes.md`); travel times to hear (`medical-imaging.md`, 5k, and 38 here) and to touch (`medical-imaging.md`, `touch_map.py`). For the model to touch, a test with five blind and partially sighted people gives two hints: mark north by a small knob, and do not print Braille but stick it on; about 15 cm was a good size for two hands ([Lewis and others 2026](https://arxiv.org/abs/2611.41709), read in full).

## 59. Where the trains wait for each other (works as a picture; `conjunction.jpg`)

**Principle.** Planets move at their own speeds and are mostly spread over the sky. In a conjunction several stand close together for a short time.

**Meaning here.** The best station for changing is one where the trains of all directions stand at the same time. Idea 58 found the common beat of whole countries; this asks where it reaches the passengers.

![Map](astro-physics/conjunction.jpg)

**Trial.** `conjunction.py`: for every arrival and every other direction, the wait until the next train that can be caught, 6 to 20 h, change time included (5 minutes, 7 or 8 at large stations). Compared with the wait if one arrived at any minute of the day. Only real changes count: fewer than a third of the trains go on by themselves, and the way does not lead back. Germany: 704 stations.

| Station | Average wait | By chance | Changes within 15 minutes |
|---|---|---|---|
| Herzberg am Harz | 8 min | 34 | 98% |
| **Husum** | **9 min** | **34** | **95%** |
| Güstrow | 11 min | 35 | 90% |
| Fröttstädt | 12 min | 34 | 89% |
| Bergen (Rügen) | 13 min | 37 | 96% |
| Hanover main station | 46 min | 47 | 18% |
| Cologne main station | 37 min | 37 | 22% |

**Looked at by hand, Husum, every hour:** trains come in from Jübek at :25, Witzwort :24, Friedrichstadt :28 and Bredstedt :29, and go out to Bredstedt at :30, Friedrichstadt :31, Jübek :35 and Witzwort :36.

- **At the typical station changes are only 7% shorter than by chance;** at 29% of the stations they are no shorter at all.
- **Big stations are no better than chance:** too many lines to stand there together. They help by the number of trains, not by agreement.
- **Great Britain, without a common beat (idea 58), is no worse:** the middle station has 0.93 of the wait by chance, Germany 0.94 with border stations, Czechia, the Netherlands and Slovakia 0.94, Belgium, Denmark and France 0.92. So a shared minute alone brings little; it takes stations where all lines arrive just before it.

**Where it breaks down.** Every pair of directions counts the same, also those hardly anybody uses; that makes large stations look worse than they are for most travellers. A direction is the next stop, so two lines to different stops may lead to the same city. No delays: a change of 5 minutes in Husum is also easily missed. "Large" was set by the number of trains, not by the map's own list. One weekday.

**Building works, looked up on 24 December 2026.**

- **Güstrow:** diversions past the station are announced from 5 January, but in the evening from 21:00 ([ODEG](https://www.odeg.de/linien-fahrplaene/fahrplanabweichungen), read by a helper), outside the hours counted. **From 6 February to 9 July 2027 the line Rostock to Neustrelitz is closed** ([Ostseebote](https://ostseebote.de/ostseeurlaub-2027-monatelange-bahnsperrungen-erschweren-die-anreise-nach-ruegen-und-rostock/), read by the same helper), so Güstrow's figure does not hold then; Bergen's connections suffer from 3 April to 14 May.
- **Hanover** is touched by the rebuilding of the line to Berlin until December 2027 (section 55). Its figure is no picture of a normal year.
- Husum, Herzberg, Korbach, Fröttstädt: searches found no closure for early January 2027. That is "not found", not "none"; Husum had works in November and December 2026. Wittenberge was not found either; Osterburken and Mehltheuer were not looked up.
- **All directions have trains in the timetable** at the nine named stations, and on Friday the waits are the same within 2 minutes.
- Only timetables of the countries already on the map are used, nothing downloaded for this.

For a post the safest examples are Husum and Herzberg.

**For the map.** Nothing to build: its travel times contain all this already. **Suggestion:** a picture for a post, perhaps together with 58. A search found no list of such stations in Germany to compare with.

## 60. Fine colours for a far city (promising; picture, not built)

**Principle.** A picture of a galaxy holds a core a thousand times brighter than its outer arms. On one fixed scale the arms drown in black, so astronomers choose the scale to fit what they want to see ([Infante-Sainz and Akhlaghi 2024](https://arxiv.org/abs/2401.03814), read in full: colour for the bright part, a second scale in grey for the faint one).

**Meaning here.** Our colours have fixed borders: 15, 30, 40, 50, 60, 90 minutes, 2, 3, 4, 5, 6, 8 hours. Near home they are fine. Far away one step is an hour or more, and a whole city falls into it. But "where in that city should we meet, where should the hotel be?" is asked about far cities.

![Above today's colours, below steps fitted to the view](astro-physics/view_colours.jpg)

**Trial.** The live page's own times for one place and one view (`view_colours.js`), painted twice (`view_colours.py`). Fitted: seven equal steps of 5, 10, 15, 20, 30 or 60 minutes, from the quickest 2% of the tiles in view.

| From, looking at | Share of the largest colour today | Fitted | Length of a step |
|---|---|---|---|
| Berlin, Cologne | **98%** | 20% | 10 min |
| Cologne, Stuttgart | 90% | 24% | 10 min |
| Frankfurt, Freiburg | 84% | 32% | 15 min |
| Göttingen, Dresden | 78% | 23% | 15 min |
| Munich, Hamburg | 65% | 24% | 15 min |
| Frankfurt, Munich | 61% | 23% | 15 min |
| Hamburg, Leipzig | 60% | 23% | 15 min |
| Berlin, Usedom | 51% | 29% | 30 min |
| Berlin, Berlin | 37% | 21% | 10 min |

- **Far cities gain most:** around Cologne the centre and the line towards Bonn and Siegburg stand out, today it is one lilac field.
- **In one's own city nothing is gained;** today's picture of Berlin is even better, because it has more steps close by.

**Where it breaks down.** An astronomer looks at one picture; our visitors compare. **The same colour would mean different times in different views,** and a slow city would look as good as a quick one. So, if at all:

- only as a switch ("Fine colours for this view"), never by itself;
- in other colours than today's, as in the picture, with the minutes in the legend;
- the steps stay while the map is moved, until one asks again; otherwise the colours would swim.

**Not tested:** several places at once, which is the main use; how it looks on a phone; whether people read the changed legend. The colours below were not checked for colour-blind people here, though the scale is modelled on one made for that. A gentler way without a second scale: tapping a tile already gives the exact minutes.

**Is it not answered by tapping two spots?** (asked by the lead) Half. A tap gives the exact minutes, so two hotels one already knows are compared at once, and better than by any colour. It does not show *where* to tap: which quarters are quick remains invisible in a field of one colour. For that there is a way that leaves the colours alone: **the minutes written at the quickest spots (idea 16, trial ready)**.

**Known before (corrected on 24 December):** I first wrote here that no other note has this. Wrong: `living-navigation.md`, section 38, has colours counted from the view, with a button that holds them, measured for groups of places. This section only adds single places far away.

**Verdict.** The gap is real, but the owner has decided that the colour scale stays (passed on by the lead on 24 December), so this is not built. Idea 16 is the better first step; a second scale would be the owner's decision.

## 61. How the towns hang together (works as a picture; one gap found)

**Principle.** Galaxies form threads and knots around empty regions. To draw this web without choosing anything by hand, one joins all galaxies by the shortest set of links that leaves none out: sort all possible links, take the shortest, leave out any that would close a loop ([Naidoo and others 2019](https://arxiv.org/abs/1907.00989); read: introduction, method, reasons and discussion, not the parameter tests). It shows patterns that average distances between pairs miss. The same tree sorts collisions in particle physics, the paper says.

**Meaning here.** Towns instead of galaxies, minutes instead of light years. The tree is what one would keep if every town were left with just enough links to reach all others.

![The web](astro-physics/web.jpg)

**Trial.** 1,385 German towns from the background map (suburbs within 25 km of a large city are not in that list), up to three stops each; average of both directions, setting out every 10 minutes from 6 to 22 h, waiting included (`web.py`, `web.c`; 20 minutes on four cores).

| Links of up to | Largest connected group | Groups |
|---|---|---|
| 30 min | 16 towns | 1,208 |
| 45 min | 54 | 771 |
| 50 min | 260 | 626 |
| 60 min | **860** | 421 |
| 90 min | 1,134 | 244 |

- **Between 45 and 60 minutes the country falls into place:** first Frankfurt with Cologne (47), Nuremberg with Munich (48), Frankfurt with Hamburg (48), then north and west with Bavaria (53).
- **Last comes the area from Berlin to Leipzig, Erfurt and the Harz** (58 minutes, 217 towns with 572). The seam lies close to the former border but not on it: Goslar and Helmstedt hang on the eastern side. That trips across that border take longer was found before (`living-navigation.md`, 35; `hidden-borders.md`); this is no second proof, since the towns also lie further apart there.
- **The long blue links are mostly evenings, not distance:** 237 towns have no other town within 90 minutes on average. In many of them the last bus leaves in the afternoon, and who sets out at 19 h counts the night.

**By the way: towns that hang by a thread are a check of the timetables.** `web_gaps.py` lists towns with under 60 bus calls a day and no train: 18. Kellinghusen was known (the session for genetics, lines on the open map).

- **Bad Marienberg (Westerwald) is a gap, now confirmed:** one bus call on a weekday in our data. The timetable book for 2026 of the local transport association has lines 449, 464, 483 and 957 there ([483](https://www.vrminfo.de/fileadmin/data/pdf/fahrplanbuecher/2026/483.pdf); search excerpts, the tables were not counted).
- Werlte (21) lies in the Emsland, where gaps are known. Rennerod (56) is on the same lines as Bad Marienberg and probably lacks buses, too.
- The others (Aub, Fladungen, Penkun, Arnstein in the Harz foreland and more) are small places where few buses may simply be true. Not looked up.

**Where it breaks down.** A tree has no loops, so it hides that one can go round; Berlin to Hanover is not in it, because smaller towns in between are nearer. One missing bus line moves a link. A town's stop is not its centre: Papenburg's station lies just over 2 km from the centre and was not used, so its link (7 hours) is wrong. Building works of January 2027 are in it, also the closed line from Berlin to Hanover.

**Known before?** The way of joining places as the limit grows is used for road networks ([Australia 2024](https://arxiv.org/abs/2408.09054), abstract only). With door-to-door times by bus and train I found nothing, after one search.

**Verdict.** A picture for a post. Nothing for the page. The list of thin towns went to the session for timetables.

## 62. Is every timetable on the right clock? (works; one error found)

**Principle.** Radio telescopes on different continents record the same source, each by its own clock. A computer slides one recording along the other until they match; where the match peaks lies the difference in arrival time, and after the known parts are taken off, the clock error ([Negusini and others 2026](https://arxiv.org/abs/2603.23078), who compare clocks in Italy and Korea this way; parts on method and matching read).

**Meaning here.** All files are put on the German clock. A file, or part of one, read in the wrong zone is off by a whole hour and looks normal: every trip is as long as it should be. But many trains and coaches stand in two countries' files. They are the shared source.

**Trial 1, stops** (`fringe.py`, seconds to minutes, weekday). Arrivals at places both files serve, slid over each other by -90 to +90 minutes.

- **Trains: every pair with plenty of shared trains peaks at 0**, among them Belgium, Czechia, Denmark, France, Germany, Luxembourg, the Netherlands, Norway, Slovakia, Slovenia, Spain and Sweden.
- **Coaches Germany and Britain peak at +60 minutes.** Hourly buses can fake such a peak, so:

**Trial 2, whole trips** (`fringe_twins.py`). Trips of both files that share three places or more over 60 km, always the same minutes apart.

| | Coaches in both files | Britain's file minus Germany's |
|---|---|---|
| **from** London | 3 | 0 minutes |
| **to** London | 5 | **60 minutes** |

Example Hamburg to London: 12:55 in Germany's file, 13:55 in Britain's, and one hour apart at Bremen (14:40, 15:40), Dortmund, Essen, Düsseldorf, Brussels, Lille and the tunnel.

**Which one is right?** Very probably Germany's.
- Coaches from London agree in both files, and coaches between Germany and Sweden agree with Sweden's file. Only this one group is off.
- A ticket seller's page shows 12:55 from Hamburg (search excerpt; [Omio](https://www.omio.co.uk/coaches/hamburg/london)). The page of [Munich's bus station](https://www.muenchen-zob.de/en/carriers/1/connections/N380) has another timetable today (10:35) and decides nothing.
- The likely cause: the source gives the start in local time of the first stop, and it is read as British time. Not checked in the source.

**Effect.** All 17 coaches a day (22 on Sundays) that start on the Continent and end in London, at every stop. The ride is as long as before; waiting and changes are wrong, and arrivals in London are an hour too late. Few visitors will notice. **Repair:** one hour less for these trips. The country's note knows the coaches that agree (`countries/great-britain.md`, "Joining with France"), and all those named there start in London, which is why this did not show.

**Trial 3, countries without shared trips** (`clocks.py`). By when 2, 10 and 25 percent of the day's trips have set out. This cannot find one hour: the Netherlands start 40 minutes later than the middle, Czechia an hour earlier, both rightly. So **the clocks of Lithuania, Cyprus, Iceland, Romania and of Britain's and Ireland's own trains are not confirmed here**; Finland and Estonia/Latvia only by a few dozen buses.

**Where it breaks down.** Radio signals are noise that never repeats; timetables repeat every hour, so an hour is the worst shift to look for at a single stop. Only the whole trip decides.

**Looked up before:** other notes compare trips between editions or countries to find copies; none slides them to test the clock.

**Verdict.** A check worth running when a country on another clock is added, and an error for the timetables session to repair.

## 63. The map on paper (a fault of today's page, repair ready)

**Principle.** An astronomer sends a finding chart along to the telescope, and it has to explain itself. The European Southern Observatory asks for a drawn scale with its length written beside it, a clearly marked target, and for some instruments dark objects on a light ground ([rules for one instrument](https://www.eso.org/sci/observing/phase2/SMGuidelines/FindingCharts.ESPRESSO.html), search excerpt).

**Here.** What does somebody get who presses "Print" on our page, or "Save as PDF"? Tried on a copy of the live page with Frankfurt as the place, laptop and phone size, A4 upright and sideways (`print.js`):

![Printed today and with the trial](astro-physics/print.jpg)

**Today the map is missing.** On all four sheets there are the menu, a legend without its colours, and white where the map should be. The reason is known from other maps: the graphics processor throws the picture away once it is on the screen, and a printer then finds nothing (reports for [Firefox](https://bugzilla.mozilla.org/show_bug.cgi?id=976173) and [WebKit](https://bugs.webkit.org/show_bug.cgi?id=95140), search excerpts). Keeping every picture would cure it, but the map software leaves that off for speed.

**Repair** (`trials/printing/printing.patch`, made for c5d0fa03; one new file of 48 lines and some style). When the browser says that printing begins, the map is drawn once more and copied in the same moment. The sheet then holds:
- which way, which days, which places, numbered as on the map;
- the map with its places and a scale (the page hides its own scale on phones);
- the legend in colour, also when the browser's "background graphics" is off, and undimmed in the dark version;
- the tapped spot with its times, if a card is open;
- the date, the address of the page and the credits;
- **if the calculation is still going on, a line that says so.** Paper cannot finish later.

Upright the words stand below the map, sideways beside it.

**Checked** in Chromium (`checks/site/printing_check.js` in the patch): laptop and phone size, 1 and 49 places, upright and sideways, with and without an open card: always one sheet with the whole map. Afterwards the page is as before: same picture (up to 20 points of text smoothing allowed, one seen), same view, nothing stored, a tap opens the card.

**What the check caught.** My first version changed the page: the map took the size of the paper for a new window and loaded other tiles; on the phone "all (up to 12 h)" became "up to 18 h". Now the map keeps its size while printing.

**Not checked:** Firefox, Safari (neither is on this machine), a real printer, a phone's own print function. The map comes out as sharp as the screen, not sharper.

**Would a visitor notice it, and miss it?** Few print, but whoever does gets a useless sheet today: for a school lesson, a housing talk, a club choosing where to meet. It costs nothing for all others: no button, no word on the page, no work until somebody prints.

**Looked up before:** no other note mentions printing. My idea 19, "Save as picture", makes a picture to share and needs a button; this needs none.

**Verdict.** A repair for the page; handed to the session that builds the interface on 24 December.

## 64. First light: trying the page as visitors use it (three faults, repair ready)

**Principle.** Before a new telescope observes, it is commissioned: everything is tried in a fixed order under the conditions of real nights, not only on the test bench. (General knowledge; no source read for this.)

**Here.** Printing (63) was a fault nobody had seen because nobody had tried. So: what else do ordinary visitors do that no check of ours covers? (`first_light.js`, page of c5d0fa03, simulated devices in Chromium.)

| Tried | Result |
|---|---|
| **Opening on an iPhone held sideways** | **Fault.** The page knows a phone by a width of up to 700 points; sideways it is 844. It then takes a laptop's limits: 200 MB instead of 8 for whole results, 40 searches in memory instead of 6, three helpers instead of two. Android phones that report 4 GB or less are not affected, iPhones report nothing |
| **Phone sideways, card open** | **Fault.** The menu has 22 pixels of height left to scroll in; on the smallest phones the card lies over the legend |
| **High contrast (Windows)** | **Fault.** The system removes all background colours: the legend shows 1 colour instead of 16, and which direction and day are chosen cannot be seen |
| Page translated by the browser (imitated: every text exchanged, new ones too) | works; day, card, legend and status go on |
| Back button and forward again | works; the places are there again |

![Today and with the repair](astro-physics/first_light.jpg)

**Repair** (`trials/first-light/first-light.patch`, goes on top of the printing patch; style and one line in `main.js`). It covers the second and third fault; the first belongs to the session that keeps the phone's memory rules, see below:
- sideways the left side scrolls as one and returns to its top when a tile is tapped; the legend is shorter;
- on the smallest phones the card stands beside the legend;
- in high contrast the legend, the swatches and the slider keep their colours, and what is chosen takes the system's colour.

**The phone rule (suggestion).** Ask for the shorter side of the screen instead of the width of the window: a touch screen whose `Math.min(screen.width, screen.height)` is at most 700. Tried on five simulated devices, each upright and turned (`phone_rule.js`): phones and a small tablet count as phones both ways, an iPad mini and a laptop never. The width rule of today changes its answer for the phones and the small tablet. The rule stands twice in the code (`regionmap.js`, `calculations.js`; `storage.js` uses the second) and should stand once.

**Checked:** the earlier version of the repair, a limit on the height, gave an iPhone sideways the phone's limits and left iPhone upright, iPad, laptop and a low laptop window as they were; the rule by the shorter side was tried by itself, not in the page. Legend 16 colours, light and dark. The printing check still passes.

**Not checked:** a real iPhone (whether it ran out of memory sideways is a guess, not seen), real Windows, the site's full check. A phone turned after opening keeps the limits it started with; that is right for one opened upright.

**Would a visitor notice it, and miss it?** Sideways: yes, whoever turns the phone. High contrast: few, but for them the map is not readable without its legend.

**Looked up before:** enlarged text was tested by the session for reading maps (`research/large-text.md`); none of the five points above.

**Verdict.** A repair, for the session that builds the interface.

## 65. The epoch: for which day does the map hold? (a pattern found, one line suggested)

**Principle.** Stars move, so every catalogue states its epoch, the date for which its positions hold; whoever observes on another date has to convert. (General knowledge; no source read for this.)

**Here.** The map holds for a normal week. The dates stand far down in the text on sources; nothing near the map speaks of holidays. Somebody who opens it on Christmas Day and wants to leave sees "Mon-Thu".

**Trial** (`holiday.py`, `holiday_hours.py`; Germany's timetable of gtfs.de, file of 19 December 2026. Data: DELFI e.V., provided by gtfs.de, CC BY 4.0). Every trip of a holiday was compared with a normal day of each kind (14 to 17 January). Trips in common, buses / trains:

| Day | Mon-Thu | Saturday | Sunday | Runs like |
|---|---|---|---|---|
| Thu 24 December | 10 / 58% | **49 / 73%** | 10 / 65% | Saturday, in part |
| Fri 25 December | 4 / 51% | 11 / 72% | **70 / 80%** | Sunday |
| Sat 26 December | 4 / 52% | 12 / 76% | **72 / 84%** | Sunday |
| *Sun 27 December, for comparison* | 4 / 54% | 11 / 76% | 74 / 88% | an ordinary Sunday |
| Thu 31 December | 11 / 61% | **52 / 74%** | 11 / 65% | Saturday, in part |
| Fri 1 January | 5 / 52% | 13 / 73% | **80 / 81%** | Sunday |
| Wed 6 January (holiday in three states) | **59 / 78%** | 11 / 61% | 24 / 61% | mixed |

**When does it end on Christmas Eve?** Trips that set out in the hour, compared with a normal Saturday:

| Hour | Buses 24 Dec | Buses 31 Dec | Trams and city rail 24 Dec | Trains 24 Dec |
|---|---|---|---|---|
| 12:00 | 107% | 108% | 98% | 99% |
| 15:00 | 102% | 104% | 89% | 99% |
| 17:00 | 80% | 96% | 79% | 96% |
| 18:00 | 69% | 94% | 75% | 92% |
| 20:00 | 67% | 90% | 75% | 86% |
| 23:00 | 66% | 68% | 84% | 89% |

So nothing stops altogether: in the evening of the 24th about every third bus is missing, of the trains about every tenth.

**Would a visitor notice it, and miss it?** Whoever looks for a home or a meeting place: no, the normal week is right for them. Whoever wants to leave today: on most tiles hardly. According to `ideas/perception.md` Sunday takes 2 to 5 minutes longer in the middle up to two hours away, and over 30 minutes longer for 4% or fewer. For those few it matters.

**Suggestion, for the owner.** Only on such days one line under the days of the week: "Today is a holiday: buses and trains run as on a Sunday." On 24 and 31 December: "Today runs like a Saturday, with fewer trips from the afternoon on." Nothing is chosen for the visitor and no button moves. The dates can be calculated on the device (fixed days and Easter), so there is no list to keep up.

**Where it breaks down.**
- Only Germany was counted, and only these days; Easter and the other holidays are assumed to be alike.
- Other countries differ. Britain runs hardly any trains on 25 December (general knowledge, not checked in our data), so the line must depend on the country.
- Holidays of single states need the state.
- "In common" counts trips with the same number in the file; where a company files the same trip anew it counts as different. An ordinary Sunday therefore reaches only 74%, not 100%.
- Late changes of the railway are not in it.

**Verdict.** Small and cheap; useful on about ten days a year. Not built.

## 66. The mirror test: is the way back as long as the way there? (passed; four stops worth a look)

**Principle.** A null test compares two things whose difference has to be zero; whatever is left over is an error or a discovery, and nobody has to know beforehand which error to look for. Two points from [Bayer and Spergel 2026](https://arxiv.org/abs/2610.40167) (main text read in large parts): averages hide errors that come and go, so keep every single measurement; and a symmetry can be the reference. They turn the motions of stars towards and away from the centre of the Milky Way round and see where the picture no longer fits.

**Here.** The project already compares both directions of its own calculation (`checks/symmetry.mjs`). The timetables themselves were not mirrored yet: idea 56 looks for rides that are too quick, idea 31 counts the trips there and back.

**Trial** (`mirror.py`, `mirror_slow.py`; Monday to Thursday, 22 countries, only the files already in the project). For all neighbouring stops with at least 4 rides each way: the middle time there against the middle time back.

| Country, trains | Pairs | Same to half a minute | 5 minutes or more apart |
|---|---|---|---|
| Germany | 6,999 | 52% | 46 |
| Great Britain | 3,365 | 48% | 35 |
| France | 3,188 | 55% | 23 |
| Czechia | 2,856 | 50% | 1 |
| Spain | 1,434 | 49% | 56 |
| Netherlands | 575 | 56% | 1 |

The largest differences among the trains look like real ones: rack railways up and down (Brocken, Wendelstein, Zugspitze), and reserve before a large station (Alicante, Zaragoza, Gothenburg). They were judged by their names and distances, not looked up one by one.

**Buses that crawl one way only.** Up to 2.5 km, back in at most 5 minutes, there at least 8 minutes longer: 1,240 of Germany's 848,342 trips, 1,286 of France's 324,233, 740 of Great Britain's 435,058, 643 of Norway's 73,815, 509 of Sweden's 130,445. In a third to a half of them in several countries it is the trip's last ride, where a reserve is usual.

**Where it comes together:**

| From, to | Rides a day | There | Back |
|---|---|---|---|
| Skellefteå, hospital to centre (0.4 km) | 94 of 147 | 12 to 13 min | under 1 |
| Tours, Joué H. de Ville to Debrou (0.8 km) | 71 of 71 | 20 | 1 |
| Amsterdam, Leidseplein to Elandsgracht (0.7 km) | 52 much slower than the rest | 11 | 2 |
| Remscheid, Hütz to Hölterfeld (0.4 km) | 40 of 40 | 10 | under 1 |

My reading: the bus waits at the main stop, and the file counts the wait as driving. Then whoever gets off there arrives 10 minutes too late on our map. In Joué it may be building work. **Neither was checked with the operators.** Salzwedel's call buses have 30 minutes for 200 metres; there the minutes are only a frame.

**Would a visitor notice it, and miss it?** Hardly: these stops lie a few minutes' walk apart, and only those who ride on to exactly that stop are concerned.

**Where it breaks down.** Hills, one-way streets and loops make real differences. A fault that is the same in both directions stays unseen. Pairs with fewer than 4 rides each way are left out.

**Verdict.** No repair needed; good news about the timetables. As a check before publishing it would take under a minute per country, but idea 56 finds more that matters.

## 67. Farther, but sooner: a known city beside an unknown spot (promising; picture, not built)

![The card today, and with the line](astro-physics/farther_sooner.jpg)

**Principle.** Planetariums and schools explain distances nobody can imagine by ones people know, with models to walk along ([Thousand-Yard Model](https://noirlab.edu/public/products/educational-programs/eduprog032), search excerpt). Outside astronomy the effect has been measured: a sentence such as "about the size of Texas" beside a number substantially improved what people remembered, estimated and noticed as wrong, in three experiments with over 3,200 people ([Barrio, Goldstein and Hofman 2016](https://microsoft.com/en-us/research/?p=215388)); a later study found an effect that still held after six weeks ([Riederer, Hofman and Goldstein 2018](https://www.microsoft.com/en-us/research/?p=594019)). Both abstracts and search excerpts only. Searches in Japanese and Russian found models, but no measurements.

**Here.** "2 h 31" says little to somebody who does not know the area. "Mannheim, 3 times as far away, is quicker to reach" says at once that this is an awkward spot.

**Not a new idea.** The session on games and film had it a day earlier (`ideas/games-film.md`, section 14, "Farther, but quicker"): as a guessing question between two cities, and in a smaller form as one line under a chosen place. I found that only after writing this section. New here are the comparison with the tapped spot itself instead of a second city, the count of how often it would appear for homes, and the picture of the card.

**What is different from the first attempt.** "About as long as to Fulda" had been dropped here and in `ideas/living-navigation.md` (section 6), because a well-known town with the same time is rarely there under 2 hours. This line needs no equal time, only a city that is much farther and still quicker.

**Trial** (`farther_sooner.js`, `farther_sooner.py`; page of c5d0fa03, Monday to Thursday, usual hours). 1,500 homes drawn by residents, 5 to 100 km from the place; 38 well-known cities in and around Germany, of which 32 or 33 had a time. How often is one of them at least twice as far away and at least 3 minutes quicker?

| From | under 1 h | 1 to 1½ h | 1½ to 2 h | 2 to 3 h | over 3 h |
|---|---|---|---|---|---|
| Frankfurt | 5% | 28% | 49% | 61% | 100% |
| Göttingen | 0% | 40% | 28% | 75% | 100% |
| Bamberg | 0% | 6% | 51% | 85% | 100% |
| Hamburg | 0% | 0% | 32% | 48% | 100% |
| Freiburg | 0% | 0% | 24% | 79% | 100% |
| Passau | 0% | 0% | 0% | 0% | 97% |

Examples: from Frankfurt 50 km take 122 minutes, Cologne (153 km) 94. From Hamburg 38 km take 123 minutes, Hanover (132 km) 101.

**So it speaks where a time surprises** and is silent where homes are usually chosen, close by and quick to reach.

**In the page.** The times are there already once the city has been calculated, and so is a list of cities (`web/cities.json`). The city should be the best known, not the farthest; at least twice as far; the line only when both times are final. With several places it would have to compare averages, which I did not try.

**Would a visitor notice it, and miss it?** Notice yes, I think: it is a sentence to tell others. Miss it: no.

**Where it breaks down.**
- The time to a city is the time to its middle, near the main station; the other one goes to somebody's home. That is unfair to the home, though it is what the traveller lives through.
- Whoever does not know Mannheim learns nothing. Abroad the list needs that country's cities.
- One more line on a card for which many lines have been proposed. It could take the place of another one, not stand beside all.
- The six places are all in Germany. Nobody has read the sentence yet; the studies are about numbers in the news, not about maps.

**Verdict.** A suggestion for the owner: it serves the feeling, not the exact time.

## 68. How deep does your home sit? (works as a picture and a rule of thumb; nothing to build)

![Extra minutes of homes around Göttingen and Frankfurt](astro-physics/well.png)

**Principle.** A rocket must first climb out of the planet's gravity well. That costs the same whether it then flies to Mars or to Jupiter, so one number describes the well. (Textbook knowledge; the search for teaching studies gave nothing to use.)

**Here.** Somebody choosing a home does not know yet where they will travel in ten years. Is there one number for all far trips, "from here everything takes 40 minutes longer than from the main station"?

**Trial** (`well.js`, `well.py`; page of c5d0fa03, Monday to Thursday, usual hours). Times from 12 large German cities to all homes within 30 km of six main stations, 1,781 to 3,933 tiles each. Cities nearer than 100 km are left out. The extra is the time to the home minus the time to the main station.

| Around | extra, middle resident | 10% / 90% of residents | one far city, guessed from the others: within 10 min | the same, guessed as "time to the main station + time from there to the home" |
|---|---|---|---|---|
| Frankfurt | 48 min | 22 / 73 | 80% | 81% |
| Erfurt | 53 | 15 / 118 | 74% | 73% |
| Göttingen | 66 | 21 / 112 | 68% | 64% |
| Regensburg | 57 | 20 / 123 | 67% | 56% |
| Bamberg | 64 | 27 / 131 | 55% | 49% |
| Kassel | 39 | 5 / 80 | 76% | 41% |

- **One number mostly holds.** Under 30 minutes extra it is right within 10 minutes for 91 to 100%, over an hour only for 45 to 66%: out there it depends on the direction and on which connection just fits.
- **Kilometres tell only half of it** (18% of the differences around Bamberg, 46 to 55% elsewhere). Among homes 8 to 14 km out, a tenth has under 33 to 46 minutes extra and a tenth over 56 to 117, except around Kassel (28 and 68).
- **The number needs no new calculation.** It is roughly the time between the main station and the home. The page shows that when the main station is entered as a place.
- **Kassel is the exception that explains the rule:** many long-distance trains call at Wilhelmshöhe, not at the main station. Measured from Wilhelmshöhe the differences are steadier (80% of residents within 15 minutes of each other, 29 from the main station). The station has to be the one where the far trains stop.

**What a visitor gets.** One sentence, for the help or for a post: "You don't know yet where you will travel? Enter the main station. What the map shows then is roughly what your home adds to every far trip."

**Would a visitor notice it, and miss it?** The sentence helps people looking for a home. Nobody would miss it, and a switch of its own would show almost the same map as the main station does.

**What others have.** The technical side is known here: near neighbours share the far field (1), and every home hangs on one station (`ideas/earth-weather.md`, 26). "Enter the main station" is advice in `ideas/living-navigation.md` too (49 and 57), for getting to know a region. New are the reason for far trips, the check and the picture.

**Where it breaks down.** Only trips towards the home, by day, six cities in Germany. Homes near another good station, such as Hanau or Darmstadt, do not go through the main station at all; the number still holds on average. A rocket pays for speed, a traveller for walking and waiting: only the picture is borrowed.

## 69. The bus that comes on Tuesdays (passed, nothing to repair)

**Principle.** Particle physicists look for decays that happen once in billions of times: what is rare is lost in an average or in too small a sample. (General knowledge of the field, no source read for it.)

**Here.** The map uses one day for Monday to Thursday. A village whose bus comes only on Tuesdays and Fridays would be cut off if that day is a Thursday, or look well served if it is a Tuesday. How many such villages are there?

**Trial** (`rare.py`, `rare_places.py`; Germany's timetable of 24 December, the week of 11 to 17 January 2027, the last full week in the file). For each square of 500 m with a stop: on how many days from Monday to Friday does anything leave within about 1 km?

| Days with a departure | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|
| squares | 179,580 | 30 | 146 | 21 | 37 | 103 |

- **99.8% have something on all five days.** One day for Monday to Thursday is safe in this respect. It fits the count in `TECHNICAL-NOTES.md`, by which 99% of the trips are the same.
- **140 of the 146 with three days are Wednesday to Friday**, most of the examples in northern Hesse. That looks like school holidays ending on the Tuesday, not like a timetable; not checked.
- **Real rare buses, as far as the file tells:** Poratz in the Uckermark (line 515) and the camp site at Zaue (519) on Tuesday and Friday, Godau in Holstein (362) on Monday and Thursday, Mollnitz (947) on Tuesday and Thursday. None was checked with the operator.
- Of the 37 with a single day, 24 have it on Friday and also at the weekend: mostly night buses, shared taxis and the winter ICE to Tyrol, all outside the question.

**Would a visitor notice it, and miss it?** Only the people of Poratz.

**Where it breaks down.** One week only. The test asks whether anything leaves, not how often: a village with one school bus a day passes. On-demand services that are not in the file do not count. Germany only; on Nordic islands ferries that sail on some days only are more common ( `ideas/medical-imaging.md`, "Places cut off because the day is a Wednesday").

Timetable data: DELFI e.V., provided by gtfs.de, CC BY 4.0.

## 70. A paper ring around you (works as a sheet; a suggestion for a stand, a present or a post)

![The sheet for Göttingen](astro-physics/ring.jpg)

**Principle.** Flat star maps confuse learners: overhead becomes the middle of a sheet. A physicist in Brazil prints the sky on three sheets of paper that are glued to a dome and looked at from inside, so that every star stands in its real direction ([Bessa 2025](https://arxiv.org/abs/2508.21195), full text). It costs about 15 US cents. In the first workshops with pupils, teachers and the public, all were proud of their dome and curious about what it showed; understanding was not measured.

**Here.** One A4 sheet with two strips becomes a ring of about 17 cm. The print is inside. Turn N to the north, look over the near edge: there is Hanover, low, an hour away; Berlin stands high in the north-east. **The higher a city, the longer the trip.** Nobody has to know a map for this, only point.

**Trial** (`ring.py`). Times of the page (c5d0fa03, from door to door, average by day, Monday to Thursday), directions from the coordinates. Sheets for [Göttingen](astro-physics/ring_goettingen.pdf) with 58 cities and [Frankfurt](astro-physics/ring_frankfurt.pdf) with 77, up to 6 hours. The seams lie in the north-west and south-east, so that north is whole.

- What the ring shows at once: from Frankfurt, Cologne in the north-west is as low as Heidelberg in the south, and Brussels lies below Berlin.
- One sheet per place; a program can make it for any place within the map.

**What others have.** Idea 37 has the same two directions, on a flat picture in the page with all tiles in colour. The session on medical imaging has a printed relief (its section 5m), which needs a 3D printer and shows the map from above. New is standing in the middle, with scissors and a printer.

**Would a visitor notice it, and miss it?** At a stand, on a desk or as a farewell present: yes, I think. On the page nobody would miss it.

**Where it breaks down.**
- Not printed, cut or glued yet; the size is calculated.
- Names are left out where they would overlap, so the Ruhr area has gaps. English city names only.
- A star stands where it stands; a train to the north may leave to the south. The ring shows the direction of the goal, not of the trip.
- For the middle of a city only. A ring from a home address would tell others where somebody lives if passed on.
- In a year it is out of date.

**Next step,** if wanted: print one, and hand it to somebody without a word.

## 71. A living map (a game sheet; not tried with people yet)

![Where everybody stands when the meeting is in Göttingen](astro-physics/living_map.png)

**Principle.** In a "human orrery" pupils walk the orbits of the planets on a plan of 12 by 12 metres, one step at each clap, and so feel which planet is slow ([Rollinde and Decamp 2019](https://arxiv.org/abs/1909.01630), full text). Seven were built in France. The authors report a better understanding, and also call the effect on learning in their earlier study marginal. So: a good way to get people moving, no proof that they learn more.

**Here.** At a meeting of people from many cities, one person stands in the middle and is the meeting place. North is pointed out.

1. **First round, by kilometres:** everybody walks from the middle in the direction of their city, one step for every 30 km.
2. **Second round, by travel time:** the same direction, now one step for every half hour by train and bus.
3. Look who had to move. Who came closer has a fast line, who went back has a slow one.

**Trial on paper** (`living_map.js`, `living_map.py`; times of the page, version c5d0fa03, from the meeting place to the main stations). The 47 cities are the page's own stored list. For [Göttingen](astro-physics/living_map_goettingen.md): Munich takes 4 steps inwards, Freiburg 4, Hamburg 3; Greifswald goes 3 to 4 outwards, Siegen 3, Jena 2. Jena is nearer than Hamburg by kilometres and farther by time: 3 h 22 against 2 h 23. 13 of 47 move by two steps or more; with Frankfurt as the meeting place 9, with Berlin 10. So most people hardly move, and the few who do are the story.

**What others have.** Standing on an imagined map by origin is a known warm-up game ([SessionLab, "The Group Map"](https://www.sessionlab.com/methods/icebreaker-the-group-map), read: 10 to 20 minutes, 5 to 15 people). It knows geography only. The second round by travel time is what I add; I found no example of it, after a short search. Idea 67 (near on the map, far by train) has the same surprise as a line of text.

**Would a visitor notice it, and miss it?** Not on the page. At a meeting it needs no screen and no printer, only the table.

**Where it breaks down.**
- Nobody has played it. Whether it is fun is a guess.
- With steps it needs a lawn: Greifswald stands 16 steps out. Indoors, shoe lengths fit into a room of about 10 metres.
- Neighbouring cities (the Ruhr area) crowd together.
- The scale is chosen so that half the people hardly move; with another scale all would move the same way.
- Times are from the meeting place outwards; the way there can differ.
- Some people do not want to say where they come from. Ask for "where did you travel from today" instead.

**Next step,** if wanted: play it once, with the sheet for that meeting's town.

## 72. The edge of the picture (passed; a rule of thumb for borders without a timetable)

![Where times are too long without the neighbours](astro-physics/edge.png)

**Principle.** A galaxy at the edge of a camera image is partly cut off, and what is measured there is biased. The effect is confined to a strip about as wide as a galaxy, and the cure is to leave the strip out ([Wang and others 2020](https://arxiv.org/abs/2012.11322), full text). So the question is: how wide is the strip?

**Here.** Poland, Austria and Switzerland have no timetable on the map. A German village whose quickest way leads through Switzerland then gets a time that is too long, and nothing on the page says so. How wide is our strip? It can be measured where the neighbour is known: take the neighbour away and look what changes.

**Trial** (`edge.js`, `edge_read.py`, `edge_near.py`, `edge_picture.py`). The page with switches (`classic/`), Monday to Thursday, average by day, from the place. Germany alone against Germany with Denmark, the Netherlands, Belgium, Luxembourg, France and Czechia. Share of the residents whose time is 5 minutes or more too long without the neighbours:

| Distance to these neighbours | from Göttingen | from Aachen | from Flensburg | from Kehl |
|---|---|---|---|---|
| under 5 km | 13% | 13% | 25% | 30% |
| 5 to 10 km | 5% | 6% | 15% | 26% |
| 10 to 20 km | 0.8% | 1.4% | 3% | 13% |
| 20 to 50 km | 0.1% | 0.2% | 0.2% | 5% |
| all of Germany | 0.5% | 0.7% | 1.1% | 2.6% |

- **The strip is about 10 km wide,** and even in it most times are right. In a few corners it is much: the villages west of Bitburg are up to 4 hours too far from Aachen (8 h 19 instead of 4 h 19), probably because their quickest way leads through Luxembourg.
- **A start right at the border matters more.** Within 30 km of Perl (beside Luxembourg) 24% of the residents and within 30 km of Gronau 21% are 5 minutes or more too far; around Selb 5%; around Aachen, Herzogenrath, Zittau, Saarbrücken, Kehl and Flensburg under 1%.
- **What that means for the missing neighbours:** about 0.4 million people in Germany live within 10 km of Poland and 1.3 million within 10 km of Austria and Switzerland. With the shares from Göttingen, some 170,000 of them, 0.2% of Germany, would see a time that is 5 minutes or more too long. An estimate, not a measurement.

**A side result.** From Kehl, 37% of Germany's residents get a time 1 minute or more *longer* with France switched on. That is known and accepted (`countries/france.md`, "What France costs inside Germany": the change in Strasbourg counts as longer), not a new fault.

**Would a visitor notice it, and miss it?** Hardly anybody inland. Somebody in Konstanz or Görlitz may. A general warning would worry the 99.8% whom it does not concern. If anything, one sentence in the help: "Close to Poland, Austria and Switzerland, times can be too long: their timetables are missing." A suggestion.

**Where it breaks down.**
- The missing borders are not like the known ones. Konstanz, Basel and Salzburg are more closely tied to the other side than most of the places tested; Germany's own file already holds some trains through Basel and Salzburg.
- It says nothing about trips *into* the missing countries, which the map cannot show at all.
- Ten starts, one direction, one kind of day. Distances to the border are good to about 1 km.
- Trips that pass through a missing country are another matter, see below.

### 72b. Trips through a missing country (they suffer more)

The same trick for trips that go *beyond* the missing country (`edge.js`, `edge_through.py`): the country in between is taken away, the start lies behind it, the residents are those of Germany.

| From | Taken away | 30 min or more too long | 60 min or more | Examples (average by day) |
|---|---|---|---|---|
| Košice | Czechia | 73% | 22% | Dresden 13.9 h instead of 12.5; Berlin 16.0 instead of 14.8 |
| Bratislava | Czechia | 7% | 0% | Berlin and Dresden half an hour too long; Munich, Frankfurt, Cologne right |
| Lille | Belgium | 13% | 4% | Cologne 5.2 h instead of 4.3; Aachen 4.4 instead of 3.6; Munich and Berlin nearly right |

- **Where direct trains or coaches cross the missing country, the time stays right,** because they are whole in the file of one of the two ends. Too long are the trips that change trains inside it.
- On today's map this concerns Slovenia, behind Austria (from Ljubljana: Munich 7.8 h, Berlin 13.8 h). `countries/slovenia.md` says it already: no way from Germany by train, coaches only. How much too long that is cannot be measured from here without Austria's timetable. South Tyrol is joined by the through trains of the Brenner (Bolzano to Munich 5.2 h on the average of the day).
- **For the order of the countries:** a country in the middle of others repairs more than its own map. Of the missing ones that is Austria first, then Switzerland. This is a conclusion from the map, only Czechia and Belgium were tested.

## Built on request: poster, 3D print and paper ring

The ring (70) and the 3D map of the medical imaging session (5m) became one line at the end of the panel, made from the visitor's own map. Patch, examples and what was checked: `trials/takeaway/`. Not tried on a real 3D printer.

## What did not help

- **Travel time as a landscape** (idea 37, shaded relief as on maps of Mars). Minutes as height, light from the north-north-west, which is read more surely than north-west ([Biland and Çöltekin 2017](https://doi.org/10.1080/15230406.2016.1185647), search summary only), nine steps of light per colour. Tried on the page at three zooms from Frankfurt. With mild light the colours look smudged and are harder to match with the legend. With strong light and no colours there is relief, but no valleys along the railways: one sees hills where there are none, on a map where people expect real ones. Dropped.
- **Four thoughts that others already had**, found by looking before building: how long one can stay and the last trip home (`living-navigation.md`, 9, 21 and 27), places surprisingly near for their distance (`living-navigation.md`, `medical-imaging.md` 5l), how many people one can reach (`medical-imaging.md`, `fair-division.md`), whose area a tile belongs to (28 here).
- **Stop where all is settled.** A particle detector throws an event away as soon as nothing more can come of it. Here a ride can change nothing once its passengers already have the latest departure that counts. That is true for 36, 28 and 37% of the rides (3 places), and for 9 of 10 rides after 38 hours. A one-line check gave the same values but no measurable gain in time. A gain would need whole regions that stop at once. Not built.
- **Tolerance that grows with distance.** Dropping connections that are better by less than 4% of the travel time removed only 7% of the pairs. The connections differ by more than that.
- **Noise before rounding.** It keeps averages true in faint sky images. Our values are not noisy at that scale.
- **Merging stops without a choice.** Only 6.6% of the rides end at a stop with two neighbours and no footpath.
- **Order in memory.** Along a Peano-Hilbert curve and by number of rides: no fewer cache misses. Random order is a third worse, so order matters, but ours is good already.
- **Positions from names.** The position of a tile follows exactly from its H3 id (20,000 of 20,000 tested). `claude/always-on-tiles` does this already.

- **Weights that change across the map.** Gravitational-wave models split a wide range into parts with their own references, and gain up to four times shorter lists of references. Our 8 places with 8 or 16 control tiles: a separate set of weights around each control tile gave the same as one set for the whole view (within 0.3 points). Spreading the error left at the control tiles over their surroundings gave 0 to 0.3 points. With so few control tiles there is not enough to fit several sets.
- **Cleverly chosen control tiles.** The same field picks its measuring points step by step, each where the ones before explain least. Tried with straight-line distances, with maps of other cities, and even with the true maps of the list: no better than tiles that are simply far apart (16 draws, mostly within 1 point, the clever ones up to 2.5 points worse). Random tiles do nearly as well too, except from 14 countries (95.0 against 96.4%). Keep "far apart".

- **Threads of the cosmic web** as a picture of which corridors carry a region. Not tried here: "Nerve bundles" (`ideas/medical-imaging.md`, 5g) does it already, with the real trips.
- **Comparison stars: "1 h 44, about as long as to Fulda".** Observers judge a star by known stars near it. The session for living navigation had tried it with 40 large cities (`ideas/living-navigation.md`, section 6): it failed under 2 hours. Tried again with well-known towns *near the place* (98 to 160 towns up to rank 7.5 of idea 16, within 5% or 3 minutes; Frankfurt, Göttingen, Hamburg, Bamberg, Passau, Freiburg; `yardstick.py`, `rank` is the zoom at which a town appears). 20 to 40 minutes: never a town. 40 to 60: 0 to 63%. 60 to 90: 0 to 89%. Over 3 hours: always. So it stays silent where homes are chosen, and near towns are rarely that close. The minutes at the towns on the map (idea 16) do the same better: like the chart of a star observer, with the brightness written beside the stars.
- **Jets: a long list in a few bundles.** Particle physicists gather hundreds of particles into a few "jets". The usual rule ([Cacciari, Salam, Soyez 2008](https://arxiv.org/abs/0802.1189), full text) starts from the strongest, so that one more weak particle does not redraw the picture. The hope: a tapped tile that says "Ruhr (7) 3 h 10, Rhine-Neckar (8) 1 h 20" instead of 49 lines. Tried with the list of 49, two pairs of them at the same station, on 17,871 tiles, 6:00 to 22:00. **The bundles are steady, but not true enough.** One more place moved nobody else in 76% of the trials (bundles of 100 km), against 0% with the usual nearest-centre rule. But a member's own time was within 15 minutes of its bundle's average in only 23%, within 30 in 44%; with bundles of 60 km 25 and 61%. Bundles drawn by lot: 11 and 22%. And 9 of 17 bundles held a single place. One line for a bundle would tell most of its people a wrong time. Limit: tiles counted equally, not by residents.

## Not tried

- After a quick picture, work out only those blocks of tiles that lie near a colour limit.
- For lists: work out different tiles for each place, so that the errors do not add up.
- Always work out a few tiles exactly beside a quick picture and compare. The CMS detector does this with its fast data path.

**From the second round of reading**

- **Finer only where the picture changes** (adaptive meshes). The simulation codes flag whole blocks, not single cells, and the gain fades when there is detail everywhere. The session on genetics and web search found the same for us: single scattered tiles share no work, blocks do. Nothing to add.
- **Schedules for nights that may be cut short.** Planning for an unknown end beats "best first" there. Here the end is unknown as well, but the best order (5b) already gets most of it. Not tested further.
- **Track finding.** Rough paths first, then narrow windows around them. For timetables that is the known method of stored transfer patterns, already looked at by the storage and search research. Its trick against near-duplicates would suit a list of best places, but `SPEC.md` rules such a list out.
- **Pictures from few telescopes.** They use sums in which the error of each single station cancels. Our counterpart is idea 1: near neighbours share the far field, and only the way to the station differs. How they tell real features from artefacts is idea 5c.

## Sources

| Source | Read | Used as |
|---|---|---|
| [Wenger and others 2000, SIMBAD](https://arxiv.org/abs/astro-ph/0002110) | In part | Principle for idea 22: link to who knows more |
| [Handley and others 2023, travelling telescope](https://arxiv.org/abs/2310.18497) | Most pages | Idea 23: the best order of several goals |
| [Aftab and others 2025, sky survey in hydrogen light](https://arxiv.org/abs/2510.22900) | In part | Principle for idea 24 |
| [Celestron, help page on the Sky Tour button](https://www.celestron.com/blogs/knowledgebase/why-is-the-sky-tour-button-on-my-hand-control-not-working-when-i-want-to-see-best-of-tonight) | Search result only | Principle for idea 25 |
| [Hance and Robles 2025, learning selection cuts](https://arxiv.org/abs/2502.08615) | Main parts | Background for idea 26 |
| [Rykoff and others 2015, maps of depth](https://arxiv.org/abs/1509.00870) | Main parts | Idea 29 |
| [Valade and others 2024, basins of attraction](https://arxiv.org/abs/2409.17261) | Read | Idea 28 |
| [Nederlander and others 2026, moving through sky images](https://arxiv.org/abs/2603.17337) | Read | Nothing new: zoom without jumps, keep the surroundings in view; no study with users |
| [Taniguchi and others 2026, twins of the Sun](https://arxiv.org/abs/2601.15387) | Read in parts | Alike means within a limit in every value: idea 30 |
| [Stellingwerf 1978, finding periods](https://doi.org/10.1086/156444) | Summary | Principle for idea 27 |
| [Lacroix and others 2026, planning with uncertain nights](https://arxiv.org/abs/2603.18730) | Main parts | Nothing new: put what is worth most first and plan again after every night. The order of long lists (5e) does the first already |
| [Soto and others 2016, taking out the light of the night sky](https://arxiv.org/abs/1602.08037) | Main parts | Nothing new: what all measurements share is estimated and taken out, as in 5 and 14 |
| [Gafton and Losada 2026, Visplot](https://arxiv.org/abs/2604.14151) | In part | Principle for idea 21: the hours in which a target stands well |
| [Infante-Sainz and Akhlaghi 2024, Gnuastro colour pictures](https://arxiv.org/abs/2401.03814) | Full text | No use found |
| [Vogt 2018, fcmaker: finding charts for the VLT](https://arxiv.org/abs/1807.02114) | Full text | Principle for idea 19: what a picture must say when its maker is not there |
| [Dehnen 2002, a hierarchical force calculation](https://arxiv.org/abs/astro-ph/0202512) | Most of it | Method for idea 1 in spirit, principle for idea 4 |
| [Springel 2005, GADGET-2](https://arxiv.org/abs/astro-ph/0505010) | The parts on the tree and the memory order | Method for ideas 8 and 11. There, the curve made the code nearly twice as fast as random order |
| [Pence and others 2010, fpack](https://arxiv.org/abs/1007.1179) | In part | Method for idea 9 |
| [CMS, data scouting](https://arxiv.org/abs/1808.00902) | Nearly all | Inspiration for idea 7 and the comparison stream |
| [Doytcheva and others 2024, control variates](https://arxiv.org/abs/2410.14546) | Most of it | Method for idea 5 |
| [Grosso and others 2026, the look-elsewhere effect](https://arxiv.org/abs/2611.34888) | In part | Inspiration for idea 6 |
| [Gross and Vitells 2010, trial factors](https://arxiv.org/abs/1005.1891) | In full | The basis of idea 6: the number of independent regions counts, not the number of points |
| [Mukherjee 2017, data scouting](https://arxiv.org/abs/1708.06925) | In full | Idea 52 |
| [Saha and others 2024, gravitational lenses](https://arxiv.org/abs/2401.04165) | Sections 1 and 2 | Nothing new: the way through between two places and the second way that is as quick are done elsewhere |
| [Fong and others 2026](https://arxiv.org/abs/2602.21615), [Biwer and others 2016](https://arxiv.org/abs/1612.07864) | Summaries | Idea 53 |
| Coccaro, Schiavi, Zaio 2026, filtering hits ([2604.11648](https://arxiv.org/abs/2604.11648)) | in full | idea 54 |
| Rahab Lacroix and others 2026, telescope nights ([2603.18730](https://arxiv.org/abs/2603.18730)) | in full | idea 55 |
| Bucur 2022, constellation line figures ([2110.12329](https://arxiv.org/abs/2110.12329)) | introduction and first results | no trial: pictures of this kind exist here and on other branches |
| Bayer and Spergel 2026, null tests on many measurements ([2610.40167](https://arxiv.org/abs/2610.40167)) | main text in large parts | idea 66 |
| Barrio and others 2016, Riederer and others 2018, comparisons beside numbers | abstracts and search excerpts; the full texts were not found | idea 67 |
| Rector and others 2017, pictures of the sky for the public ([1703.00490](https://arxiv.org/abs/1703.00490)) | the pages on how people read pictures | no trial. Laypeople look at the beauty first and then want to understand; something familiar in the picture gives them a start; comparisons with everyday life and leading questions help. Supports 67 and the town names on the map |
| Solen and others 2024, a museum screen on very long times ([2404.01488](https://arxiv.org/abs/2404.01488)) | design, results and discussion | no trial. Scales linked step by step, as in 37. Half of the visits in one museum lasted under 25 seconds by the logs; the buttons had to be made more visible |
| Lochner and Bassett 2020, finding the interesting among the unusual ([2010.11202](https://arxiv.org/abs/2010.11202)) | method and results | no trial. The merely unusual is mostly dull or an error; what is interesting depends on the person, and about a hundred judgements double the yield. The page keeps no such judgements |
| Bessa 2025, a paper dome of the sky ([2508.21195](https://arxiv.org/abs/2508.21195)) | in full | idea 70 |
| Rollinde and Decamp 2019, pupils as planets ([1909.01630](https://arxiv.org/abs/1909.01630)) | in full | idea 71 |
| Pössel 2017, measuring distances by parallax in the classroom ([1706.06555](https://arxiv.org/abs/1706.06555)) | in full | nothing to carry over |
| Lewis and others 2026, planets to touch ([2611.41709](https://arxiv.org/abs/2611.41709)) | in full | areas without data are left smooth and labelled "no data", which made the five blind and low-vision testers curious; for the printed relief of the medical imaging session |
| Wang and others 2020, the edge of an image spoils what is measured there ([2012.11322](https://arxiv.org/abs/2012.11322)) | in full | idea 72 |
| How people understand sizes in science ([Tretter, Jones and Minogue 2006](https://doi.org/10.1002/tea.20155)) | search excerpt | a related abstract: relative sizes are judged better than absolute ones |
| Gilly and Cranmer 2025, making the faint corona visible ([2511.02798](https://arxiv.org/abs/2511.02798)) | abstract | no trial: it changes the colours of the picture, and the colour scale stays |
| Graciá-Carpio, Wetzstein, Roussel 2015, maps without stripes ([1512.03252](https://arxiv.org/abs/1512.03252)) | in full | idea 56 |
| Redelmeier, Staples 2024, fatal crashes around the eclipse of 2017 ([PMC10964155](https://pmc.ncbi.nlm.nih.gov/articles/PMC10964155)) | text in full, figures not | idea 57: leave a margin |
| Instituto Geográfico Nacional, eclipse of 2 August 2027 ([page](https://astronomia.ign.es/en/web/guest/eclipses-de-sol-y-luna/eclipse-total-sol-de-2-de-agosto-2027)) | text in full, table of municipalities not | idea 57: check of the shadow |
| Lewis and others 2026, planets to touch ([2611.41709](https://arxiv.org/abs/2611.41709)) | in full | two hints for the travel times to touch |
| Infante-Sainz and Akhlaghi 2024, bright and faint in one picture ([2401.03814](https://arxiv.org/abs/2401.03814)) | in full (short) | idea 60 |
| Naidoo and others 2019, the shortest tree through all galaxies ([1907.00989](https://arxiv.org/abs/1907.00989)) | main parts | idea 61 |
| Negusini and others 2026, comparing clocks with radio telescopes ([2603.23078](https://arxiv.org/abs/2603.23078)) | method | idea 62 |
| European Southern Observatory, rules for finding charts ([ESPRESSO](https://www.eso.org/sci/observing/phase2/SMGuidelines/FindingCharts.ESPRESSO.html)) | search excerpt | idea 63 |
| Urban regions of Australia from road networks 2024 ([2408.09054](https://arxiv.org/abs/2408.09054)) | abstract | the same way of joining, for roads |
| Christian and others 2024, printed star clusters for blind people ([2504.01161](https://arxiv.org/abs/2504.01161)); accidental coincidences in LUX-ZEPLIN ([2612.11993](https://arxiv.org/abs/2612.11993)); data scouting at CMS ([2403.16134](https://arxiv.org/abs/2403.16134)); Visplot ([2604.14151](https://arxiv.org/abs/2604.14151)) | first page only | open; the ideas they suggested were done already |
| [Antil and others 2013, two-step greedy](https://arxiv.org/abs/1210.0577) | In part | Method for idea 5b |
| [Cerino and others 2023, local reference sets](https://arxiv.org/abs/2212.08554) | Most of it | Method, failed: weights that change across the map |
| [Morrás and others 2023, better measuring points](https://arxiv.org/abs/2307.16610) | In part | Method, failed: choice of control tiles |
| [Tiglio and Villanueva 2021, what the step-by-step choice really optimises](https://arxiv.org/abs/2009.06151) | Nearly all | Explains the failure: three different goals gave them nearly the same points and errors |
| [Hayakawa and others 2022, positive weights from a similarity rule](https://arxiv.org/abs/2107.09597) | In part | Method for idea 5d |
| [Bělík and others 2026, pruning a sum to few points](https://arxiv.org/abs/2510.14916) | In part | Method, positive weights: little change |
| [Karvonen and Santin 2026, choosing measuring points one by one](https://arxiv.org/abs/2612.30488) | In part | Method for idea 5e, with the proof |
| [Mahsereci and Karvonen 2026, review of Bayesian quadrature](https://arxiv.org/abs/2602.16218) | In part | Warning for 5d and 5e: a rule that takes the quantity for smoother than it is becomes too sure of itself. We use its expected error only to choose, never as a statement about how right the picture is |
| [Santin and others 2020, the same rule before the proof](https://arxiv.org/abs/2004.00556) | Most of it | Method for idea 5e |
| [Hernández and others 2026, weights that adapt to the state](https://arxiv.org/abs/2609.03068) | In part | Up to 97% fewer points there. Their weights change with the case, as ours do for each list already; changing them across the map failed here |
| [Event Horizon Telescope 2019, paper IV](https://arxiv.org/abs/1906.11241) | In part | Inspiration for 5c: blind teams, then many pictures |
| [Cai and others 2017, error bars for radio pictures](https://arxiv.org/abs/1711.04819) | In part | Inspiration for 5c: borders are least sure, large patches surest |
| [2410.23178, repeated pictures with a calibrated limit](https://arxiv.org/abs/2410.23178) | In part | Method for the limit in 5c. Plain repetition covered 0% there, calibrated 91% |
| [2405.08179, are computed probabilities of pictures right?](https://arxiv.org/abs/2405.08179) | In part | Mostly not; the same remedy |
| [Bates and others 2021, risk-controlling sets](https://doi.org/10.1145/3478535) | Abstract only | Method for the limit for single lists in 5c |
| [2505.22481, testing statements about pictures](https://arxiv.org/abs/2505.22481) | In part | Nothing usable: it splits noisy data in two, ours has no noise |
| [2510.12093, many reconstructions, median and spread](https://arxiv.org/abs/2510.12093) | In part | Inspiration for 5c |
| [Solod and others 2026, where to refine a mesh](https://arxiv.org/abs/2611.23627) | Most of it | Principle found again by others here |
| [Lacroix and others 2026, uncertain nights](https://arxiv.org/abs/2603.18730) | Nearly all | Inspiration, not tested |
| [LHCb 2026, seeding and matching](https://arxiv.org/abs/2606.14480) | Most of it | Inspiration, nothing usable |
| Adaptive optics, for example [Britton 2006](https://arxiv.org/abs/astro-ph/0603170) | Search summary only | Inspiration for idea 1 |
| Renormalisation, numerical integration | General knowledge, no paper read | Inspiration |

**Where the comparison breaks down.** Gravity falls off smoothly with distance, so its errors have a proven limit. A timetable has none: a neighbour can have a direct train that the place lacks. The numbers above are measured, not guaranteed.

## Map of the reading

| Branch | State | What it gave |
|---|---|---|
| Gravity codes, trees | two classics read | ideas 1, 4, 8, 11 |
| Triggers and data reduction | two papers read | ideas 3, 7, 9 |
| Few exact, many cheap simulations | one read, ten more found | idea 5 |
| Best of many, blind analysis | one read in part | idea 6 |
| Emulators from a few well chosen runs (reduced basis) | round 1 of references, first look at round 2: ten read, the 40 newest of 60 works citing the key paper looked through; open: greedy choice in many dimensions (2014, the journal refused access), weights that stay positive (2020) | ideas 5b, 5d and 5e; two refinements failed |
| Timing analysis in chip design | [HeteroSTA](https://arxiv.org/abs/2511.11660) (full text), [Guo and others 2023](https://tsung-wei-huang.github.io/papers/tcad-23-sta.pdf) (most of it: 16 conditions in one pass 5.7 to 6.3 times as fast on a graphics card; small changes only in the region they reach), 15 most cited and 12 newest works by short summary; beside it [T-REX](https://arxiv.org/abs/2605.18778) for timetables (most of it) | idea 13. Open: the papers on incremental updates themselves (OpenTimer v2, IncreGPUSTA), not looked for yet |
| Flat fields | 18 works with it in the title and 12 found by content, short summaries only, except [dark-sky flats](https://arxiv.org/abs/2504.14914) (main parts) and [surveys that calibrate themselves](https://arxiv.org/abs/1203.6255) (full text); of the work on changing skies 14 short summaries, for example [ZAP](https://arxiv.org/abs/1602.08037). Their references are not followed yet | idea 14; the templates failed. The paper takes the middle value of 90 pictures and shows the trap: if the pictures do not differ enough, their own light ends up in the pattern |
| Planning of sky surveys | two read (the second on [short-term planning at Paranal](https://arxiv.org/abs/2407.16049)), about 25 found, among them three on survey planning from China (2301.07860, 2312.03421, 2410.09881, short summaries only) | order of work: confirmed, known already. The rest is about weather forecasts and time windows, which we do not have |
| Adaptive meshes | one read, 11 found | nothing new |
| Search for radio bursts, shared partial sums | ESAM (full text); 18 more found, among them the classic [FDMT](https://arxiv.org/abs/1411.5373) | idea 18, dropped |
| Reuse in detector simulation | [ReDecay](https://arxiv.org/abs/1810.10362) (full text): keeps the rest of the event, simulates only the decay again, 10 to 20 times as fast; 12 more found | nothing new: the page already keeps each place's search when another one moves |
| Aligning detectors by the tracks | 13 found, summaries only | misplaced stops: five checks exist already |
| First alerts of gravitational waves, large data in the browser, light echoes and films for the public | 47 found, summaries only | idea 17 comes from the light echo itself, not from a paper |
| Track finding | one read, 10 found | nothing usable |
| Display of sky surveys in the browser (HiPS) | summaries only | the tiles session has a similar scheme already |
| Pictures from few telescopes, real or artefact | round 1 of references: five read, the 25 newest of 81 works citing a key paper looked through; round 2: 15 of 52 references of a 2025 paper on dark matter maps, one read; round 3: the 12 newest of 75 works citing the test that removes a feature (BUQO, abstracts only). Nearly all are about noise or learned pictures, which we do not have, and the removal test comes down to 5c for us: can the tile be the other colour within the error? **The last round brought nothing new, so this branch is dry** | idea 5c |
| Literature in Chinese | two searches in OpenAlex: 5 and 145 hits, the first 5 and 15 looked at | nearly all about building telescopes, none on our questions; a third search, on reduced models with greedy choice: 2,106 hits, the first 10 all beside the point; Chinese groups publish the planning work in English (sky survey schedules of 2023 and 2025, not read) |
| Judging by comparison | [Whiting 2012](https://arxiv.org/abs/1203.6394) (full text) and [2023](https://arxiv.org/abs/2401.00798) (main parts): how far apart the comparison stars are does not change the spread between observers. [Cao and others 2023](https://arxiv.org/abs/2308.01535) (main parts), on comparisons for large sums of money: familiar ones help more, and in 28% of the cases people wanted none | see "What did not help" |
| Watching the health of a detector | [Mondal 2026](https://arxiv.org/abs/2605.17381) (full text): follow a known track and ask at every wire whether the expected signal is there; finds failures that a count of all signals hides. 12 more on automatic checks and 10 on measuring efficiency found, summaries only | the leg by leg part of idea 31 |
| Bundling particles into jets | [0802.1189](https://arxiv.org/abs/0802.1189) (full text); 16 more found on jets and triggers, summaries only | a bundle that one more place does not change; see "What did not help" |
| Edge of a cluster (steepest slope, "splashback") | 15 found, summaries only | not tried: for homes "A step to the side" (`ideas/living-navigation.md`, section 22) was already dropped |
| Region of interest, data scouting | [ATLAS trigger 2026](https://arxiv.org/abs/2603.13409) (full text); 26 more found, summaries only, among them [the start of scouting at CMS](https://arxiv.org/abs/1708.06925) | idea 35; we do it already |
| Light pollution | [Light atlas 2016](https://arxiv.org/abs/1609.01041) and [Bará and others 2021](https://arxiv.org/abs/2109.05310) (full text, except some pages); Walker 1977 (search summary); 17 more found, summaries only | idea 36 |
| Showing huge ranges of distance | [Map of the Universe](https://arxiv.org/abs/astro-ph/0310571) (parts of the full text); 13 more found, summaries only | idea 37 |
| Data as sound, maps for screen readers | [Sound against pictures 2024](https://arxiv.org/abs/2402.09953) (full text), [charts for screen readers 2022](https://arxiv.org/abs/2205.04917) (parts of the full text), [speech as a mark 2024](https://arxiv.org/abs/2408.06942) (full text, no test with people); 11 more found, summaries only | idea 38 |
| The public as observers | [Twelve years of Galaxy Zoo](https://arxiv.org/abs/1910.08177) (full text); 13 more found, summaries only | idea 39 |
| Diagrams and maps linked | [Linked views](https://arxiv.org/abs/1205.4747) (full text), [linked plots of a sky survey](https://arxiv.org/abs/1705.01233) and nine papers on the program TOPCAT (summaries) | idea 40 |
| Scales in words for the public (dark sky, asteroids) | nine papers, summaries only | dropped: words for the colours are in `living-navigation.md`, 21 |
| Shaded relief | 13 found on arXiv and a web search, summaries only | idea 37, dropped |
| A colour scale that keeps its order in black and white | [Green 2011](https://arxiv.org/abs/1108.5083) (full text) | nothing tried: the colours of the map are settled |
| Deviations from the expansion of space | 15 found, summaries only | the same thought is on other branches |
| Planning a whole sky survey | [robostrategy 2025](https://arxiv.org/abs/2505.21328) (full text, except some pages) | nothing tried. Their own lesson: planning everything at once made each change slow; smaller independent parts would have been better |
| Arrival times in gravitational lenses | 15 found, summaries only | nothing tried |
| Screens in the dark | [Rempel and others](https://web.uvic.ca/~agrempel/night_display.pdf) and [While and Sarvghad 2024](https://arxiv.org/abs/2409.10841) (both full text); a 2023 study of light and dark web maps by day and night was found, but its page showed no text | idea 33 |
| Choosing targets, planning a night | [Panek and others 2026](https://arxiv.org/abs/2601.21020) (main parts): the easiest targets are all alike, the odd ones miss the typical; a mix of number and variety is best. Six tools for planning a night (for example [astroplan](https://arxiv.org/abs/1712.09631)), summaries only | not tried; could guide the choice of test tiles |
| Measuring light in a circle | [2209.03015](https://arxiv.org/abs/2209.03015) read in full; ten newer papers seen as summaries only | idea 43 |
| Quality of quick decisions | [1901.10767](https://arxiv.org/abs/1901.10767) read in full; 14 more on triggers seen as summaries only | idea 44 |
| Which field next | [2306.06309](https://arxiv.org/abs/2306.06309), parts on planning, effective time, next field and exposure | idea 46 |
| Packing data | [1503.00638](https://arxiv.org/abs/1503.00638), the part on packing without loss | idea 48 |
| Sky removal and telescope planning, short papers | [2312.06761](https://arxiv.org/abs/2312.06761) (English) and [2504.03666](https://arxiv.org/abs/2504.03666) (French), both read in full | nothing new. The first splits a night sky into a few basic patterns. The second plans nights that may be clouded out; planning again after each night gained only about 0.3% over one good plan |

## How to run it

The programs are in `ideas/astro-physics/`. They need the Germany inputs that `trials/search/export_inputs.mjs` on `claude/research-search` writes, in `FOLDER/in`, and the files `esn` and `rnd` (tile numbers) in `FOLDER`.

| Program | What it does |
|---|---|
| `make_engine.py` | Writes the engine with switches for the trials. All switches off: same bytes as today's engine |
| `run.c` | Runs places and writes the minutes of the sample tiles |
| `count.c` | Counts rides that can change nothing, and stops without a choice |
| `order.py` | Renumbers the stations |
| `evaluate.py` | Error budget, hours, plain storage |
| `storage.py` | One byte with limits on the colour steps |
| `evaluate2.py` | Neighbour maps |
| `best.py` | Ideas 5 and 6 |
| `basis.py`, `order_places.py` | Idea 5b, Germany |
| `list_changes.py`, `change_plan.py`, `change_times.js` | Idea 5b with regions; they use `eulib.py`, `places.py` and `bands.c` of `ideas/earth-weather/regions` |
| `list_changes_core.py` | Choice of places and fit of the weights, shared by the programs below and `list_changes.py` |
| `doubt.py`, `doubt_lists.py` | Idea 5c, and the limit that has to hold for single lists |
| `local_weights.py`, `control_choice.py` | Weights that change across the map (and how many steps wrong tiles are off); choice of control tiles |
| `place_weights.py`, `place_weights_check.py` | Idea 5d: the search for the setting, and the check on fresh draws (list length, and `far` to keep the two slowest places) |
| `next_place.py` | Idea 5e, which place to search next, with 8 or 16 control tiles |
| `change_kernel.py` | 5b with the places of 5d, and with six searches aimed at the change |
| `make_labels.py`, `labels.c` | Idea 13: the engine with marks, and the program for pin, D-Ticket and country |
| `country_marks.py` | Idea 13: which trips stay inside a country |
| `labels_ticket.py`, `labels_pin.py`, `labels_country.py` | Idea 13: evaluation; run in `FOLDER`, with the results of `labels` in `FOLDER/lab` |
| `waiting_colours.py`, `page_blank.js`, `page_same_end.js`, `keep_near.py` | Idea 15: the trial; seconds without colours; same finished picture; how right the old one is |
| `page_hang.js` | Forced test: the search is released just before it is needed (needs a cut in `regionmap.js`, see its first lines) |
| `save_picture.py`, `picture.js` | Idea 19: the trial; `#trials=1&picture=on`. Goes in after `summit_minutes.py` and before `spread_play.py` |
| `hours_chart.py` | Idea 21: the trial, `#trials=1&hours=on`; goes in before `blink.py` |
| `journeys.py` | Idea 22: the trial, `#trials=1&journeys=transitous` or `google`; before `blink.py` |
| `round_trip.py` | Idea 23: the trial, `#trials=1&round=on`; before `blink.py`. `node round_trip_check.mjs <changed main.js>` compares the order with every possible one |
| `colour_band.py` | Idea 24: the trial, `#trials=1&band=on`; after `spread_play.py`, before `blink.py` |
| `surprise.py` | Idea 25: the trial, `#trials=1&surprise=on`; needs `summit_minutes.py` before it |
| `which_limit.py`, `which_limit_example.py` | Idea 26: whose limit to loosen, test and example; need the times of `run.c` |
| `gaps_near.py`, `gaps_near_check.js` | Idea 29: the trial, `#trials=1&gaps=near`, before `blink.py` |
| `for_everybody.py`, `for_whom.py` | Idea 30: the trial, `#trials=1&whom=on`, after `gaps_near.py` and before `blink.py`; how often the average hides a loser |
| `yardstick.py` | Comparison with known towns; reads lists of towns written by the page |
| `jets.py` | Places of a long list bundled by the jet rule; reads `docs/lists.json` and a table of times |
| `there_and_back.py` | Idea 31: `python3 -I there_and_back.py <folder>` with `stations.bin`, `weekday.bin` and so on (the files `service-day-*.bin` of `country-data/<country>/built`) and the matching `weekday.tsv.gz` (`trip-facts-*`) |
| `star_hop.py`, `towns.py`, `towns.json`, `ambiguous_names.py` | Idea 32: the trial, `#trials=1&where=on`, after `for_everybody.py` and before `blink.py`, with `towns.json` copied into the page folder; the list of towns; how many names say nothing |
| `night.py` | Idea 33: the trial, `#trials=1&night=auto` or `&night=on`, after `star_hop.py` and before `blink.py` |
| `planisphere.py`, `now_or_average.py` | Idea 34: the trial, `#trials=1&now=on`, after `night.py` and before `blink.py`; how far the hour changes the map |
| `names_follow.py` | Idea 35: the trial, `#trials=1&follow=on`, after `planisphere.py` and before `blink.py` |
| `residents.py`, `skyglow.py`, `dark_trips.py` | Idea 36: residents of every tile, the estimated night sky with its check, trips out and home |
| `dark_sky.py`, `sky.bin` | Idea 36: the trial, `#trials=1&stars=on`, after `names_follow.py` and before `blink.py`; copy `sky.bin` beside `main.js` |
| `front_door.py`, `front_door.js` | Idea 37: the trial, `#trials=1&front=on`, before `blink.py`; needs `towns.json` beside `main.js` |
| `walk_keys.py` | Idea 38: the trial, `#trials=1&walk=on` or `walk=tones`, before `blink.py` |
| `wrong_time.py` | Idea 39: the trial, `#trials=1&report=on`, before `blink.py` |
| `two_axes.py`, `two_axes.js` | Idea 40: the trial, `#trials=1&between=on`, before `blink.py`; needs `towns.json` beside `main.js` |
| `worth_seeing.py`, `heritage.py`, `heritage.json` | Idea 41: the trial, `#trials=1&sights=on`, before `blink.py`; the program that makes the list; the list (from Wikidata, CC0) |
| `to_scale.py`, `to_scale.js` | Idea 42: the trial, `#trials=1&scale=on`, after `two_axes.py` and before `blink.py`; needs `towns.json` beside `main.js` |
| `around_here.py` | Idea 43: the trial, `#trials=1&around=on`, before `blink.py`; needs no extra file |
| `first_level.py`, `first_level_judge.py` | Idea 44: makes a Node program from the page's search, then judges its output; needs numpy |
| `first_level_lists.py`, `first_level_time.py` | Ideas 44 and 45: the rule per stop and the lists; the time for a list |
| `first_level_hours.py`, `first_level_hours_judge.py`, `first_level_cities.py` | Ideas 44 and 45: the extra time hour by hour; lists of real cities |
| `first_level_order.py` | Idea 46: order of the regions after the first level |
| `first_level_own.py`, `first_level_own_judge.py`, `first_level_own_lists.py` | Idea 47: the own region after one search, corrected, and in lists |
| `repack.py`, `slow_line.js` | Idea 48: packs finished files again and compares; time until the view is complete on a slow line |
| `order_walks.py`, `columns.py` | Idea 49: order of the stops in the tile files; arrangements of single columns |
| `slow_search.js` | Idea 50: first place by search or tap on a slow line, station files held back or not |
| `daylight.py` | Idea 51: daylight left on arrival |
| `list_record.js` | Idea 52: size of what is kept per place of a long list |
| `injections.py`, `new_rules.py`, `check_update.patch`, `check_test.py` | Idea 53: planted faults against the check of a new timetable; two more rules (the second needs the first on its path) |
| `hits.py`, `hits.c`, `hits_error.py` | 54: which rides matter for a place, and a search with only these |
| `marathon.py`, `marathon.c`, `marathon_picture.py`, `marathon_check.py` | 55: the most state capitals in a day (needs a run of `hits.py` first), the picture, and the check of its trains |
| `too_quick.py`, `drivable/`, `drivable_check.py` | 56: the list for a repair, the files for it, and the check that nothing gets earlier |
| `destripe.py`, `destripe_effect.py` | 56: names lines that are steadily too quick or too slow (any finished country, about 5 seconds for Germany), and what it does to travel times around five towns |
| `eclipse.py`, `eclipse_trains.py`, `eclipse_picture.py` | 57: the shadow of an eclipse for any points, the last train into it, and the picture |
| `symmetry.py`, `symmetry_picture.py` | 58: the mirror minute of every country's trains, and the picture |
| `conjunction.py`, `conjunction_picture.py` | 59: average waits when changing, against chance, and the map; run from their own folder |
| `view_colours.js`, `view_colours.py` | 60: the page's times in one view (`PAGE=. KEY=travel-times-v1` for the live page), painted with today's and with fitted steps |
| `web.c`, `web.py`, `web_picture.py`, `web_gaps.py` | 61: minutes between all towns (after `hits.py` has built), the tree and its picture, towns with hardly any bus |
| `fringe.py`, `fringe_twins.py`, `fringe_trips.py`, `fringe_ends.py`, `clocks.py` | 62: two files slid over each other by stop and by whole trip; trips across the Channel; Britain's coaches abroad; first departures by country |
| `print.js`, `trials/printing/printing.patch` | 63: prints the page to PDF as it is; the repair with its check |
| `first_light.js`, `phone_rule.js`, `trials/first-light/first-light.patch` | 64: phone sideways, high contrast, translation, back button, limits by device; the repair |
| `holiday.py`, `holiday_hours.py` | 65: which kind of day a holiday follows; trips per hour on Christmas Eve |
| `mirror.py`, `mirror_slow.py` | 66: ride times there and back; buses that crawl one way only |
| `farther_sooner.js`, `farther_sooner.py`, `farther_sooner.jpg` | 67: how often a known city is much farther and still quicker |
| `well.js`, `well.py`, `well_picture.py`, `well.png` | 68: the extra minutes of a home on far trips |
| `rare.py`, `rare_places.py` | 69: places with a departure on some weekdays only |
| `ring.py`, `ring.jpg`, `ring_goettingen.pdf`, `ring_frankfurt.pdf` | 70: the sheet for the paper ring; reads what `farther_sooner.js` writes |
| `living_map.js`, `living_map.py`, `living_map.png`, `living_map_goettingen.md` | 71: times from a meeting place to the stored list of cities, the picture and the table with everybody's steps |
| `edge.js`, `edge_read.py`, `edge_near.py`, `edge_through.py`, `edge_picture.py`, `edge.png` | 72: Germany with and without its neighbours' timetables, by distance to the border |
| `quickest_place.py`, `quickest_place_check.js`, `whose.py` | Idea 28: the trial, `#trials=1&nearest=on`, after the others and before `blink.py`; the check; the table |
| `rhythm.py`, `rhythm_check.js` | Idea 27: the trial, `#trials=1&rhythm=on`, before `blink.py`; the check against the page's averages needs two lines more in main.js (`lastJourneys`, `lastHours`) |
| `blink.py`, `blink_check.js` | Idea 20: the trial, `#trials=1&blink=on`; goes in last |
| `spread_play.py`, `spread_check.js` | Idea 17: the trial; stop, change of direction, dragging, together with ideas 15 and 16 |
| `shared_minima.c` | Idea 18: how many steps tiles could share |
| `summit_minutes.py`, `summits/` | Idea 16: the trial and its files |
| `summit_dump.js` with `summit_views.txt`, then `summit_all.py`, `summit_names.py`, `build_summits.mjs` | Idea 16: how those files are made. The first needs a copy of the page with `narrowestCellPoints: 1e-9` in `settings.js`, higher memory limits and `everyChunk, index, shapeAt` given out by `regionmap.js` |
| `summit_views_check.js` | Idea 16: numbers against tiles in five views, same picture without the trial |
| `summits.c`, `summits.py`, `summit_check.py`, `summit_origin.py`, `summit_picture.py` | Idea 16: summits and prominence, other days and directions, other starting places, picture |
| `labels_near.py`, `labels_pin_rule.py` | Idea 14: the pin moved by 0.5 to 10 km, and when the shifted map may be shown |
| `flat_field.py`, `flat_field_lists.py`, `flat_field_rounded.py`, `flat_field_size.py`, `flat_field_templates.py` | Idea 14: single places, lists, rounding, size, templates. Run in `FOLDER` after `flat_field_maps.sh`, which makes the maps in `FOLDER/lab` |
| `place_gaps.py` | Idea 5d: do the 8 show the tiles that some place cannot reach? |
| `region_times.js` | When everything near a place is final in the search by region. Needs a copy of the page from commit `bfde2e3` with the region files for 14 countries |
| `anchors.py`, `anchorsize.py` | Ready-made maps: the test (`CELL=7` for the smaller cells) and the size |
