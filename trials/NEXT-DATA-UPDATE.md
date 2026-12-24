# For the timetable update after the one of 24 December 2026

Collected findings; none is in the data yet.

- **Event-only lines in Germany** that ran on our dates: Freiburg SC (74 trips Monday to Thursday), Karlsruhe M (91), Hamburg 386 shuttle (75), on Saturday Paderborn SC1, SC2, P+R, E4 (112). Patch: `trials/event-lines/` on `claude/ideas-genetics-search`. Needs a German build from the source.
- **Netherlands, weekend:** city transport thinner on 2 and 3 January than two weeks later: HTM The Hague -6 %, RET Rotterdam -5 %, EBS -5 % (`trials/dates-2027/`).
- **Germany, towns with nearly no buses:** Bad Marienberg in the Westerwald (one call on a weekday, although VRM's timetable book has at least lines 449, 464, 483 and 957), Rennerod beside it, Kellinghusen (12), Werlte (21). Check: `ideas/astro-physics/web_gaps.py` on `claude/ideas-astro-physics`.
- **Plzeň, city line 43** is missing, 16 trips on working days.
- **S5X at Gößnitz:** join the single trains the operator's notice names (e.g. 32874/37504). The S5 entry ends probably on 14 March 2027.
- **Finland, Friday:** the 16 trains of `trials/surplus-trains/` have to go again after a new build.
- **Great Britain, coaches from the Continent to London one hour late** at every stop: 17 on a weekday, 22 on Sunday (already so in the version before). Five of them stand in Germany's file too, always exactly 60 minutes earlier (Hamburg 12:55, not 13:55); coaches from London are right.
  Probably the start is given in the local time of the first stop and read as British time. Check at the source first, then minus 3,600 seconds for the trips of this file that begin on the Continent. Programs: `ideas/astro-physics/fringe_twins.py`, `fringe_ends.py` on `claude/ideas-astro-physics`, section 62.
