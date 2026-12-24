# C. Choosing where to live, comparable tools, phones, loading in steps

Research to 23 December 2026. Reading depth is marked per source:
[PARTS] parts of the original read; [FULL] full text read; [ABSTRACT] abstract only;
[PAGE] web page read through an automatic summariser; [SNIPPET] only seen as a search-result summary.
"Inference" = my own step from evidence to design, not something a source tested.
A SNIPPET number should be checked in the original before it is quoted anywhere.

## Short answer

1. Showing people reach before they choose a home does move the choice, but the evidence is two US studies, one with a confound and one small and local.
2. A coloured reach map alone was rated less usable than a tool showing concrete trips. The best-supported addition is: tap a spot, see the time to each of my places.
3. A mean hides who carries the burden. Couples trade one commute against the other. Same remedy: each place's time on tap; weights easy to change.
4. Annoyance with travel time is not a straight line and differs between people. The mean treats it as one.
5. The rivals' strongest feature is named, saved places with a time to each. No tool found shows a day-and-night average over all hours.
6. Phones: few controls, low on the screen; nothing may depend on hover; expect more panning.
7. Drawing in steps beats a blank wait, but people move on before it is finished. An unfinished map must look unfinished and must not change its colours' meaning.
8. Skeleton screens and clever progress bars: small or contradictory effects. Not worth much work.

## (a) Choosing where to live by reach

### Does reach information change the choice?

- **Rodríguez, Levine, Agrawal, Song 2006**, MTI report 05-03, English [PARTS]
  https://transweb.sjsu.edu/sites/default/files/MTI-05-03-TranspLandUseLink.pdf
  Randomised lab simulation; 236 graduate students at one US university; 286 rental listings on a map.
  The informed group picked homes nearer to their campus destinations: distance from the top five to the closest destination 1.020 against 1.325 (p=.008); summed distance to main destinations 6.894 against 8.081 (p=.013). "Excellent" access to home campus 65% against 55%; association modest (tau-b 0.10-0.13). No effect on nearness to bus lines in general.
  Limits: stated, not real, choices; students; rentals only. The informed group also had 25 minutes against 15, so part of the effect may be time spent.
  Journal version (closed, unread): doi 10.1016/j.jtrangeo.2010.04.001
- **Guo & Peeta**, Purdue, English. Final report [PARTS]
  https://www.purdue.edu/discoverypark/cav/nextrans/completed-projects/docs/159PUY2.2_Summary%20and%20Final%20Technical%20Report.pdf
  Conference version: https://transp-or.epfl.ch/heart/2015/abstracts/hEART_2015_submission_19.pdf ; article 2020 (closed, unread): doi 10.1016/j.tbs.2019.12.007
  Real movers to one Indiana county, randomly assigned; 135 control, about 147 with an interactive personal reach map (147 is my back-calculation from percentages). Measured about two months after the move.
  Map group: roughly 20-30% shorter travel times to some centres; trips driven alone 38.2% against 47.7%; walking 17.8% against 10.7%; transit 13.1% against 10.6%; cycling 5.3% against 5.6%.
  The most relevant study found: real moves, personal places, a map. Limits: one car-dominated county, volunteers, self-reported.
- **Rodríguez & Rogers 2014**, English [SNIPPET] https://ideas.repec.org/a/sae/envirb/v41y2014i3p534-550.html
  Informed students drove 50-68% less per day and lived closer, but at only one of the universities studied. Read as "sometimes".
- **Bergman, Chan, Kapor 2020**, English [ABSTRACT] https://doi.org/10.3386/w27209
  Field experiment on a US housing site for low-income families. The information was SCHOOL quality, not travel. Relevant only because it shows that information on a listing site can shift where people move.
- **Boston voucher trial (Stewart/Zegras)**: several searches found no published result of a randomised trial. Do not cite one. Only the public search tool page was found:
  https://bostonhousing.org/en/For-Section-8-Leased-Housing/Voucher-Programs/Expanding-Choice-in-Housing-Opportunities-(ECHO).aspx

