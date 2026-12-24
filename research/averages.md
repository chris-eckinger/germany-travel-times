# Do people read an average rightly?

**In short (second round, 23 December 2026):** no spread on the map, but the trial "wait" should be on for everybody. It adds one line to the card: the time for whoever checks the timetable. Two of two fresh readers named that line the most helpful one.

![Card for Rostock from Hamburg, without and with the line](averages-wait.jpg)

## Second round: does a visitor need to know how much the times vary?

**Would a visitor notice it, and miss it?** On the map, no. On the card, yes, for some towns.

**Measured with our own data.** Five start places (the main stations of Berlin, Munich, Cologne, Hamburg and Leipzig), Monday to Thursday, nights left out: 366 town values, 45 minutes to 4 h 30 away. For each town: the average, and how much of it is waiting before setting out.

- Waiting is similar nearly everywhere: about 25 minutes in the middle, and for eight out of ten towns between about 15 and 35.
- Of 1,384 pairs of towns whose averages differ by 10 minutes at most, the order turned round clearly (by 10 minutes or more) in 112, that is 8%, once the waiting was left out.
- Of the ten quickest towns, eight to ten stayed the same.
- Single towns stand out. From Hamburg to Rostock 44 of 170 minutes are waiting, to Husum 17 of 162.

So a second colour or sign on the map would say nearly the same everywhere. On the card it matters for towns such as Rostock: with the timetable at hand it is reached sooner than Husum (2 h 15 against 2 h 24, at the tiles tapped), although its average is longer (3 h 00 against 2 h 41).

This counts only waiting before setting out, on the timetable. Delays are not in our data. The towns are those the page names, not a random choice.

**Read by fresh language-model helpers (not people), card for Rostock:**

| | Without the line (1 reader) | With the line (2 readers) |
|---|---|---|
| How long will you be on the way? | About 3 hours | About 2 h 15 with the timetable, 3 hours without |
| Why several times? | Time of day only | Time of day, and waiting for the next connection |
| Most helpful line | The average | "about 2 h 15 if you check the timetable" (both) |

One reader said the card does not say what the 3 h 00 assumes. All three would drop the note on Delmenhorst, the residents and the repeated line for the only place. The wording of the card is with the owner.

**What speaks against it:** one more line on a card that is already long. With several places the line counts on everybody checking the timetable. Three readers are few.

**Do people use a timetable at all?** Yes, and more of them the rarer the service:

