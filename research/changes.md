# Changes on the way: does the time alone mislead?

**Decided by the lead on 24 December 2026: nothing is built unless the owner asks for the switch.**

Research note, 24 December 2026. The map counts minutes, door to door. How often one has to change, and how tightly, is not to be seen. Does that lead to a wrong choice? Nothing was built.

**In short:** hardly for the best meeting spot; that is nearly the same either way. But the times themselves depend on tight changes: **with 15 more minutes for each change, a trip of 2 to 4 hours takes typically 40 to 50 minutes longer.** A switch for that would answer the doubt people voice most about such maps ("the trains are never on time", see [real-use.md](real-use.md)).

## What people say a change costs them

| Finding | Source | How good |
|---|---|---|
| To accept one more change, travellers want to arrive earlier by 12 minutes on trips under an hour, 23 on two to three hours, 37 on more than five. 58% would accept no further change at all | [Eigner and others 2026](https://repositum.tuwien.at/handle/20.500.12708/234133), English, original | 903 passengers on three Austrian long-distance lines in 2016, 500 answered in minutes. Asked, not observed; whoever was on the train and willing |
| A change with 8 minutes' time and a connection every 15 minutes weighs like 29 minutes of riding; with one every 30 minutes, 7 to 13 more | [Schakenbos 2014](https://www.cvs-congres.nl/cvspdfdocs_2014/cvs14_048.pdf), Dutch, original | 1,064 people from the railway's panel, invented choices. Between train and bus or tram. The change itself and its time are both in the figure |
| In cities 13 to 18 minutes, on top of walking and waiting | [Jara-Díaz and others 2022](https://econpapers.repec.org/RePEc:eee:trapol:v:125:y:2022:i:c:p:48-55), English | Vitoria and Madrid. **Abstract only** |
| **Against it:** only about 5 minutes when real trips are counted | Yap and others 2024 ([entry](https://doaj.org/article/1bee2439c026418495c6aa6c0db378ff)), English | ticket cards in a large city, dense service. **Search summary only** |

So what people say lies far above what they do, at least in cities. The Austrian study finds no link with age.

## What it alters here

The page's engine, 60 homes in Germany (20 each in cities, in between, in the country), Monday to Thursday, times from the home. Once as on the page, once with 15 more minutes for every change. That is not the same as counting changes: where one waits long anyway, the extra costs nothing.

**The times.** Minutes added, middle resident, and the range that leaves out one in ten at each end:

| Trip on the page | Home in a city | Home in the country |
|---|---|---|
| ½ to 1 h | 10 (0 to 19) | 0 (0 to 1) |
| 1 to 2 h | 22 (13 to 35) | 19 (1 to 35) |
| 2 to 4 h | 41 (27 to 65) | 51 (31 to 78) |
| 4 to 8 h | 62 (39 to 101) | 90 (52 to 129) |

**The best spot for three people** (300 random groups, homes within 300 km of the first): in the typical group the same spot, or one just as good. Among nine in ten groups, whoever goes by the plain minutes loses at most 5 minutes per person; if all live in the country, 11. The largest loss was 52.

**Between spots that look equally good** (within 10 minutes of the best) the extra differs by about 10 minutes, in the country 13. That is less than most people would notice.

## Would a visitor notice it, and miss it?

- The number of changes: they would like to know it, but it hardly alters the choice. A trip planner shows it for the one trip that counts. **Not proposed.**
- The tight changes: yes. Anyone who knows the railway doubts a time that hangs on 5-minute changes, and the page gives no way to be careful.

## Proposal

One switch among the settings, off at the start: **"Allow 15 more minutes for each change"**. The whole map, the card and the legend then show the careful times.

- **Effort:** the engine takes the change times as a table already; the calculation took about as long (3.7 s against 3.5 s, one place). Work remains for the stored results and the ready-made lists: they hold for the usual change times, so with the switch on, every place has to be calculated on the device. For long lists on a phone that is slow.
- **Against it:** one more setting; the owner has decided how long changes take, rather slightly too long than too short, and this does not reopen it. It is no forecast of delays: 15 minutes is a round figure of mine, and a late train or a cancelled one is not in it.
- **One or the other first:** if only one new setting is wanted, this one before "And the way back?" ([there-and-back.md](there-and-back.md)): it concerns nearly every longer trip, not only those in the country.

## Limits

Germany only, one timetable, one direction, the hours by day. 60 homes, groups drawn from the same 60. How many changes a trip has was not counted. Nobody was asked.

## Searched

Web: English (transfer penalty, meta-analysis), German (Umsteigewiderstand), Dutch (overstapweerstand), Japanese (乗換抵抗, 等価時間), Chinese (换乘惩罚, 等效时间). The Japanese results weigh stairs, walks and waiting inside stations by age, without a figure for a whole change in what I saw; the Chinese ones are mostly about city lines. Neither was read further.

Script: [`changes.py`](changes/changes.py); the times come from [`times_to_spots.mjs`](after-the-spot/times_to_spots.mjs) with "from", the second time with 450 seconds more on each half of a change.