### Evidence AGAINST a coloured reach map on its own

- **Stewart & Zegras 2022**, J. Transport and Land Use, English [PARTS] https://doi.org/10.5198/jtlu.2022.1760
  Public-transport planning workshops: 18 people used a reach (isochrone) version, 15 a version showing paths and travel times.
  Usability score 57 (reach) against 70 (paths), p=.01. "Helped me think about my own travel": 17% against 60%. Enthusiasm fell for 44% of reach users.
  In favour of the reach map: people pointed at it more (4.1 against 1.3 times per person), so it fed conversation better.
  Limits: tiny, one advocacy group, judging transit projects rather than homes. Older interface.
  Inference: keep the coloured map as the answer, and let a tap turn a colour into "my" trips.

### Do people misjudge commuting?

- **Stutzer & Frey 2008**, English, German panel 1985-2003 [PARTS]
  https://wwz.unibas.ch/fileadmin/user_upload/wwz/00_Professuren/Stutzer_Politische_Oekonomie/Publications/Stutzer_Frey_CommutingStress_SJEa.pdf
  One-way commute: mean 22 min, median 15. One standard deviation longer (18 min) goes with 0.086 points less life satisfaction (0-10 scale; fixed effects). Reliable but small; observational.
- **Contradicted**: Clark et al. 2020, UK, six waves [SNIPPET] https://link.springer.com/article/10.1007/s11116-019-09983-9 : longer commutes go with less satisfaction with leisure and job and more strain, but in general not with lower OVERALL life satisfaction. Lorenz 2018, J. Transport Geography 66 [SNIPPET, seen only as cited elsewhere]: no link between commute distance and life satisfaction. Review by Tao, Petrović, van Ham 2022 [ABSTRACT] https://doi.org/10.1080/01441647.2022.2145386 : longitudinal results far from consistent.
  So the page should not claim that shorter travel makes people happier.
- **Simonsohn 2006**, "New Yorkers Commute More Everywhere", English [SNIPPET/abstract] https://repository.upenn.edu/oid_papers/268/
  US panel: movers from cities with long commutes first choose longer commutes, then shorten them when they move again. People judge time against what they are used to. Supports fixed colour steps over steps that rescale to each query (inference).
- **"Weighting bias"** (extra room against longer commute; Dijksterhuis): only a popular retelling found [SNIPPET] https://insight.kellogg.northwestern.edu/article/the_downside_of_deliberating . The related "deliberation without attention" work has reported failed replications. Weak; do not build on it.

### Second look, 24 December 2026: nothing that changes the page

Asked: are there newer tests (2022 to 2026) of travel-time maps for people looking for a home? None found that tests such a map on real or simulated home choices. Guo & Peeta stays the best one; of the 47 works since 2022 that cite it, I looked through the newest 30.

- **Liu, Bao, Liu 2025**, Xi'an, renters who commute, randomised online [ABSTRACT] https://doi.org/10.3390/land14061165 : three kinds of nudges, one of them a visualisation. All together moved people towards walking and cycling; telling them what others do worked best. About the way of travelling, not about a map.
- **Akbari & Habib 2018**, Toronto region, homes with two workers, hypothetical choices [ABSTRACT] https://doi.org/10.1177/0361198118797203 : the more unequal the two commutes, the shorter the total. Couples accept that one travels further. Fits the average as the default and each person's time on the card.
- **Recruit (SUUMO), slides 2020**, Japanese [PAGE] https://speakerdeck.com/recruitengineers/suumo-sumo-gati-gong-suru-di-tu-karatan-su-zhu-maitan-siti-yan-falsexin-tanaqu-rizu-mi : a map search for homes led to more enquiries than the list, no figures given. Four people interviewed; people who saw no use in a map beforehand tended to like it after trying. A reach map was only a plan.
- **Weng et al. 2018**, home finder with reach to several places [ABSTRACT] https://doi.org/10.1145/3173574.3173821 : the closest academic tool. The full text could not be opened, so its user findings are unknown to me.
- **Meeting places:** no new user study found either. Bentley et al. 2015 [ABSTRACT] https://doi.org/10.1145/2702123.2702208 : 20 people shared live travel times with friends and family for 21 days and found meeting up less stressful. That is about being on the way, not about choosing a place.

