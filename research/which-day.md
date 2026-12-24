# The map starts with Mon–Thu, the group meets on Saturday (24 December 2026)

**Result: nothing to build. With "On average" the best meeting place found for Mon–Thu is nearly always good enough at the weekend too. With "Longest trip" it often is not.** That is worth knowing for the decision on that view.

The day is a switch in the panel already and stands in the legend. The question is only what it costs to leave it alone.

**Measured.** 120 homes in Germany (40 each in cities, in between and in the country), from the home to all inhabited tiles, the page's usual hours by day. 300 random groups of three, homes up to 400 km apart. "Loses": the best spot for Mon–Thu against the best spot of that day, in the view's own measure and with that day's times.

| | Best spot is another one | Loses 10 minutes or more | One in ten loses at least |
|---|---|---|---|
| On average, Saturday / Sunday | 12% / 13% | 2% / 1% | 0 / 1 min |
| Longest trip, Saturday / Sunday | 38% / 41% | 21% / 26% | 27 / 35 min |
| Longest trip, without homes in the country | 27% / 34% | 12% / 15% | 12 / 18 min |

**The time itself** at the spot chosen for Mon–Thu, on average: typically 3 minutes longer on Saturday and 7 on Sunday; in one group in ten 15 and 23 minutes or more.

**One home, the colours around it**, weighted by residents, 20 minutes to 1 hour away: from a home in a city 24% of residents stand in another colour on Saturday and 37% on Sunday, from one in the country 71% and 74%. The typical difference there is 2 and 3 minutes from a city, 11 and 14 from the country. So for "where to live" in the country the day matters, and who lives there will hardly be surprised.

**Why "Longest trip" suffers.** One person decides the whole value, so one thin weekend timetable moves the spot. In the average it is one of three. The same shows with a missing bus ([home-gaps.md](home-gaps.md)).

**Would a visitor notice it, and miss it?** They cannot notice it without pressing the other day. For the average they would miss little.

**Looked at and dropped:** a line in the card such as "On Sunday 14 minutes longer" needs a second calculation for every place, on phones too. A question "When do you meet?" at the start stands in the way of all who only look. Starting with Saturday for several places is a guess about people.

**Limits.** Germany only, one timetable; a third of the homes in the country is more than a random draw of residents would give. Saturday and Sunday are 19 and 20 December 2026, Mon–Thu is 13 January 2027. Groups are made up, and nobody was asked when they meet.

Scripts: [`week.mjs`](which-day/week.mjs) (times), [`week.py`](which-day/week.py) (comparison).
