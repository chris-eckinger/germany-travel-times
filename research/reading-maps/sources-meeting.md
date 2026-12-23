# B. Choosing a meeting place for several people
Written 23 Dec 2026. Reading depth is marked per source: FULL = full text read, PARTS, ABSTRACT, SNIPPET (only a search-result summary seen), PAGE (public product page, read through a page summariser; I did not operate the tools).
"Own reasoning" marks anything that is not in a source.

## Short answer
- **What friends really do fits the mean best in most of the work, but not in all of it (see 3b, found later).** Three data sets on real joint outings (two different Tokyo surveys, one Zurich). In the two that compared average, minimum and maximum travel (Han, Ji), the group AVERAGE fitted best; in the third, adding the others' average to one's own time clearly improved the model. In the two studies I read that measured spread, uneven travel was not avoided at a given average (Ji says Han found the same; I did not check that in Han).
- **What people say when asked about fairness is the opposite.** In a hypothetical experiment (315 people) they preferred equally shared losses even when the group total was worse, and more so for travel costs than for benefits.
- So: keep the mean as the colour, but make the spread visible (each person's time), because that is what gets argued about. A switch to "longest trip" is a well-precedented extra, not a proven need.
- **No study was found that tested a coloured group map against a list, or that tested mean against longest-trip maps with users.** Everything about the interface below is inference.

## (a) What people do and prefer

### Direct evidence on place choice
1. **Arentze 2015, J. Transport Geography 48:76-84.** English. ABSTRACT. https://ideas.repec.org/a/eee/jotrge/v48y2015icp76-84.html
   - Experiment, 315 members of a (Dutch-authored) national panel, simulated groups, discrete mixture model.
   - Prefer places where losses are shared equally even if the group outcome is worse. Asymmetric: compromise matters more for travel cost than for attractiveness. Large differences between people.
   - Limits: hypothetical, anonymous group members (criticism in Parady et al. below). Effect sizes not seen (paywalled).
2. **Han, Luo, Parady, Takami, Chikaraishi, Harata 2023, J. Transport Geography 111:103672.** English, Tokyo. Preprint, main tables READ. https://arxiv.org/pdf/2302.11400
   - Real eating-out trips: 57 respondents, 101 groups, 261 observations.
   - Fit (adjusted rho2): group average 0.263, median 0.239, minimum 0.230, own time 0.172, maximum 0.158. Group average raised the fitting factor by 49% over own time; maximum by 6%, and maximum predicted slightly fewer choices correctly than own time (-3%).
   - Counter-signal: the elasticity for the maximum (-3.41) is second only to the average (-3.88), so the authors do think the worst-off member weighs in.
   - Limits: small; other members' modes were predicted, not observed; 119 candidate zones.
3. **Gramsch-Calvo, Okamura, Takami, Oyama, Chikaraishi, Axhausen, Parady 2025, J. Transport Geography 129:104429.** English, Tokyo. 2024 working-paper version read in FULL, plus abstract of the published version. https://doi.org/10.1016/j.jtrangeo.2025.104429
   - 217 existing friend groups of 3-5 (816 people, mostly students) really chose a restaurant and went there. 751 people in the model, 981 restaurants.
   - Published version: a person on average travels 1 extra minute to cut the others' (harmonic) mean by 0.43 min. The further someone already travels compared with the rest, the less they are willing to add.
   - Own arithmetic: groups average 3.76 people, so 0.43 min for each of about 2.8 others is about 1.2 person-minutes saved per minute given. That is close to a plain sum/mean, not strongly selfish or strongly egalitarian. (Rough: harmonic mean is not the arithmetic mean.)
   - Working-paper version: coefficient for the standard deviation of the others' times is POSITIVE (+0.84, s.e. 0.14), i.e. uneven trips were not avoided at a given average. The authors still call the decreasing willingness "a measure of fairness".
   - Limits: male students, one city, everybody by rail; logs of time are used, which may by itself produce a positive spread term (own reasoning).
   **3b. Same survey, Japanese paper in City Planning journal 59(3), 2024** (都市計画論文集). Japanese. Main tables READ. https://www.jstage.jst.go.jp/article/journalcpij/59/3/59_6010/_article/-char/ja/
   - 216 of the same 217 groups. A model with the group's LONGEST time and one with its AVERAGE fitted equally well (log-likelihood -225.68 and -225.83; adjusted rho2 0.235 both). Unequal trip times raised the chance of a place being chosen.
   - So real behaviour does not clearly favour the average over the longest trip. This contradicts Han (2), where the maximum fitted worst.
4. **Ji, Gramsch-Calvo, Axhausen (Moeckel, Parady) 2024, "Meet me halfway", ETH working paper 1892.** English, Zurich. PARTS READ. https://doi.org/10.3929/ethz-b-000689219
   - 2210 observations of pairs' usual leisure places. Average distance beat minimum and maximum as the group measure.
   - Range between the two people positive (+0.50, s.e. 0.09) for out-of-home places: one person is usually closer. Chosen places cluster near one person's home, with only a slight bump at the halfway point. 27% of destinations were one of the two homes.
   - Same-age pairs are more even; in pairs 20+ years apart the older one travels more. Long and close relationships tolerate more distance.
   - Limits: pairs only, habitual places only, distances not times.
5. **Parady, Oyama, Chikaraishi 2023/2025, Transportation 52:413-437 (x-GDP method).** English. PARTS READ. https://link.springer.com/article/10.1007/s11116-023-10426-9
   - Same 816 people. In under 12% of groups everyone's first choice was chosen; in 17-20% nobody's was. One chat excerpt shows one insistent member steering the group while others say "I don't mind".
   - Fixed schedules anchor the place: candidates were all proposed around the member who had to work until 19:00.
   - Good transit access for the GROUP was rated 6-7 out of 7 by 76.7%, for ONESELF by 59.3%. Restaurant quality was named as a reason by 78.8% of groups, accessibility by 57.1%: the place itself counts at least as much as the trip.

### Background: fairness in general
6. **Engelmann & Strobel 2004 (AER)** https://ideas.repec.org/a/aea/aecrev/v94y2004i4p857-869.html (SNIPPET): efficiency and helping the worst-off explain choices better than dislike of inequality. **Fehr, Naef, Schmidt reply** https://epub.ub.uni-muenchen.de/725/1/Fehr-Naef-Sc (PARTS READ): that holds for economics students only. In one game 57.8% of 109 Munich economics students chose the efficient option; of 83 non-economists 25% did and 54% chose the most equal one; 162 Zurich non-economists: 33% vs 52%. Money, not travel, and roughly a third to a half on each side. **There is no single rule that suits everybody.**
7. **Mouter, van Cranenburgh, van Wee 2017, J. Transport Geography 60:217-230.** Dutch citizens. ABSTRACT. https://ideas.repec.org/a/eee/jotrge/v60y2017icp217-230.html . A "vast majority" strongly prefers regionally equal travel-time savings; much less so for safety. About public investment, not friends. A search snippet for a related stated-choice paper: people give up 2.3 min of total savings for 1 min less gap (SNIPPET, source paper not opened).

### Group recommenders
8. **Masthoff 2004** (TV programmes) https://abdn.elsevierpure.com/en/publications/group-modeling-selecting-a-sequence-of-television-items-to-suit-a/ (ABSTRACT/SNIPPET; PDF refused): people choosing for a group use average, average without misery, and least misery, and care about avoiding misery. Sample size not seen.
9. **Barile et al. 2023, UMUAI** https://link.springer.com/content/pdf/10.1007/s11257-023-09363-0.pdf (PARTS READ). Two online studies, N=399 and N=288. **Contradictory on least misery**: in the first it was seen as fairer than majority and approval voting; in the second it was less fair than "take turns" and worse than additive for consensus. Additive (= mean) is the safe choice for groups with a lone outlier or wide disagreement. **Text explaining the rule brought no benefit.** The authors note that an earlier study (Tran et al. 2019) had least misery consistently worst.
10. **Dokoupil & Peska 2025, UMAP** https://doi.org/10.1145/3699682.3728335 (ABSTRACT): judging whether a group recommendation is fair is too hard for people without extra numbers. Supports showing numbers rather than the word "fair". Partial tension with 9 (numbers help, sentences about the rule do not).
11. **Waterschoot et al. 2026, RecSys** https://doi.org/10.1145/3773078.3831775 (ABSTRACT), n=284: switching the rule to fit the group beat fixed rules on satisfaction and consensus.
12. **Emamgholizadeh, Delic, Ricci 2024** https://doi.org/10.1145/3639710 (ABSTRACT), 282 people in 79 groups: no standard rule predicts real group choices as well as a learned one.
13. **Atas et al. 2019** https://doi.org/10.1145/3320435.3320436 (ABSTRACT): least misery best at predicting in a constraint-based setting. Evidence for least misery, against 2 and 4, but not about travel.

### Anchoring
- No study on anchoring in meeting-place choice found. General: early speakers weigh more in models of deliberation; groups anchor too, less if accountable (de Wilde et al. 2018, https://openaccess.leidenuniv.nl/bitstream/handle/1887/69275/de_Wilde_et_al_JESP_2018_T.pdf?sequence=1, SNIPPET). Finding 5 is the only on-topic illustration.
- Own reasoning: a map with no single "best" pin avoids handing the group one anchor; so does not announcing a winner. This fits the owner's rule, but it is untested.

## (b) Algorithms and what fairness costs
1. **Czioska, Trifunovic, Dennisen, Sester 2017** (ride-sharing meeting points, Braunschweig, real timetable + driver) https://arxiv.org/pdf/1709.08489 . English, German authors. PARTS READ. **The only measured price of fairness with public transport I found.** 10,000 simulated runs per size:

   | passengers + driver | same place under both rules | extra total time for the fair rule, when they differ | longest trip, total rule | longest trip, fair rule |
   |---|---|---|---|---|
   | 1 | 59% | 12:29 | 19:33 | 9:20 |
   | 2 | 31% | 5:32 | 34:04 | 26:16 |
   | 3 | 30% | 4:30 | 38:25 | 31:11 |
   | 4 | 29% | 3:57 | 41:14 | 34:37 |

   The row label for column 3 is "average lateness"; the text calls it "enlarged total travel time". So the fair rule usually picks a different place, takes 7-10 min off the longest trip and costs 4-12 min in total. City scale, one member driving: do not carry the minutes over to Europe.
2. **Yan, Zhao, Ng, "Efficient processing of optimal meeting point queries"** https://homes.luddy.indiana.edu/yanda/papers/kais13.pdf (PARTS READ): min-sum = least total; min-max = everybody has arrived soonest (if all leave together). Their example: longest walk 9 km vs 6 km.
3. **"Optimal Meeting Points for Public Transit Users", MDM 2018** https://www.aminer.cn/pub/5b67b46417c44aac1c8619c1/optimal-meeting-points-for-public-transit-users (SNIPPET): exact SUM and MAX versions; the choice of rule is left to the group.
4. **Baudru & Bersini 2024** (fair car-share meeting points, Brussels) https://www.scitepress.org/Papers/2024/127191/127191.pdf (PARTS): heuristic for fairness-defined points. **Tesfaye et al. 2020/21** group reachability on timetables (SNIPPET). **Trip-based group nearest neighbour** https://arxiv.org/pdf/2509.00173 (SNIPPET): counts detour from a planned trip, not a trip from home.
5. **Bertsimas, Farias, Trichakis 2011, "The Price of Fairness"** https://www.mit.edu/~dbertsim/papers/Fairness/The%20Price%20of%20Fairness.pdf (SNIPPET): worst-case loss depends only on the number of people and is small for few. Theory for convex problems; a map of tiles is not convex, so only a hint.
6. Vocabulary: p-median (sum), p-center (max), cent-dian / ordered median (a blend), envy, Gini, group/aggregate nearest neighbour, isochrone intersection. No usable real-data percentage for p-center vs p-median found.
7. **Own reasoning, important for a mean map with TWO people.** Along a line between A and B the sum of the two times is about constant, so the mean is flat, and it dips at A's and B's homes and at big hubs, where one person has almost no trip. A mean map therefore tends to paint "go to one person's place" as best. That matches real behaviour (Zurich: 27% at a home, clustering near one home) but is not what someone who typed two addresses to "meet in the middle" expects. With three or more people the mean has a clearer centre, but a majority in one city pulls it there completely; one person far away then hardly matters.
8. Own reasoning: with the 24 h rule for hours without a connection, one person with poor night service can dominate the mean, so this mean partly behaves like a "misery" rule already.
9. Suggested check, since done (results in `../reading-maps.md`): compute mean-best and longest-trip-best tiles for some hundred random groups from the product's own data. That would give the first real price of fairness for this scale.

## (c) Tools
None of the tools below shows a full field of values for all places averaged over the day. None was seen to offer time of day. "Not stated" means the page did not say.

| Tool | Shows | Per-person times | Fairness | Public transport | Better than a coloured mean map |
|---|---|---|---|---|---|
| **Meetie London** 2017, Android, current state unknown. PAGE https://www.timeout.com/london/blog/this-tube-app-helps-you-and-your-mates-find-the-ideal-meeting-spot-062717 | one station + things to do | not stated | **slider: least total <-> most equal** | Tube, Overground, DLR | only tool found that lets the group set the trade-off |
| **Metro Meeting Point**, Paris 2013. PAGE https://www.r-bloggers.com/2013/03/find-the-fairest-place-to-meet-on-the-paris-metro/ | one station | not stated | smallest longest trip, counted in stops | metro | one answer |
| **MeetEven** 2026. News article https://dailynewshungary.com/budapest-ideal-meeting-point-european-travel | city ranking | times quoted | **smallest longest trip, ties by balance** | flights only | cross-Europe; in 390 of 435 city pairs the two times were within 12 min |
| **Where2Meet**. PAGE https://www.producthunt.com/posts/where2meet-2 | live shared map, venues, votes | **yes, for each person** | compares times, no rule | asked about, not clear | shows who travels how long; shared link, no account; voting |
| **Midway**. PAGE https://www.producthunt.com/p/midway-find-a-perfect-halfway-to-meet/midway-2 | swiped venues | not stated | equal time | yes | venues. A user disliked choosing a venue before seeing the map |
| **WhatsHalfway**. PAGE https://www.whatshalfway.com/ | map + venues, several people | not stated; e-mails each their directions | midpoint by time or distance | mode choice, transit not confirmed | venues, directions for each |
| **MeetWays**. PAGE https://www.meetways.com/ | list of venues, two addresses | not stated | midpoint | yes | venues, reviews |
| **Mapnificent**. Site https://www.mapnificent.net/ + press SNIPPET https://econ.st/iN9Zpc | overlap of reachable areas | no | everyone within X min (a hard limit) | yes, about 30 cities/regions | simple yes/no; needs a limit set by the visitor, which had not been discussed with the owner (corrected 23 Dec) |
| **Targomo, TravelTime APIs, Mapbox demo** (SNIPPET) https://docs.traveltime.com/api/reference/time-map | overlap or union of areas | no | hard limit | TravelTime yes | building blocks |
| **Smappen** (SNIPPET) https://www.smappen.com/travel-time-map/ | areas from one address | no | none found | not confirmed | - |
| **Citymapper "Meet me somewhere"** https://citymapper.com/meet, https://thenextweb.com/news/citymapper-adds-meet-somewhere-feature-native-android-app (SNIPPET) | share a place, others get their route | own route | none: does not compute a middle | yes | last step after choosing |
| **PinMusubi** (JP), last update 2021. PAGE https://apps.apple.com/us/app/id1489074206 | pin at the midpoint + spots, up to 10 places | **yes** | geometric midpoint | transfer guidance | per-person times, venues |
| **MeetingSpot** (JP). PAGE https://apps.apple.com/jp/app/id6738500895 | up to 3 places | not stated | times as equal as possible; warns above 5 people | not stated | venues open at that hour |
| **集GO!!** (JP, 2011). PAGE https://www.lifehacker.jp/article/110918shugo/ | overlapping circles | no | equal distance | no | - |
| **集まるなう** (JP), SNIPPET | station, Kanto only | ? | midpoint | rail | - |
| **中间见** (CN mini-program, 2019). PAGE https://www.ifanr.com/minapp/1169015 | middle area + 5 venue types | no | similar distance | not stated | friends join by invitation; article says poor at long distance |
| **MeetSpot** (CN, open source, Amap). PAGE https://github.com/coderedeng/MeetSpot | venue ranking around centroid | no | calls the geometric centre fair | no | venues. Its accuracy claim is its own, unverified |
| **Tencent tutorial** (CN). PAGE https://lbs.qq.com/article?id=1280 | map with lines from each start + one pin | **yes, in text** | least total driving distance | no | lines tie each person to the place |

- Not found on public pages: a native fair-place function in Amap, Baidu, Meituan, NAVITIME, Ekispert, Jorudan, or a German, Dutch or French public-transport tool beyond Paris 2013. "Not found" is not "does not exist"; the search tool is US-based. "みんなの真ん中" gave no page.
- German: a Regensburg HCI idea page about picking a meeting TIME that fits trains (https://hci.uni-regensburg.de/thoughts/public_transport_aware_meeting_planner, SNIPPET; site closed for the winter break). VBB "Erreichbarkeit" colours travel time for one start only (SNIPPET).
- An open-source London map colours the city by transit time from several postcodes (https://awesome.ecosyste.ms/projects/github.com%2Fjonas-scholz123%2Ftravel-time, SNIPPET). Closest relative found; how it combines people was not visible.
- **Pattern:** tools end in one pin or a few venues; the word "fair" nearly always means the longest trip or equal trips, never the mean. A mean map should not call itself fair.
- What tools do that a mean map does not: (1) per-person times, (2) a named place or venue, (3) sending each their route, (4) voting.

### Academic prototypes
- **Bilogrevic et al. 2014, IEEE TIFS 9(7)** https://sprite.utsa.edu/publications/articles/bilogrevicTIFS14.pdf (PARTS READ). Lab study with 35 people, mostly men of 20-25, prototype in groups of 5; the rule was smallest longest distance (assumed, not tested against others). 54% of their meetings are groups of 4, 29% of 6. 88% worried about location data being misused by third parties; 71% valued that their preferred place stayed hidden from the others. **Supports keeping places on the device; also a caution for shared links that contain home addresses.**
- **SocialDining** (Gartrell et al., Colorado, 2014) field use by 11 groups, over 100 invitations (SNIPPET; PDF did not load). Found no fairness result.
- **Arakawa, Maruyama, Terada** (JP, IPSJ 77) https://ipsj.ixsq.nii.ac.jp/record/164907/files/IPSJ-Z77-6Z-01.pdf (PARTS): lets users set each person's SHARE of the movement and ranks places. Simulation only. Same idea as weights.
- **Takahashi & Fukuta 2024** (JP, IPSJ 86) https://ipsj.ixsq.nii.ac.jp/record/236308/files/IPSJ-Z86-7W-06.pdf (SNIPPET): what counts as fair differs between people and emerges in discussion.
- V2EX thread 2019 (CN) https://www.v2ex.com/t/528263 (PAGE, anecdote): programmers ask for the least total; one says nine people here and one 1000 km away means the one travels; others say venue and taste matter more than the formula.

## Contradictions
- **Stated vs real**: Arentze (equal shares wanted) vs Gramsch-Calvo / Ji (inequality not avoided) and Han (average fits, maximum does not). Possible reasons, own reasoning: hypothetical strangers vs friends who take turns; restaurants and stations cluster near somebody; student samples; model form. The three real-behaviour papers have overlapping authors.
- **Least misery**: good in Barile study 1 and Atas, poor in Barile study 2 and Tran.
- **Maximum time**: worst model fit in Han, yet second-highest elasticity.
- **Explaining**: explanations of the rule did nothing (Barile) but helped in Tran 2019 (https://doi.org/10.1145/3320435.3320437, ABSTRACT); numbers seem to matter (Dokoupil).

## What this suggests for the page (inference)
1. Keep the mean as the default colour. It is the best-supported single measure of real choices.
2. On tapping a tile, show each person's own time next to the mean. Strongest single addition: every fairness argument needs it, and it costs few words.
3. If one option is added, make it "longest trip" instead of "average". One switch, not a slider: the slider has one precedent and no evaluation.
4. Do not print "fair", "best" or "middle" on the mean map.
5. With exactly two places, expect the pale areas at the homes and hubs. Test with users whether that reads as a mistake.
6. Weights already let a group favour someone (age, children, whose turn it is). People do this in reality.
7. How often mean and longest trip disagree has since been counted on the page's own data (`../reading-maps.md`).

## Search log
| Where | Words | Lang | Useful |
|---|---|---|---|
| OpenAlex semantic | experiment or survey on how groups choose a meeting location: fairness versus total travel time | en | yes (Han, Gramsch-Calvo) |
| OpenAlex keyword | "meeting location" / "meeting point" / "joint activity location" + fairness / equity / stated choice + travel | en | yes (Arentze) |
| OpenAlex semantic ×2 | joint leisure location choice; group recommendation aggregation | en | no (throttled, not repeated) |
| OpenAlex keyword | "group recommender" + user study + aggregation + fairness/least misery | en | yes |
| OpenAlex keyword | "optimal / fair meeting point", "fair rendez-vous" + privacy / transit / user study | en | little (Bilogrevic) |
| Web | experiment meeting point fairness vs efficiency | en | yes (Czioska, Arentze slides) |
| Web | Gramsch-Calvo Axhausen; Arentze social preferences; Han Luo Parady group-level impedance | en | yes |
| Web | Masthoff strategies; Engelmann Strobel + facility location experiment | en | yes / no lab study on location |
| Web | facility location subjects Rawls utilitarian; price of fairness p-center p-median; Bertsimas | en | little |
| Web | group nearest neighbor transit meeting point (2 variants) | en | some |
| Web | Bilogrevic; SocialDining; location-aware group restaurant; Mouter; first-proposal anchoring; conference location tools | en | partly |
| Web | London tube meet in the middle; WhatsHalfway MeetWays; Mapnificent intersection; Citymapper meet; TravelTime/Smappen; MeetEven; cities by train | en | yes |
| Web | 公平会面点 公共交通 多人…; 多人聚会选址 小程序…; 聚会 地铁站 选址 工具…; 组最近邻查询 公平 汇合点… | zh | some tools, no user study |
| Web | 集合駅 公平 中間駅…; 複数人 中間地点 駅…; 乗換案内 中間駅…; 集合場所 決定 支援 公平性 評価実験 | ja | some tools, no user study |
| Web | Treffpunkt in der Mitte finden Bahn; Treffpunkt berechnen ÖPNV; Mitte finden Treffpunkt App | de | almost nothing |
| Web | point de rendez-vous équitable; où se retrouver à mi-chemin métro | fr | Paris metro app |
| Web | ontmoetingsplek halverwege openbaar vervoer | nl | no |

## Dead ends and gaps
- Refused or missing: Arentze slides at BOKU, Masthoff PDF, Dokoupil PDF, Mouter PDF, SocialDining PDF, "Somewhere in the Middle" app page.
- CNKI and CiNii were not searched directly. Added later: 群组推荐 公平性 会面点 出行时间 (zh, nothing on meeting places with users) and 共同活動 目的地選択 会食場所 (ja, found 3b). Chinese coverage stays thin.
- Not covered properly: Carrasco, Timmermans' wider work, ordered-median theory.
- No user study found of any public meeting-point tool, and none of a multi-origin travel-time map.