### Limits and shape of tolerance

- **Yang et al. 2022**, Kunming, n=405, English/Chinese setting [ABSTRACT] https://doi.org/10.1155/2022/4802814 : value of commute time is not linear; about 5-25 min is even positive, then drops steeply past a personal limit.
- **Pritchard et al. 2021**, London, São Paulo, Randstad [ABSTRACT] https://doi.org/10.5198/jtlu.2021.1835 : ideal and maximum times vary a lot between people; number of reachable jobs is only weakly tied to satisfaction.
- **German medical students**, n=1108 [ABSTRACT] https://doi.org/10.1186/s12995-018-0200-2 : longest acceptable one-way trip averaged 39 min. Special group.
- **Johansson et al. 2002** [ABSTRACT]: sensitivity to time is highest at middle distances, low for very short and very long.
- Meaning: against the assumption that a plain mean equals burden (30+90 is not felt as 60+60). The page shows the separate times in the card, which fits. (Corrected 23 Dec: this line said that the owner had rejected hard limits. The owner refused a flat zone in the colours; limits that visitors set themselves had not been discussed.) The green/blue break at 30 min lies near the range where tolerance starts to fall; that is a coincidence of evidence, not proof.
- 24 h for an hour without connection: arithmetic for a plain 24-hour mean, not a study and not the page's own weights. One such hour adds 1 h to a place's day average; six add 6 h less what those hours would otherwise have taken. Places with no night service therefore move into the red step for that reason alone. Many people choosing a home will not expect it. A tap should be able to say how much is night (inference).

### Several workplaces, weights, evenings

- **Akbari & Habib 2018**, Toronto [ABSTRACT] doi 10.1177/0361198118797203 : partners trade one commute against the other; an uneven split can give a shorter total. A mean will favour such uneven spots without saying so.
- **Jun & Kwon 2015**, Seoul [ABSTRACT] doi 10.1080/08111146.2014.994739 : couples live nearer to the wife's workplace. **Sultana 2005**, Atlanta [ABSTRACT]: two-earner commutes are not longer.
- Japanese advice pages: agree wished commute times first, then rent https://www.chintai.net/news/27978/ ; balance the two because hours and housework differ https://www.athome.co.jp/contents/for-lessees/bukken-choose/rent-ricchi/ [both SNIPPET]. Editorial advice, not research.
- **Hunt et al. 1994**, Calgary, stated preference [ABSTRACT]: time to work counted about twice as much as time to shops. Supports different weights per place.
- GAP: no study found on number of trips as the weight, nor on evening or night reach in home choice. "How often do you go?" as wording for the weight is plausible but untested.

## (b) Comparable public tools

I used pages about these tools, not the live tools (they need a working browser session). "Better" is relative to the two uses.

### Same idea: several places blended

| Tool | What it does better | Depth |
|---|---|---|
| Isochrone Tokyo (Curtis Fenner, Sept 2025) https://googlemapsmania.blogspot.com/2025/09/isochrone-tokyo.html | Closest match found. Several destinations are blended on one map, for meeting or for two commutes. Sliders for longest door-to-door time and longest walk. One city. | SNIPPET of one blog post |
| theretowhere.com (US start, about early 2025) https://hn.svelte.dev/item/42975803 | Heat map from own places. Several branches of a shop count as "any of these"; different needs count as "all of these". Times for one address; overlay on housing sites. | PAGE (discussion) |
| TravelTime app https://app.traveltime.com/ , https://traveltime.com/blog/london-commuter-map-wheres-best-to-live-meet-friends | Overlap of areas, each place with its own mode and time; arrival time can be set (9 am against 9 pm shown). | PAGE |
| ÖPNV-Isochronenkarte Deutschland https://community.openstreetmap.org/t/isochrone-map-for-germanys-public-transport/143888 | Overlap of areas, e.g. home between two workplaces; layer with stop frequency. Author admits up to 40 s for first loading. | PAGE |

