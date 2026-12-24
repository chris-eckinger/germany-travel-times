# "To be there by 22:00: leave by …" on the card

`leave-by.patch` goes on `claude/equal-countries-ui`, commit ba4821e2. Only scripts change, no data. Link: `#trials=1&leaveby=on`, for "from the places".

"All there by Friday 22:00: leave by 15:26 at the latest (first: Malmö), arrives 21:02, with a tight change. Safer: 15:02, arrives 21:02."

## The rules, like those of the last trip

- **Departure and arrival**, each by the clock of the place where it happens. The deadline always stands in front, so nobody takes it for the last trip of the day.
- **The trip of usual length first.** A slow one only if it leaves later and is still there by 22:00, and then as "Later only a slow one: …". If there is no other: "only a slow trip".
- **A tight change is said**, with a safer trip that is also there by 22:00. "Tight" means: with 15 more minutes for each change, no trip leaves as late and is still in time.
- **Silent only where everyone is there within an hour at any time of the day.**
- With several places it names the one that has to leave first. Whether a change is tight is only looked up for that one.
- Friday to Sunday the evening before is not known. The line then says who has to leave the day before, without a time.

The word on tight changes needs one more search for the tapped spot, as the last trip does, but already without "More". With three places at phone size it took 2.7 seconds on a computer. The rest of the line stands there before.

Mended on the way: that search was not always asked for, as the part beside the map could be drawn before the line was.

## Checked

| What | Result |
|---|---|
| 31 pairs of places in 16 countries, both ways, Monday to Thursday and Friday (`checks/site/leave_by_check.js`) | 124 of 124 right, 4 of them rightly silent |
| Every trip named there, against a plain search in the bare timetable (`checks/arrivals_recount.c` with `recount.patch`) | 162 of 162 the same to the second, 40 of them "safer" ones |
| Ten rare cases by the rule alone | all right |
| By hand against an official timetable: Oslo to Lillehammer and back, [Vy, line RE10, 13 December 2026 to 8 January 2027](https://www.vy.no/nn/trafikk/rutetider) | same trains: 19:34 to 21:41, and 19:15 to 21:26 |

- The big runs were made on 4ddf1dd8, before "There by" became "To be there by". On ba4821e2 ran six pairs, the rare cases and `tight_change_check.js`; all right.
- Only this one official timetable could be compared. Eurostar and the Durness bus refuse automatic reading, and for the other lines looked up no timetable for January 2027 was found.
- From 9 to 24 January 2027 a tunnel in Oslo is closed and that train leaves nine minutes earlier. The page counts 7 January, so it does not know this.
- Not tried: a real phone, Firefox, Safari, a slow line.
- `checks/site/last_trip_check.js` reports Freiburg to Colmar and Berlin to Uckermark as "not understood": it does not know the words "with a tight change" yet. The sentences look right. The patch leaves that check as it is.

`recount.patch` belongs to the picker's branch, after `trials/arrive-by/arrive-by.patch`. Both this patch and that one change `web/arriveby.js`: keep both parts.
