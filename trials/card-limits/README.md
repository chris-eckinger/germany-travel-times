# The open card without limits on the number of places

Question: can everything on the card work for any number of places, for one chosen spot? Read in fd979e4b (claude/equal-countries-ui, "page" below) and ec3875cf (claude/redesign-trial, "redesign"). Nothing on the page is changed.

## Answer

Yes, with no group of limits left. One search from the chosen spot, the other way round, gives the trips of all places at once. `web/listweek.js` does this already for the other days of a long list, but keeps only the minutes per hour. A second step follows all these trips through the timetable at once and tells trains, changes and walks.

## The entries

Limits are written laptop / phone. "Trips": the search from the spot. "Following": the second step.

| Entry | Limit today | Real reason | For 49 places and one spot |
|---|---|---|---|
| Time of each place | all named up to 6 on the short card, up to 12 / 6 opened; above that the 3 nearest and 3 farthest | room on the card | there already; only the layout |
| Clock times (redesign) | 12 / 6; above 6 for the three nearest and farthest | a long list keeps no trips | trips |
| Hour by hour | none | | works |
| The four kinds of day | none | | works |
| Rhythm | 1 place | our choice: a rhythm belongs to one connection | trips, if wanted for each place |
| Last trip | 6 / 6 | our choice; one search per place for the note on tight changes | trips, and one more search with longer changes |
| What makes it slow: wait, walk, on the way | 12 / 6 | a long list keeps no trips | wait: trips. Walk at the spot: following |
| Where does the time go? (button) | 12 / 6 | one following per place | following, once for all |
| What if a line didn't run? (button) | 12 / 6 | one search per place without its line | one search per line, or a single one for the line used most; see "Without a line" |
| A day out | 1 place; several have "Time together" | our choice | not needed |
| Time together | 12 / 6 | two searches per place | trips, both directions |
| Way back | 6 / 6 | our choice; one search per place | trips, other direction |
| When should it end? | 6 / 6 | the same | the same trips as the way back |
| Who shares the ride? | 2 to 6 | our choice; needs every place's times at up to 400 stations | who sits in the same train: following. Who could join by leaving earlier is left out from 7 places on (decided) |
| How many travel together? (redesign) | from 5 up, no upper limit | | works; took 24 to 31 s for 49 places in an earlier test |
| All there by 22:00 (redesign) | 12 / 6 | a long list keeps no trips | trips |
| An evening, a day out or stay the night; before sunset; arriving the same day (redesign) | 12 / 6 | the same | trips |

Not on the card, but with the same limits: the slider of each place, "Longest trip" and fairness as map colours (12 / 6), and the map by hour of arrival (6 / 3). There every tile needs every place, so memory is the real reason. The search from one spot does not help.

## Is it exact?

Compared with each place's own search, trip by trip (setting out and arriving, to the second), for trips that set out within the day:

| | Spots | Trips | Different | Hourly minutes different |
|---|---|---|---|---|
| 12 places in five countries, "to the places", Friday | 6 | 1,661 | 0 | 0 |
| 12 places in five countries, "from the places", Monday to Thursday | 5 | 1,325 | 0 | 0 |
| 8 places, D-Ticket | 5 | 704 | 0 | 0 |
| 6 places, 15 more minutes for each change | 5 | 563 | 1 trip arrives a minute earlier | 0 |
| 6 places, phone size | 3 | 442 | 0 | 0 |

## What it costs

Chromium on one machine; phone size means the page for phones, not a real phone. The map was finished before.

| | One search: middle, longest | Page while searching, highest | Page while opening, highest |
|---|---|---|---|
| 49 places, phone size | 1.9 s, 3.1 s | 1,736 MB | 2,008 MB |
| 49 places, laptop | 1.7 s, 2.5 s | 2,163 MB | 2,298 MB |
| 6 places, phone size | 2.0 s, 3.2 s | 1,492 MB | 1,338 MB |
| 12 places, laptop | 3.0 to 6.8 | 1.9 to 4.0 | 7.0 to 14.0 | 9.7 to 19.0 | 2,982 MB | 1,829 MB |
| 12 places, laptop, search with one helper instead of three | 3.0 s, 9.0 s | 2,579 MB | 1,695 MB |

- 49 places: 5 spots, both directions. The others: 3 spots, both directions, one run. In the runs for exactness 12 places on a laptop reached up to 3,088 MB.
- Following all trips of 49 places (1,009 to 1,316 trips): 3.4 to 4.3 s in 8 tries; every trip was found. The following itself took up to 86 MB.
- All of it for one tap on phone size, with 49 places: both directions, one search with longer changes and the following, about 10 to 13 s after the map is finished. This is the sum of the parts, not a run. The clock times come first, after 2 to 3 s.

## Where it does not hold by itself