What users of theretowhere complained about (self-selected forum comments, no counts): colours' meaning unclear, tooltip broken on phones, slow map, "best only" too strict, new entries appearing at the top so that one person deleted the wrong one, no time of day, no choice of transit types. Praised: simple, no account. Direct warnings for a similar page.

### One place, or rail only

- **Mapnificent** https://www.mapnificent.net/ [PAGE]: instant slider for one city. Overlap of several points not confirmed.
- **Chronotrains** https://www.chronotrains.com/en/about [PAGE]: Europe by rail; hovering a city redraws at once. Very low effort to understand. Hover has no phone equivalent.
- **isochrone.dk** (10 Dec 2026) https://zeli.app/story/50839235.md [PAGE, aggregator]: all of Denmark, computed in the browser; compares two dates. One start only as described. A commenter reported being blocked by country. Shows that a server-free transit map is feasible at country size.
- **Transitous/MOTIS** https://api.transitous.org [mentioned in that thread, unopened]: isochrone tab for open European timetables.
- **Mapumental** (UK) https://www.mysociety.org/2012/11/10/mapumental-property-extra-insight-for-househunters/ [SNIPPET]: early slider map joined with homes for sale.
- **Conveyal** https://medium.com/conveyal-blog/shaping-conversations-about-transit-with-interactive-isochrone-mapping-1d6530d6a8a4 and **GOAT** https://doi.org/10.1016/j.jtrangeo.2021.103080 : professional planning tools, not for the two uses.
- Google's Isochrones API has no public-transport mode [SNIPPET] https://developers.google.com/maps/documentation/isochrones/overview

### Housing sites

- **Rightmove** (UK) https://traveltime.com/case-study/rightmove-property-poi-search-traveltime [PAGE, vendor text]: saved, named places ("Mum's House"), kept between visits; each home shows time to each. The app takes several addresses, each with own mode and limit.
- **Zoopla** (UK) https://www.zoopla.co.uk/travel-time/ [SNIPPET]: up to two places. The threefold conversion figure on the vendor's page is marketing.
- **Homesnap** 2018 (US) https://www.inman.com/2018/09/13/homesnap-launches-search-by-commute-tool-for-homebuyers/ [SNIPPET]: up to five places. **Zillow** https://www.zillow.com/news/zillows-commute-time-filter [SNIPPET]: one range, rush hour or not.
- **贝壳 双人通勤** (China, 2024) https://www.bbtnews.com.cn/2024/0229/505339.shtml [SNIPPET, page refused]: two workplaces; each home shows distance and time to both. The clearest "couple" design found. Earlier commute details with Baidu, 2020: https://m.bjnews.com.cn/detail/159107828815163.html [PAGE].
- **巷導** (Taiwan, 2026) https://www.ctee.com.tw/news/20260204701304-431206 [SNIPPET]: isochrone home search. Amap: nothing solid found.
- **ぺやさがし** (CHINTAI, Japan) https://www.chintai.net/app/peyasagashi [SNIPPET, page gone]: two people enter wishes separately, app looks for homes suiting both. SUUMO and LIFULL HOME'S: two-workplace search not confirmed.
- **ImmoScout24 Austria**, travel-time search June 2026 https://www.leadersnet.at/news/100760,immoscout24-erweitert-die-immobiliensuche-um-neue-ki-funktionen.html ; **Switzerland** https://www.immoscout24.ch/c/en/guide/features/travel-time-information ; **Homegate** https://www.homegate.ch/c/en/advisor/features/home-search-travel-time [all SNIPPET]. Several places in Germany: not confirmed.
- **Funda** (NL) https://www.funda.nl/meer-weten/kopen/op-funda-zoeken-als-een-pro-10-tips [SNIPPET]: draw your own area; no travel-time filter confirmed.
- French: **Isomaps** https://www.data.gouv.fr/organizations/isomaps/reuses , **train-explorer** https://www.data.gouv.fr/reuses/train-explorer [SNIPPET]. No free French tool for two workplaces found.
- Shi 2026, thesis on a browser add-on for a New York listing site [ABSTRACT] https://doi.org/10.18130/qq5n-r885 : checking a commute by hand takes 30-60 s per listing. That is the chore a map removes.

