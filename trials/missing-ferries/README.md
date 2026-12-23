# Missing ferries: programs

Results: `ideas/missing-ferries.md`. All read a scratch folder named in the environment variable `WORK`. They were run in that folder; these copies have only their paths changed.

1. `street_map.py`: all ferry lines from a street map extract of Germany (OpenStreetMap contributors, ODbL).
2. `compare.py`: which have a counterpart among the ship lines of the timetable.
3. `links.py`: opening hours, crossing time, links between stops.
4. `with_without.c`: times between places without and with these links.
5. `look.py`: the table.

Inputs 2 to 4 also use the tables of `trials/one-line-missing/prepare.py` and the places of `trials/hidden-borders/pick.py`.

Other countries: `street_map.py` on each country's extract, then `countries.py COUNTRY...` (Denmark with Ireland, Finland with the Netherlands, Norway with Sweden, Great Britain alone), `countries.c`, `countries_look.py`. They use the merged tables of `trials/hidden-borders/countries_make.py`.
