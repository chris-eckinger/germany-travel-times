# Trams to the match in the everyday timetable

Our "Mon-Thu" is Wednesday 13 January 2027, our Saturday is 16 January. On both, some lines run only because of an event. They stand in the map as if they ran every week.

| Day | Operator, line | Trips | Runs on, 19 Dec to 18 Jan | What for |
|---|---|---|---|---|
| Mon-Thu | Freiburg, SC | 74 | 20 Dec, 13 Jan | trams to the stadium, 17:29 to 1:15; the city's sports calendar has a home match on 12-14 January, day not fixed yet |
| Saturday | Karlsruhe, M | 91 | 16 Jan | "Messe-Express"; a trade fair for apprenticeships is announced for that day |
| Saturday | Hamburg, 386(Shuttle) | 75 | 10 and 16 Jan | Othmarschen to the arenas; a horse show is announced for that day |
| Saturday | Paderborn, SC1, SC2, P+R, E4 | 112 | 9 and 16 Jan | to the stadium; home match against Köln on 16 January |

The dates of the events come from search summaries, not from the organisers' pages.

- `only_ours.py <database>`: lists lines that run on our date and on at most one other date of that kind. Needs the database after `select_service_days.py`. Takes seconds. **A hint, not a verdict:** a new line looks the same, and so does a bus standing in for a train (S19 and RB38 near Köln, RB62, S2E, EV2). Of 19 lines printed, the seven above are events. Left alone: replacement buses, night buses, and lines whose reason was not looked up (N19 München, 935 Duisburg, BB50B and BB50C near Stuttgart, 14 Kassel, NE 42, N74).
- `event_lines.patch`: for `prep/select_service_days.py` of the branch common-rebuild at abb8b480. The seven lines stand in a list with their date, so another date is not touched by it. Does not apply to timetable-rules and always-on-timetables, where the file is older.

**Tried:** the whole step, with and without the patch, on the German timetable. Mon-Thu 847,598 trips instead of 847,672, Saturday 522,295 instead of 522,573, exactly the 74 and 278 listed. Friday and Sunday keep their number of trips. Not run: the steps after it, the map itself, other countries.