- **After midnight** the two ways cut the list differently: one keeps a single trip after the end of the day, the other a whole tail. The page has to cut both by one rule.
- **The walk at the spot** is not in the search from the spot, only in the following.
- **Who could join by leaving earlier** is no quickest trip of anybody, so the following cannot see it. It needs one run over the whole list. Decided: from 7 places on the card names only who sits in the same train anyway.
- **Before the map is finished** nothing for the spot is searched today. With a long list that wait is much longer than the search itself.
- **Few places on a laptop** are the memory problem, not many: the places' own times are still held while the second search loads its timetables. One helper instead of three saved about 240 MB in one comparison.
- **Mobile data:** what the search loads beyond the map was not measured. Other days need other timetables. The page asks first today and should go on doing so.

## Without a line

One worker (`tracegroup.js`, a trial) searches from the spot, follows all trips, finds the line each place uses most at the spot, and searches again from the spot without it. Phone size, 49 places, seconds from pressing the button. The first 5 s or so are the search and the following, which other entries need too.

| Spot | Direction | Lines | Each place without its own most used line | All places without the one line used most |
|---|---|---|---|---|
| Fulda | from | 15 | 31.4 s | 8.6 s |
| Winterberg | from | 7 | 16.9 and 18.4 s | 8.3 and 8.6 s |
| Uckermark | from | 5 | 13.2 and 13.1 s | 8.1 and 7.3 s |
| Husum | from | 3 | 10.3 s | 7.6 s |
| Fulda | to | 13 | 21.5 s | 7.9 s |
| Husum | to | 2 | 8.2 s | 7.3 s |

- One more line costs 1.2 to 1.8 s, one line for all places 2.2 to 3.1 s. The page reached 1,538 MB at most, below the 1,978 to 2,215 MB of opening the list.
- Naming only the three places hit hardest saves no search: to know them, all have to be worked out. What makes it cheaper is asking about **one line for all**.
- The two questions have different answers. Winterberg: 21 minutes more on average when each place loses its own line, 5 when all lose the same one. In Fulda the most used line carries only 15 to 23% of the trips.

Compared with each place's own search, five times (Fulda, Winterberg twice, Husum, Uckermark "from", Fulda "to"; the lists hold 47 to 49 different places):

- The time before and the line used most are the same for every place.
- The time without the line is the same for every place in Fulda "to", Husum and Uckermark, for 46 of 47 in Fulda "from" and for 38 of 47 in Winterberg. The other nine there are 2 to 19 minutes longer in the new way.
- **The new way is right there, and the page of today is too low.** Today the line is taken out only in the last step, the search around the spot. A trip can still use it earlier on its way. With the line taken out in every step, the own searches of Winterberg give the same as the new way for 47 of 47, and those of Fulda "to" for 36 of the 36 that could be checked.

## The same trains?

Not always. Each trip sets out and arrives at the same time, but often several chains of trains are equally quick, and the two searches choose differently between them. The whole chain was the same for 6 to 62% of the trips.
The first and the last vehicle were always the same (checked in Winterberg "from", 1,393 trips, and Fulda "to", 1,637). So only the middle of a trip differs, and both versions are true ways to travel.
For 4 to 6% of the trips "from the places" there was no partner with exactly the same two times. In Winterberg all 59 of them had one with the same departure or the same arrival.

For "Who shares the ride?" this means: the last train to the spot is sure. A shared train in the middle can be missed when two people are given different, equally quick chains.

## Not tested

D-Ticket, longer changes and laptop size for "Without a line"; the one place in Fulda "from" that differs by a minute.

Real phones, Firefox and Safari; longer changes and D-Ticket with 49 places; spots outside Germany other than Strasbourg.

## Built: `web/spottrips.js`

The calculation is in the page's code as `regionMap.spotTrips`; the card of the new design uses it (`web/storycard.js`). The head of the file says what can be asked for. Check: `node checks/site/spot_trips_check.js <served folder> trial/ [laptop|phone] [places=49] [direction=from|to] [kind=weekday] [spots=4]`.

Seconds after the tap, with the map finished; three spots each (two with one place), one run. "Trips": the clock times in the direction of the map and the way back. "Split": waiting, riding, changing, on foot, and who sits in the same vehicle. "Safer": both directions with 15 more minutes for each change.

| | Trips | Way back | Split | Safer | Page at most | While opening |
|---|---|---|---|---|---|---|
| 49 places, laptop | 2.4 to 2.5 | 3.8 to 4.3 | 7.9 to 9.2 | 11.3 to 13.5 | 1,941 MB | 2,135 MB |
| 49 places, phone size | 2.5 to 3.7 | 4.5 to 5.7 | 8.8 to 11.0 | 13.0 to 16.3 | 1,735 MB | 2,077 MB |
| 12 places, laptop | 2.6 to 12.9 | 3.3 to 11.2 | 9.0 to 21.3 | 14.3 to 29.9 | 3,065 MB | 1,785 MB |
| 6 places, phone size | 1.5 to 3.9 | 2.6 to 4.4 | 6.3 to 8.4 | 9.8 to 12.2 | 1,465 MB | 1,334 MB |
| 1 place, laptop | 0.2 to 0.3 | 1.7 | 6.1 to 6.8 | 8.9 to 9.4 | 1,684 MB | 1,012 MB |