### Official atlases

- Swiss, Austrian and German "ÖV-Güteklassen" grade how good the stop nearby is, not the time to your own places: https://www.ag.ch/de/themen/mobilitaet-verkehr/oeffentlicher-verkehr/angebotsqualitaet ; https://www.oerok.gv.at/fileadmin/user_upload/O__ROK-Broschuere_Heft_10_O__V-Gu__teklassen.pdf ; https://www.plan4better.de/en/post/exploring-germanys-public-transport-quality-classes-key-takeaways-from-our-white-paper-2025 [SNIPPET]
- Dutch: https://www.pbl.nl/onderwerpen/mobiliteit/overzicht/bereikbaarheid-nederland , https://vng.nl/artikelen/bereikbaarheid-op-peil [SNIPPET]. Policy use.

What rivals do better: named saved places; time to each place; own mode per place; choice of hour. What none of those found does: average over all hours, Europe-wide, weighted. "None found" is not "none exists".

## (c) Phones

- **Popelka et al. 2026** [ABSTRACT] https://doi.org/10.1080/10447318.2026.2718631 : same people, same map tasks on desktop and phone. Accuracy largely unaffected, little time difference, more interactions on phones, with continuous panning and zooming. A related 2025 conference abstract (n=42) speaks of notable differences in strategy and performance [SNIPPET] https://ica-abs.copernicus.org/articles/10/232/2025/ ; whether it is the same data is unknown.
- **Rymarkiewicz & Medyńska-Gulij 2026** [ABSTRACT] https://doi.org/10.1080/15230406.2026.2771881 : six Android map apps plus user study. Two-handed grip most common; upper corners out of reach for most; most apps put buttons bottom right.
- **Horbiński et al. 2021**, eye tracking, n=120, six variants [PARTS] https://doi.org/10.3390/ijgi10030134 : more corners filled with buttons did worse; search at the bottom helped on phones; same layout on both devices scored best overall. Differences small, home-made index.
- **NN/g locator tests**, 46 users, 28 desktop and 28 mobile sites/apps [SNIPPET] https://www.nngroup.com/articles/store-finders-and-locators/ : a map placed within a scrolling page traps the finger, because scrolling pans the map. Inference: full-screen map, page itself never scrolls. Note AGAINST a map: in finding a branch, some preferred a list by distance. A different task from this one.
- **Bottom sheets**, NN/g guidance [SNIPPET] https://www.nngroup.com/articles/bottom-sheet/ : a sheet that leaves the map movable is accepted practice for details of a place; not for long stays or page-to-page flows. Expert advice, not a comparison test.
- **Legends**, Gołębiowska 2013 [ABSTRACT] https://doi.org/10.1179/1743277413Y.0000000045 : layout did not change speed or accuracy; people preferred the simple, familiar one.
- **Places off screen**, Burigat & Chittaro 2006/2011 [ABSTRACT]: edge pointers (Wedge) help order distances; an overview helps find close pairs; accuracy drops as off-screen places increase. With homes in several countries this will be common. "Fit all my places" is the cheap answer (inference).
- **No hover**: whatever a laptop shows on hover needs a tap on phones. Standard knowledge; the theretowhere complaint is a live example.
- **Comparing 2-3 spots**: no experiment found. Phones show little at once, so a tapped spot that stays while another is tapped, times in the same order, saves memory (inference). It must not become a shortlist.
- NOT FOUND: sheet against side panel for maps; map colours in sunlight; tooltip against tap. Pale steps meaning "short" are the ones most likely to vanish in glare, and pale = best here. Untested; worth one look outdoors on a real phone.

