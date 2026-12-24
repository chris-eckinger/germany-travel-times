# Water, power and telephone networks: count the people, not the pipes

24 December 2026. Question: what do the engineers of these networks know that helps the map? Overlap checked first: `networks.md` (how networks calculate and send), `one-line-missing.md` (the weakest line), `living-navigation.md` 13 and 15 (a second way home, what has silently gone missing), astro-physics 53 (planted faults), earth-weather (few, well-chosen measuring points).

**In short:** one thing works, a check for new data. Nothing for the page itself.

## 1. A walk meter for every area (works, small)

**In the field.** Two habits.

- *Water: a meter for each district instead of many gauges.* Networks are cut into districts of about 500 to 3,000 connections and the inflow at night is watched. In a simulation with 194 real repair places, gauges for pressure gave grounds to dig in 5 cases (3 in the right district); meters for the inflow of whole districts, assumed there and not real ones, named the right district in 85.
- *Power: count customers.* The usual yearly figures count how many customers were cut off and for how long, not how many cables failed.

**Here.** `prep/check_update.py` compares two editions by stop calls. It does not look at walks, and thinly served countryside has too few calls to be named. Section 15 of `living-navigation.md` had found the same hole: lost walks showed in no count, only in 4 of 6 cases by searching. So walks are counted directly, per square of 25 km (`pipes/walkmeter.py`):

1. walks between stops that both editions know: which are gone?
2. residents whose nearest stop is now over 5 minutes farther on foot, or gone. A square is named from 1,000 people on.

**Real editions**, 23 December midday (755cde90) against the newest country files, 20 countries, about 5 minutes:

- 19 countries: nothing named. No false alarm.
- **France: five squares, about 43,000 residents.** The largest: 21,000 east of Pertuis, for one of them 4 minutes to the nearest stop before, 72 now; 9,000 around Apt; 8,000 north of Orange. The existing check says "nothing to look at" for the same two editions.
- For Pertuis and Apt the reason stands in `countries/france.md`: on-demand buses listed with invented times were left out on purpose. So probably no fault, but a decision that takes the only stop from tens of thousands of people, and I found that number in no note. It is on the live page already (34573cc0: 1 stop with 2 calls east of Pertuis, before 9 stops with 288). The other three squares were not looked into.

**Planted faults.**

| Fault | Named |
|---|---|
| all walks between stops within 12 km gone, 12 places each in 20 countries | 9 to 12 of 12 in most; 5 or 6 in Latvia, Estonia and Slovakia, where many squares have under 30 such walks |
| no stop within 2 km of a place, 24 places each in Ireland, Denmark, Czechia | 56 of the 60 that hit 1,000 residents or more |

**When it matters.** `trials/NEXT-DATA-UPDATE.md` plans to make the walks of all countries again, with exceptions to the rule that puts lost walks back. That rule is why the count is so quiet today; with the exceptions something can go missing.

**Limits.** Germany's tile files hold no residents, there it counts tiles. Walks across borders are not counted (`checks/link_walks_lost.py` does that). It sees walks that are gone or much longer, not walks that are too short. A stop that lost nearly all its buses still counts as a stop; that is the other check's part.

**Run:** `python3 ideas/pipes/walkmeter.py OLD NEW [country ...]` in the repository folder; OLD and NEW are commits.

## 2. Looked at, nothing to pass on

- **The one weak pipe.** Engineers take one pipe out after another and count who is left dry; what can be shut off is not a pipe but the stretch between two valves. Done here for bus and train lines.
- **Few gauges, well placed.** One good way: choose each next gauge by what it adds. But to know everything a network needs gauges at 5 to 7% of its points, or more. For our check, counting per area costs nothing, so no test journeys are needed.
- **Outage maps for the public.** Some power companies show "Assessing" instead of a time they do not know, and one says that its time is that of the *last* customer in town. Showing doubt and unfinished numbers is covered in other notes. I found no study with users.
- **Telephone networks:** nothing beyond `networks.md`; hardly searched.

**Is the field worked out?** For this page, as far as one round shows, yes.

## Map of the reading

| Read | How much |
|---|---|
| [Leak diagnosis that may say "I do not know"](https://arxiv.org/abs/2608.18836) (2026) | abstract, introduction, parts of results and methods |
| [Sensor placement for real water networks](https://arxiv.org/abs/2611.12414) (2026) | full text |
| [Cost-effective outbreak detection in networks](https://doi.org/10.1145/1281192.1281239) (2007) | abstract |
| [Battle of the Water Sensor Networks](https://doi.org/10.1061/%28asce%290733-9496%282008%29134:6%28556) (2008), [review of sensor placement](https://doi.org/10.1061/%28asce%29wr.1943-5452.0000081) (2010), [Barcelona](https://doi.org/10.2166/ws.2009.372) (2009), [redundancy of water networks](https://doi.org/10.1061/%28asce%29wr.1943-5452.0000159) (2011) | abstracts |
| [Critical links](https://link.springer.com/article/10.1007/s41109-018-0079-y) (2018), [valves and segments](https://link.springer.com/article/10.1007/s11269-023-03488-y) (2023) | search excerpts |
| Size of districts: [Xylem](https://www.xylem.com/siteassets/support/white-papers/white-paper-resources/wp_optimizingleakdetection_final.pdf), [TaKaDu](https://takadu.com/blog/lets-talk-about-dma-size/); customers cut off: [EIA](https://www.eia.gov/electricity/annual/html/epa_11_01.html); outage maps: [Pacific Power](https://www.pacificpower.net/outages-safety/about-outage-map.html), [National Grid](https://www.nationalgrid.com/us/ma/electric/business/safety-outages/outage-central/our-restoration-process) | search excerpts |
