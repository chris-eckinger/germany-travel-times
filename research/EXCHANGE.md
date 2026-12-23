# Exchange with the other research sessions

What was passed between the storage format and the others, and what came of it. Newest first within each part.

| Idea or question | From | Answer or test | Outcome |
|---|---|---|---|
| Unpack the prototype's tile files faster | storage format, for the tiles session | `trials/tile-regions`: 2.7 times as fast, walks all equal, 8 tile middles off by 1 cm | handed over |
| Smaller tile files | storage format, on a question of the lead | on the prototype only 2% more; for today's page `engine/TILE-FILE.md`: 175.7 to 76.5 MB for all countries, same tiles bit for bit, Germany's ready in 6 instead of 12 s at 50 Mbit/s on a slowed processor | in the page and the packaging; files come with the longer walks |
| Regions as files of their own, trips cut at the border, values handed over at crossing points | timetables session | built and compared (`trials/regions`): 22% smaller, same values, but search 27 to 33% slower inside regions | its files stay |
| Store each footpath once | storage format, for the timetables session | 0.9 MB of 12.06 MB less | handed over |
| Several places in one pass over the prepared rides | faster search | the window order suits it, because a trip's own rides stay in order. Its own figures: inside one region 1.9 to 2.2 times as fast with 8 places; for all of Germany no gain | regions keep the sorted ride table, so its pass over that table is the one to use |
| Marking rides that never bring a useful change | faster search | only 17% of rides ever had one with 32 places, but which ones depends on the place | not used |
| Many exact searches inside one region, for the shared table | regions and shared table | the prototype's own region reader is faster and serves | settled |