## (d) Loading in steps

### For

- **Zgraggen et al. 2016** [FULL] https://doi.org/10.1109/tvcg.2016.2607714 : 24 students, each under all conditions, delays 6 and 12 s. Insights per minute: instant 1.477, in steps 1.361 (no significant difference), blocked until done 1.069 (worse than in steps, p<.05, r=.29).
- **Patil et al. 2022** [ABSTRACT] https://doi.org/10.1109/tvcg.2022.3209426 : growing bar charts, 92% right with 18% of the data. **Klohr 2026**, thesis [ABSTRACT]: people stopped at about 25% on average, still accurate.

### Against, or with conditions

- These tests used RANDOM samples: the early picture is a noisy version of the final one. A map that first shows some hours or some places is systematically off: daytime first looks too short, one place first is a different question. Their good accuracy figures do not carry over (inference).
- In Zgraggen, people stayed to the end in only 46% of cases with steps (56% when blocked). Correctness of the insights was NOT measured, and some felt surer with blocking.
- **Procopio et al. 2021** [ABSTRACT] https://doi.org/10.1109/tvcg.2021.3051013 : faster, but accuracy can fall in some conditions; names anchoring, illusion, uncertainty and control biases.
- **Waterink et al. 2021** [ABSTRACT] https://doi.org/10.2312/stag.20211485 : sudden jumps ("popping") while a picture refines harm viewing.
- **Progressive Data Analysis book 2024** [ABSTRACT/parts] https://doi.org/10.2312/pda.20242707 : 500 ms delay already changes behaviour; 5-10 s loses attention; show progress and quality.
- Consequences (inference): coarse in SPACE first, with the final value for the tile, is safe; partial in HOURS or PLACES is not. If that cannot be avoided, leave tiles uncoloured or visibly unfinished. Colours never rescale. No flashing on refinement. Changing a weight should repaint under 0.5 s.

### Skeletons, spinners, bars: weak and contradictory

- Skeleton no better than spinner: Mejtoft et al. 2018 [ABSTRACT] https://doi.org/10.1145/3232078.3232086 . Skeleton felt longest: Viget 2017, n=136 [SNIPPET] https://viget.com/articles/a-bone-to-pick-with-skeleton-screens . Skeleton combinations rated faster: Drexel thesis 2024, n=134 [PARTS] https://doi.org/10.17918/00010606 . Depends on purpose: Kim & Choe 2025, Korea [PARTS] https://doi.org/10.47116/apjcri.2025.10.28
- Bars: best design shortened FELT time by 11%, Harrison et al. 2010 [ABSTRACT] https://doi.org/10.1145/1753326.1753556 . Steady or speeding-up feels shorter, Wang et al. 2026 [ABSTRACT] doi 10.1177/03010066261503476 . Bar or circle makes no difference, Luo et al. 2026, five studies [ABSTRACT] https://doi.org/10.3389/fpsyg.2026.1977311 . Thinner feels shorter (under 25 px), Sugawara et al. 2026 [ABSTRACT] https://doi.org/10.1145/3811427.3811512 . Stalling is disliked, a message helps, Amer & Johnson 2016 [ABSTRACT]. Bars do not shorten the felt wait but remove uncertainty, Ziehm 2018 [ABSTRACT].
- Having something to do while waiting feels shorter: van Nimwegen & van Rijn 2022, n=410, mobile [ABSTRACT] https://doi.org/10.1080/0144929x.2022.2155576 . Inference: let people add places and move the map during loading.

## Contradictions

| Question | One side | Other side | My reading |
|---|---|---|---|
| Does reach information change home choice? | Guo & Peeta: clearly | Rodríguez & Rogers: at one university only | Yes at times; size unknown in Europe |
| Does commuting lower life satisfaction? | Stutzer & Frey | Clark, Lorenz, review | Small or none overall; clearer for leisure time |
| Is a reach map good? | Guo & Peeta: changed moves | Stewart & Zegras: scored lower than paths | Good with own places and concrete times |
| Phones worse for maps? | 2025 abstract: differences | 2026 abstract: accuracy much the same | More work, not more errors |
| Skeleton screens | Drexel, Kim & Choe | Mejtoft, Viget | Unsettled; skip |

