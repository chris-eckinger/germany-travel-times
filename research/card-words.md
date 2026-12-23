# Words on the card of a tapped tile

Proposal, before and after: [phone](card-words/phone.jpg), [laptop](card-words/laptop.jpg) (own screenshots, mock-up). The card does not get higher.

| Now | Proposal | Reason |
|---|---|---|
| 3 h 25 on average **by day** | 3 h 25 average **from 3 places, 6:00–20:00** ("to 3 places" in the other direction) | says whose average it is, and which hours |
| Morning / **Day** / Evening / Night, each before its time | the hours above the times: 6–10, 10–16, 16–20, Night 20–6 | nobody guessed that the night begins at 20:00 |
| 822 residents in this **tile** | 822 people live in this **hexagon, 300 m wide** (900 m for a large one) | "tile" and its size were guesses |
| ＋ Add as place | ＋ Add as **place 4** | says that it joins the three others |

None of these texts is named in `SPEC.md`. "Day" was used by the owner when he spoke of the parts of the day (`DECISIONS.md`, 20 December); the button of an empty list ("Show travel times from here") is his decision and stays.

## How it was tried

Ten fresh language-model helpers played first-time users, half looking for a meeting place, half for a flat, each with one picture of a phone. They are not people: this shows what the words say, not how people behave. Six earlier ones had stumbled over the present words while testing something else.

**First round, three sets, two readers each**

| Tried | Result |
|---|---|
| "except nights", "night not counted" | the hours were guessed, mostly as 6 to 22 |
| "6:00 to 20:00" | read off by both |
| "Midday", "Daytime" for "Day" | both unclear: is the afternoon in it; is the morning not daytime? |
| "6–10 h 3 h 21" in one line | misread at first as a trip of 6 to 10 hours |
| "people live right here" | sounds exact and is not |
| "Add to your places" | both would have pressed it to save the spot |
| "Add as starting point" | clear for the group, wrong for the flat: there the places are where one goes |
| "Add as place 4" | both understood a fourth place that changes the averages |

**Second round, the improved card, four readers.** All read off the hours, whose average it is, and the size. For the button "4th place" was tried with "Add" and "Count"; three of four heard a ranking in it, so the proposal goes back to "place 4". The first line read "on average from your 3 places"; it broke within the hours on a laptop and was shortened afterwards. The proposal in exactly this combination was not tested again.

## For whoever builds it

- The hours in the first line come from the parts of the day that count. If a visitor changed them so that they are not one stretch, or gave them names of their own, the names stay as today. With the night counted it stays "nights included".
- Above the times a part shows its hours only while it is one of the page's own four; the switch "Hours that count" can keep its names. Kept settings and links use the names "Morning", "Day", …; only what is shown changes.
- Width of a hexagon in Germany: 316 to 344 m and 836 to 910 m, worked out at five places.

## What words do not solve

- **Saving a spot.** All ten looked for a way to remember the spot, and several would have pressed the big blue button for it.
- **The wrong button is the big one.** With several places most would next press "Where is it quicker than here?", which is small and pale. Several asked "quicker for whom?"; "Show places with a shorter average" was the wording they offered most.
- **Where the spot is.** Nobody could point to it. In these pictures the map was zoomed out after the tap, so this says little about a normal visit.
- **By what means.** The card never says that it is about trains and buses.

## The wait before the next departure (asked by the session on games and film)

A trial line on the card says how much of the average passes before the next departure (section 17 of `ideas/games-film.md` on `claude/ideas-games-film`). Four fresh language-model helpers, **not people**, each saw one wording under "2 h 41 on average by day", then compared all four. Text only, one place.

| Wording | Places given by the four | Main misreading |
|---|---|---|
| D: about 2 h 18 if you set out in time for a departure (added by me) | 1, 1, 1, 2 | does not say why the big number is higher; "in time for a departure" is stiff |
| B: 2 h 18 on the way, plus about 23 min until the next departure | 1, 2, 3, 4 | 23 min on top of the 2 h 41 |
| C: including about 23 min of waiting for the departure | 2, 2, 3, 3 | 23 min on the platform, or waiting at changes included |
| A: of it about 23 min until the next departure | 3, 4, 4, 4 | a live display: "the next train goes in 23 min" |

- With every wording they worked out 2 h 41 and 2 h 18, and none thought a journey planner with 2 h 15 proved the page wrong.
- **With no wording could they tell where the 23 minutes are spent.** All guessed or pictured the platform or the stop.
- Asked for a line of their own, all four wrote nearly the same: "about 2 h 18 if you check the timetable first". It drops the wait and names what to do. **My recommendation.** It has not been shown to a reader who did not write it, nor with several places.

**The final picture** (`trials/games-film/wait-on-card.jpg`, commit `0d8f625b` on `claude/ideas-games-film`), two more fresh helpers, one with one place, one with four:

- **The line is understood:** the same journey without the wait. The one with a single place would tell a friend this time, not the bold one.
- **"Best of the day" is not ruled out.** Both leaned towards an average because of "about", as a guess; only the first line says "on average".
- **The order misleads.** "Morning, Day, Evening, Night" stands right below the new line but belongs to the first time. Both could sort it out only by comparing the numbers. **So the new line belongs below that row, with several places best below the bars.**
- With several places the card has no time "with timetable" for a single person. The helper told the friend in Freiburg "maybe around 5 hours", as a guess.
- Said by both without being asked: coordinates say nothing, "residents in this tile" is not needed, "by day" and "Day" are the same word for two things, the note on Delmenhorst does not belong to this trip.
- A first round with a wrongly cut picture was thrown away (my mistake).

**Settled:** the line now stands below the parts of the day, and with several places below the bars (commit `1ecd6770`): "on average about 2 h 17 if you check the timetable"; for a group "about 3 h 08 if everyone checks the timetable". Still open: the card does not say that the first time includes the wait.

## Do people read an average as an upper limit?

Looked up on 23 December 2026, because the card shows one bar per place and every bar is an average.

- **In bar charts about one person in five does.** 149 people from 26 countries drew the single values they imagined behind bars that show averages; about a fifth put them all below the end of the bar, although 93% of the bars had been read correctly before ([Kerns & Wilmer 2021](https://doi.org/10.1167/jov.21.12.17), English, first third read in full, with methods; the results from the summary). The bars came from psychology textbooks, not from travel times.
- **Single values beside the average help.** So says a 2026 preprint with 40 repetitions ([Wilmer et al.](https://doi.org/10.31234/osf.io/4nyh5_v2), abstract only, not yet reviewed). It fits the older finding that a list of example trips was understood best ([Tseng et al. 2009](https://doi.org/10.1016/s1755-5345(13)70002-2)).
- **Not found:** a study on how people understand an average travel time in public transport. Searched: OpenAlex by meaning (English), web in Japanese (所要時間 平均 ばらつき 提示 利用者 理解 実験) and Chinese (公交 出行时间 可靠性 信息 表达方式 平均时间 区间 乘客 理解 实验). The hits were about measuring reliability or about roads, not about understanding.

**What follows for the card, my judgement:** the danger is that somebody plans with "2 h 41" as the longest it can take. The words "on average" stand there already and should stay.

**Looked at and dropped:** a line with the spread over the day, such as "between 2 h 10 and 3 h 30" (invented numbers). The page does hold a value for each of the 24 hours, so it could be done without a new search. But each of them is again an average over its hour, not a single trip, and the row "Morning, Day, Evening, Night" already shows most of this. A visitor would hardly miss it.
