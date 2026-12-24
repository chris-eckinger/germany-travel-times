# Hours of setting out or of arriving? (24 December 2026)

**Result: dropped, nothing to change.** The page never says that "Morning" means setting out between 6 and 10, not arriving. Within an hour of work, that makes almost no difference.

**The worry.** Someone who has to be at work at 8 reads "Morning" as "there in the morning".

**Measured.** 300 destinations in Germany (100 each in cities, in between and in the country), Monday to Thursday, trips to the destination, weighted by residents. "Other colour": the tile would fall into another step of the colour scale.

| Time by the page | Arriving 7 to 9 instead of "Morning": typical difference | Other colour: city / between / country |
|---|---|---|
| 20 min to 1 h | 0 min | 2% / 6% / 14% |
| 1 to 2 h | 0 min | 6% / 8% / 13% |
| 2 to 3 h | 4 to 5 min longer, one in ten 23 to 33 min or more | 25% / 22% / 26% |

- Arriving 16 to 20 instead of "Evening": typically up to 1 minute shorter below two hours, 2 to 8 minutes shorter from two to three.
- Arriving at any time from 6 to 10 is typically 21 to 28 minutes longer from two to three hours away, as it means setting out at 3 or 4 at night. Few would read "Morning" that way.

**Limits.** The arriving time is worked out from the page's hourly averages: the hour of setting out is moved back by the length of the trip. It is no search for the last connection that arrives in time, so a wait at the destination is not counted. One timetable, Germany only. Nobody was asked how they read "Morning".

**Searched** (24 December, one web search each): English "arrive by", "depart at", isochrone, morning peak; Japanese 到着時刻指定 / 出発時刻指定 (search by arrival / departure time) with 乗換案内, 通勤, 調査. No study found on how readers take the hours of such a map, and no count of how many search by arrival. Only result lists were read.

**Would a visitor notice it, and miss it?** Hardly, for work. The hours themselves ("6–10") are part of the card wording that is with the owner ([card-words.md](card-words.md)); this gives no reason to add "setting out" to it.

Script: [`arrive.mjs`](setting-out/arrive.mjs).