- 2,376 trips of short lists were compared with the places' own searches: none different. In every run the split adds up to the time, and each hour's mean from the trips is the engine's.
- One rule over midnight, both ways: what leaves after 24:00 is one trip at 24:00, with its arrival but without its time of leaving.
- With 12 places the first version took up to 30 s: small calculations waited up to 6 s behind the map's own tiles. They now go first, the map's search worker is used where it is free, and all searches have the usual number of helpers (one instead of three saved only 60 to 140 MB). The row of 12 places is from after that change (12 runs), the others from before.
- The 3 GB with 12 places are the map's: moving it takes 2,887 MB without any question.
- Shared rides go by the number of the vehicle in the timetable, so none is named that isn't one. A vehicle whose two halves stand in the timetables of two countries can be missed.
- A rule that prefers the same train among equally quick ones named exactly the same pairs of people (49 places, three spots, both directions). It is left out.

### Against the searches of today's card

Seconds after the tap until the split is there / until the last trips with longer changes are there. Three spots, two runs each. Today's card asks for these behind several buttons; here they were asked for one after the other in the same order.

| | Today | New |
|---|---|---|
| 1 place, laptop | 4.4 to 5.9 / 7.4 to 10.7 | 4.4 to 6.5 / 6.5 to 9.6 |
| 1 place, phone size | 4.6 to 6.3 / 9.0 to 11.8 | 5.7 to 7.8 / 9.0 to 11.7 |
| 2 places, laptop | 7.8 to 11.3 / 11.1 to 16.3 | 4.5 to 7.0 / 6.6 to 10.1 |
| 2 places, phone size | 8.5 to 11.3 / 12.5 to 17.3 | 5.5 to 8.8 / 8.8 to 13.5 |
| 3 places, laptop | 11.7 to 15.7 / 14.8 to 21.4 | 5.1 to 9.0 / 7.6 to 12.2 |
| 3 places, phone size | 14.0 to 17.8 / 18.5 to 24.1 | 6.3 to 9.0 / 9.7 to 14.0 |

### 12 places treated like a long list (`severalMostPlaces: 6`), a trial

Page at most 1,394 to 1,901 MB instead of 2,277 to 2,982, everything within 10 to 15 s. What it would cost and bring in the new design (laptop, 12 places, two runs each):

| | As today | Like a long list |
|---|---|---|
| First colours | 4.0 to 4.1 s | 9.6 to 10.5 s |
| Opening, all done | 37.6 to 39.2 s | 17.0 to 18.4 s |
| Another day | 26.2 to 28.4 s | 10.0 to 11.4 s |
| Other direction | 33.0 to 33.2 s | 11.0 s |
| Moving the map | 0.7 to 7.1 s | 0.7 to 6.7 s |
| Another weight | 0.7 s | 2.3 to 2.4 s |
| Page at most | 3,855 MB | 1,987 MB |
| Values on 2,537 tiles | | none different |
| Box beside the mouse | | the same |
| Card | all 12 places with bars, at once | the nearest and the farthest three; at the first spot tapped still empty after 2.5 s |
| Line "1 h 03 more than ..." | there | missing 3.5 s after the tap |
| A slider for each place | there | gone |
| "Longest trip" | there | gone |

The times beside the bold names showed in neither at the zoom that was looked at; in the code (`regionmap.js`) long lists have none.

So the limit stays at 12. Not tried: calculating 7 to 12 places in one pass like a long list and still keeping the hours of each place for the tiles in view.

### In the card: the other days beside the following of the trips

The card also searches three other days. They waited until the trips were followed, which keeps only one core busy; now they go beside it. Seconds from "More" to the last visible answer, three spots, one run:

| | Before | After | Page at most before, after |
|---|---|---|---|
| 1 place, laptop | 8.5 to 11.4 | 6.1 to 8.8 | 2,664 MB, 2,648 MB |
| 3 places, laptop | 8.9 to 13.2 | 7.0 to 10.4 | 3,129 MB, 2,939 MB |
| 49 places, laptop | 14.2 to 16.8 | 10.9 to 14.2 | 2,943 MB, 2,068 MB |
| 1 place, phone size | 10.2 to 12.1 | 8.4 to 10.3 | 1,259 MB, 1,279 MB |
| 3 places, phone size | 11.1 to 14.1 | 8.7 to 10.4 | 1,421 MB, 1,430 MB |
| 49 places, phone size | 15.4 to 24.3 | 11.6 to 18.4 | 1,423 MB, 1,502 MB |

The split itself can come later that way: usually by up to 1.4 s, at two spots on the laptop by 1.8 and 2.7 s.
