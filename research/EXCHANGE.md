# Exchange with the other research sessions

What was passed between the storage format and the others, and what came of it. Newest first within each part.

| Idea or question | From | Answer or test | Outcome |
|---|---|---|---|
| Unpack the prototype's tile files faster | storage format, for the tiles session | `trials/tile-regions`: 2.7 times as fast, walks all equal, 8 tile middles off by 1 cm | handed over |
| Smaller tile files | storage format | on the prototype's files only 2% found, not the 40% seen against today's page | dropped |
| Regions as files of their own, trips cut at the border, values handed over at crossing points | timetables session | accepted; crossings without a station of their own | being built; to be compared with its reader on unpacking plus searching |
| Several places in one pass over the prepared rides | faster search | the window order suits it, because a trip's own rides stay in order. Its own figures: inside one region 1.9 to 2.2 times as fast with 8 places; for all of Germany no gain | it writes the pass once the region reader is ready |
| Marking rides that never bring a useful change | faster search | only 17% of rides ever had one with 32 places, but which ones depends on the place | not used |
| Many exact searches inside one region, for the shared table | regions and shared table | the same reader will serve; several starts at once not measured here | open |