## Search log

| Where | Words (shortened) | Lang. | Useful |
|---|---|---|---|
| OpenAlex | accessibility + housing search + experiment | en | yes |
| OpenAlex | housing voucher Boston ECHO | en | no |
| OpenAlex | progressive visualization; partial results + user study | en | yes |
| OpenAlex | skeleton screen / progress bar + perceived time | en | yes |
| OpenAlex | ideal commute time / commuting time tolerance | en | yes |
| OpenAlex | dual-earner commute residence | en | yes |
| OpenAlex | smartphone map sunlight colour | en | no |
| OpenAlex | thematic map smartphone tooltip legend; bottom sheet, off-screen map | en | partly |
| OpenAlex (meaning) | smartphone web map usability; accessibility map tool housing | en | yes / partly |
| OpenAlex (meaning) | filter or slider with a maximum time or price as a hard cutoff | en | partly (Loosschilder 2016; models that assume limits) |
| OpenAlex (meaning) | dynamic query sliders on maps, filtering out or greying | en | yes (Li & North 2003) |
| Web | Stewart Zegras randomised voucher trial (4 tries) | en | no |
| Web | Guo Peeta; Rodriguez Levine; skeleton screen user study | en | yes |
| Web | weighting bias, Stutzer Frey; Simonsohn New Yorkers commute; commuting life satisfaction panel | en | partly / yes / yes |
| Web | Zillow Redfin Rightmove Zoopla commute search, two locations | en | yes |
| Web | Show HN isochrone where to live; isochrone.dk; Isochrone Tokyo | en | yes |
| Web | multi-origin meeting map Europe | en | weak |
| Web | NN/g mobile maps, bottom sheet; Baymard map mobile | en | yes / no |
| Web | 地图找房 通勤找房 双人通勤 等时圈 (2 tries) | zh | partly |
| Web | 通勤時間 二人 勤務先 部屋探し (3 tries) | ja | weak |
| Web | Fahrzeitsuche mehrere Arbeitsorte; ÖV-Güteklassen ÖROK BBSR | de | partly |
| Web | Funda reistijd zoeken; Bereikbaarheidskaart | nl | partly / weak |
| Web | où habiter temps de trajet couple isochrone | fr | weak |
| OpenAlex (meaning), 24 Dec | travel time information in housing search; map for home seekers with several destinations; friends agreeing on a meeting place | en | partly |
| OpenAlex, 24 Dec | commute + housing search + experiment; group decision + venue + distance + fairness; two-worker homes + compromise | en | no / none / yes |
| Web, 24 Dec | Wohnstandortwahl Informationstool Wirkung; woonlocatiekeuze reistijd experiment | de, nl | no |
| Web, 24 Dec | 通勤圈 找房 用户 实验; 双职工 两地通勤 居住地选择 用户研究 | zh | no |
| Web, 24 Dec | 住まい探し 通勤時間 複数の目的地 利用者評価 | ja | partly (SUUMO) |

## Dead ends and gaps

- Boston voucher trial: nothing published found. Stewart's 2017 thesis (https://dspace.mit.edu/handle/1721.1/111444) not read.
- Bereikbaarheidskaart.nl and the BBSR Deutschlandatlas travel maps: not found by search. Navitia, Mobicoop, OpenRouteService, Targomo, Redfin's own pages: not examined.
- Refused or gone (not worked around): Zoopla help, Homegate, bbtnews, ぺやさがし, Viget, several publisher PDFs.
- Harrison, Dey, Hudson 2010 on progressive IMAGE loading: seen only in a reference list. Probably relevant to coarse-to-fine tiles; unread.
- No live tool was operated; feature claims rest on descriptions, some by the vendor.
- Chinese, Japanese, Dutch and French coverage is of tools, not of user studies in those languages.