| Source | What it says | How good |
|---|---|---|
| [traffiQ 2024](https://traffiq.de/fileadmin/user_upload/pdfs/Fachartikel/2024_traffiQ_Wie_Verkehrsunternehmen_mit_Fahrtausfaellen_umgehen_sollten_DNV_2024-05.pdf), German | With a service every 5 minutes 18% look up cancellations before every trip, every 20 minutes 53% | 500 people in Frankfurt, city transport; the question was about delays and cancellations. Passages on this read |
| Copenhagen, [Ingvardson and others 2018](https://orbit.dtu.dk/en/publications/passenger-arrival-and-waiting-time-distributions-dependent-on-tra/), English | At 5-minute intervals 43% come in time for the timetable | **Only a search summary** |

A Zurich study of 28 stops ([Lüthi and others 2007](https://research-collection.ethz.ch/handle/20.500.11850/64815)) belongs here too, but its file could not be opened.

For trips between towns, I expect nearly everybody to look. That is my conclusion from city transport, not something these studies measured.

## First round
Begun on 23 December 2026. Our times are means over the day and, with several places, over the places too. In [window-legend.md](window-legend.md) seven fresh language-model helpers (not people) read the legend. Most of them added unasked that "average" is easy to overlook, or can be taken for everybody's own trip.

## What was found

| Source | Kind | What it says for us |
|---|---|---|
| [Fernandes et al. 2018](https://doi.org/10.1145/3173574.3173718), English, results read in the second round | experiment with payment for good decisions, 408 people, about 40 decisions each | People deciding when to catch a bus did better with 50 dots, each one possible arrival, than with a single time: 97% of the best possible result, 5 points more. Ranges in words were uneven: with 60% or 99% nearly as good as 20 dots, with 85% hardly better than no range |
| [Kay et al. 2016](https://doi.org/10.1145/2858036.2858558), English, survey read in the second round | survey of 172 users of a bus app, and experiment | The app has to keep one single time, for quick decisions. Among the three things people missed most was how often a bus runs. The same dots, made for phones. Estimates scatter less than with a smooth curve |
| [Koval et al. 2024](https://doi.org/10.1109/TVCG.2024.3388517), English, results and discussion searched, not read line by line | 16 people | Possible trips as moving dots on a map, with a plot of the arrival times. People found the average, the best and the worst case. Judging from the moving dots alone was hard |
| [Korporaal et al. 2020](https://doi.org/10.3389/fcomp.2020.00032), English, results read in the second round | 34 people choosing landing sites on a map | Showing uncertainty did not make decisions more accurate (89% right), took about 2 s longer and made people a little less sure. They avoided uncertain places, even at a cost in distance |
| [Kehlbacher and others 2024](https://transp-or.epfl.ch/heart/2024/abstracts/hEART_2024_paper_2594.pdf), English, method and result read | 745 people near Hamburg, choosing a means of transport, travel times as ten dots | People called the dots understandable and helpful. Whether they really understood them was not tested |
| [Kübler et al. 2019](https://doi.org/10.1080/24694452.2019.1644992), English, method and results read | 37 students, nearly all of geography, choosing a house on 16 maps with danger zones | Weaker than the abstract sounds: all maps with uncertainty together against those without gave no reliable difference in the kind of house chosen. Within the maps that showed it, houses in the uncertain edge of a zone were chosen more often than houses clearly inside (7.3 against 4.7 of 12), also in the most dangerous zone. Paler shades may have been read as "less danger" instead of "less sure"; that is the authors' explanation, not tested |
| [Seccia 2014](https://unimap.liris.cnrs.fr/download/Master-report-juin-2014-Geoffrey.pdf), French master's thesis, results searched, not read line by line | 36 and 25 people without special knowledge, tourist places on a map | Of 25 people, 9 liked one overall sign of uncertainty best, the most for any of five versions, but only just (the next had 7, no reliable difference): not too crowded, details on a tap. Most wanted to choose what is shown |
| [Ferrer Catala 2015](https://unimap.liris.cnrs.fr/download/Memoire-de-stage-FERRER-CATALA-L.pdf), French master's thesis, results searched, not read line by line | 45 people in three groups, same application | People used the uncertainty for their choice without being told to. The group without it was faster in the first task |
| [Guo 2011](https://doi.org/10.1016/j.tra.2011.04.001), English, **only a search summary** | 18,894 trips on the London Underground | Distance on the drawn map weighed about twice as much for the choice of route as travel time |

## My judgement

- Nobody seems to have tested whether visitors understand that a time on a map is a mean over the day. That is a gap, not a proof in either direction.
- The good results are for **one trip at a time** (when does my bus come?). They speak for showing the spread on the card of a tapped tile, not on the map.
- On the map, a second message beside the time would change choices without making them more accurate (Korporaal). That is evidence against colouring the spread too. Kübler adds a warning about pale colours for "less sure": on our map a paler tile would easily be read as another travel time.
- The French theses point the same way as our page: one plain sign on the map, the rest on a tap. Their uncertainty is about whether data on places agree, not about travel times.
- After the first round nothing called for a change. The second round does: see above.

## What was searched

OpenAlex, by meaning: understanding of average travel or waiting times, single value against range; uncertainty on area and travel-time maps, user studies. By words: bus arrival / transit / travel time with uncertainty, display, quantile, interval. Web, German: "Reisezeit Durchschnitt Schwankung Darstellung Karte Nutzerstudie Verständlichkeit ÖPNV Erreichbarkeit Unsicherheit"; no study with readers found. Web, Chinese: "出行时间 不确定性 地图 可视化 用户实验 可达性 平均值 理解"; it led to Koval et al. and to a calculation for Shenzhen ([2022](https://www.dqxxkx.cn/CN/abstract/article/1560-8999/52826), only a search summary) according to which leaving out the variation of travel times makes places look better reachable than they are.

Web, one search each:

- French: "carte isochrone temps de trajet compréhension lecture utilisateurs étude enquête perception cartographie incertitude temps de parcours". It led to the two theses above. No test of isochrone maps with readers.
- Dutch: "reistijdenkaart begrijpelijkheid gebruikersonderzoek bereikbaarheidskaart openbaar vervoer weergave spreiding gemiddelde reistijd". Only accessibility studies, none on how the maps are read.
- Japanese: "時間地図 所要時間 地図表現 被験者実験 理解 等時間線図 公共交通 アクセシビリティ 可視化 評価". Ways of drawing time maps, no test of whether they are understood. According to the search summary, a [research report](https://kaken.nii.ac.jp/en/file/KAKENHI-PROJECT-20K04742/20K04742seika.pdf) describes an experiment in which people looked for routes on network maps; its text could not be read here.

So with German and Chinese, five languages besides English gave no test of whether people understand an average travel time on a map. One search per language is not proof that none exists.

**Second round**, web, one search each: English (accessibility map, average against variation, user understanding; choice of home with reliable travel times; timetable use by interval; average and percentile over departures), Chinese "公交 出行时间 可靠性 信息 呈现方式 区间 平均值 乘客 理解 实验 选择行为", Japanese "所要時間 信頼性 情報提供 表示方法 平均 幅 利用者 理解 被験者実験 経路選択", Dutch "reistijdbetrouwbaarheid informatie reizigers weergave bandbreedte gemiddelde reistijd begrip onderzoek openbaar vervoer keuze", German "Taktfrequenz Wahrnehmung Wartezeit Fernverkehr Anpassungszeit Studie". Again no test of an average travel time on a map, and none that shows variation to people choosing a home. Kübler 2019 was abstract only then; method and results were read on 24 December 2026.
