# Travel-time maps in real use, and choosing a place together

24 December 2026. Two questions: what do users of existing travel-time maps ask for, misunderstand or give up on; and how do people choose a place together with a map in front of them?

## What would change something on the page

**One thing: say "by timetable" where the times are explained.** (Proposal, not built.)

Now: "Average travel time from door to door, with walking and waiting, nights included."
Then: "Average travel time from door to door **by timetable**, with walking and waiting, nights included."

- **Why:** doubt about delays and tight changes comes up under every one of the six public discussions of such maps read here, most sharply about Germany. In the Boston workshops, too, some did not believe the area because the timetable leaves out known delays (see `europe-view.md`).
- **On our page now:** that delays are missing stands only under "About" and in the legal notice. The sentence beside the colour scale does not say it, and on a phone that sentence is hidden altogether. There the two words would need a place in the card behind "More".
- **Would a visitor notice it?** Those who know a late train would. Would they miss it? Not as a feature; but without it they may take the page for naive.
- **Against it:** two more words in a sentence that is already long. No study was found that tests whether such a remark raises trust. The words say what the times are; they do not make them truer.

Everything else people asked for is either on the page already or came from one or two people.

## Evidence: six public discussions

Read on Hacker News: [trains in 5 hours, 2022](https://news.ycombinator.com/item?id=32276017) and [again](https://news.ycombinator.com/item?id=32537382), [8 hours, 2024](https://news.ycombinator.com/item?id=42530332), [5 hours, 2025](https://news.ycombinator.com/item?id=45323623), [city transport, 2023](https://news.ycombinator.com/item?id=36847960), [New York subway, 2017](https://news.ycombinator.com/item?id=15875706). Together 209 opening comments, all looked through; the answers below them only searched by word.

| What people said | How often | Our page |
|---|---|---|
| The times are too good, or delays and cancelled trains are missing | about 16 of 209 opening comments, in all six (counted by me, borderline cases exist) | see the proposal |
| Countries, ferries or lines are missing; unclear which area is covered | in five of six | countries and known gaps are named under "Countries" |
| Hard to hit or change the start, or to get rid of it | in five of six, a few people each | search field, tap anywhere, "Clear" |
| Useful for finding a home, a job or the daily way to work | found by word search in all six, not every hit checked | main use |
| Several places at once | two people, both in 2023 | main use |
| Night or another time of day | several | parts of the day |
| Surprise that there and back differ | one person | direction is a switch |
| 3 h 02 drops out when "3 hours" is chosen | one person | same with our filter; too rare to act on |

**Limits:** mostly technical people, mostly English, self-chosen, first impressions on the day of publication. They show what comes to mind, not how common it is among all visitors. Nobody there says why they stopped using a map after a while.

Other languages: a French discussion of [a similar map](https://linuxfr.org/users/blepers/journaux/isochrones-de-transports-en-commun) (18 comments) is about missing towns and countries, and that without post buses such a map is useless in Switzerland; no word on delays. Japanese bookmarks of the train map hold only its title. So the doubt about delays is shown for English-speaking readers only, many of them writing about Germany.

**How large is the gap?** [Wessel & Farber 2019](https://doi.org/10.5198/jtlu.2019.1502) (English, abstract): in four North American cities well-served places reach 5 to 15% less than the timetable promises, others vary widely. This counts reach, not minutes, and was not measured for Germany. In Germany [60.1% of long-distance trains were on time at their destination in 2025](https://www.deutschebahn.com/resource/blob/13792052/bdef59b876537ee9fb47f0e2c59f9270/DB-Presseinformation-Bilanz-2025-data.pdf) (German, the railway's own figure).

## Evidence: planners

[GOAT, Pajares and others 2022](https://doi.org/10.1016/j.urbmob.2022.100033) (English, first half read): 37 planners in five workshops in German towns, reported by the makers of the tool.

- Reach areas were understood at once, also by those new to the idea. An area-wide coloured map of a composed index was harder and needed the explanation.
- They left the fine settings at their defaults; the makers think there were already too many functions.
- They asked for plain numbers beside colours, single trips from A to B, and more openness about how the times are made, which some said would raise their trust.

For us: colours in minutes rather than an index, good defaults and the card with numbers are supported. The wish for openness fits the proposal.

## Evidence: choosing together

- [Eikelboom & Janssen 2015](https://doi.org/10.1007/s10726-015-9429-7) (English, method and results read): 49 students and researchers of one Dutch faculty, online, four kinds of map. When each value was shown by itself 96% could say why an area scored as it did; when values were added up 67%. What had changed between two maps was seen by 96% against 61%. Ranking made it worse still. But the single values were the hardest to use for the task, because there is so much to look at.
  For us: one map for all places helps to decide but hides the reason, so each place's own time must stay in the card. It does.
- [Jankowski & Nyerges 2001](https://doi.org/10.1111/0004-5608.00233) (English, abstract): 109 people in 22 groups. Groups used maps mostly to look at results, little to work out the question; conflict rose late, when options were weighed.
- A Chinese forum thread, [how couples in big cities solve the commute](https://v2ex.com/t/1021875) (23 answers, 21 people): no agreement. Some want the middle, some say the middle is bad for both and one should live near work, some favour the partner who comes home alone at night. One warns that leaning to one side becomes the reason for later quarrels; another reports 15 against 70 minutes without complaint.
  For us: there is no single "fair" rule to build in. Average, longest trip and weights cover these views.
- [Green 1997](https://doi.org/10.1080/00343409750130731) (English, abstract): 30 British two-career households; one partner's sacrifice for the household is common.

No study was found that watches couples or friends choose a place with a travel-time map.

## Search log

| Where | Words | Language | Useful |
|---|---|---|---|
| OpenAlex | small groups deciding on a place with a map; planners' use of accessibility tools; couples searching for a home; timetable against real running | en | yes |
| Hacker News search | isochrone, travel time map, chronotrains, mapnificent, commute map, meet in the middle | en | yes |
| Web | Erreichbarkeitskarte, Isochronenkarte, Reisezeitkarte + Nutzer, Kritik, Leserkommentare | de | no user reports |
| Web | carte isochrone + retours utilisateurs, compréhension | fr | one discussion |
| Web, V2EX | 等时圈, 通勤圈, 双人通勤, 两个人上班地点 | zh | one thread; nothing on maps |
| Web, Hatena | 所要時間マップ, 等時間地図, 到達圏 + 評価, 要望 | ja | none |

Not reachable: Arciniegas and others 2013, an experiment with groups at a map table (closed; two later papers name its result, too much information at once is the main hurdle, and no more than three aims should be shown together).
