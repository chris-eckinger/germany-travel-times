# FlixBus and FlixTrain, for all countries

State: days and links with 19 countries ready (23 December 2026, on the country files of 4994d17, Romania new), not on the site. FlixBus is ODbL, so it stays in published files of its own, loaded beside the regions like the Paris/Lyon set, never written into a country's or region's file.

- **Source:** [Horaires théoriques du réseau européen FlixBus et FlixTrain](https://transport.data.gouv.fr/datasets/flixbus-horaires-theoriques-du-reseau-europeen-1), Flixbus France, file of 20 December 2026, valid to 20 June 2027. Licence ODbL 1.0 (share-alike), so these files stay apart from every country's (`country-data/set-flixbus/`, credit in `set.json`).
- **Made by** `python3 -I prep/flixbus_set.py <unpacked file> country-data country-data/set-flixbus` (about a minute). Its head gives the rules. Run it anew at every update: what a country's file has already is worked out each time.
- **Days:** Wednesday 13 January 2027 with the coach rule, then 15, 16 and 17 January.

| | Mon-Thu | Friday | Saturday | Sunday |
|---|---|---|---|---|
| Trips with a ride between two stops on the site | 1,989 | 2,804 | 2,753 | 2,818 |
| of them whole in a country's file | 1,217 | 1,563 | 1,485 | 1,571 |
| there at other minutes, so left out | 8 | 7 | 44 | 15 |
| in the set | 764 | 1,234 | 1,224 | 1,232 |

- 1,024 stops, 725 of them in countries of the site. 103 of the 764 are not of the Wednesday itself but of the coach rule.
- **FlixTrain:** 7 or 8 a day. Germany's file has most of them without some stops (Recklinghausen, Berlin Gesundbrunnen), three or four not at all.
- **Checked** with a second reader (every ride against the raw file): 0 wrong stops or times, every trip on its day or from the coach rule, none twice.
- **Left as it is:** two pairs of trips a day with the same stops and times; a trip held in part may stand twice with minutes that differ.
- **D-Ticket:** the section between two stops counts when both lie outside Germany; never a section inside Germany or across its border. The files here say 0 everywhere, `prep/ticket_abroad.py` sets it when all timetables are joined.

## Links with the countries

`country-data/set-flixbus/link-<country>/` has the files of an ordinary link, the country first, the set second; `footpaths.bin` has the 82 walks among the set's own stops. No trip is replaced or joined.

- **Same stop:** 835 pairs. At most 40 m apart, or at most 150 m (trains 500 m) where the country's own file has FlixBus or FlixTrain calling. 82 pairs are more than 40 m apart, the widest 203 m (FlixTrain in Duisburg).
- **All others** get real walks by the rule of every country: 135,278 from tiles (49,110 in Romania, whose own file has trains only), and those to stations. Every stop inside a country of the site is a pair or has walks from tiles; the waypoints in Germany need none.
- **Checked** with a separate path search in Lithuania (4 stops) and Romania (12), before that in Luxembourg and Slovakia: the same seconds, no walk within 780 m missing.
- **Known:** paths end 8 km from a stop. A walk longer than that (about 26,100, most in Romania, Slovakia, Spain and France) may be given longer than it is, never shorter.
- No lists of far stops for "D-Ticket only" (`link-ticket-*.bin`).

**When a country's timetable or tiles change** (`built-for.json` holds the fingerprints), in this order, before all timetables are joined. `checks/links_fit.py` says whether they still fit. Cut the paths only after the first step: a new set has new stops (48 in Romania this time).

```
python3 -I prep/flixbus_set.py <unpacked file> country-data country-data/set-flixbus                          1 minute
python3 -I walking/set_paths.py country-data/set-flixbus country-data <work>                                   20 minutes, only for new stops
walking/target/release/extract_walk_graph <work>/circles.osm.pbf <work>/graph                                  1 minute
python3 -I walking/set_links.py graph <work>/graph country-data/set-flixbus country-data <work>/links          1 minute
python3 -I walking/set_links.py country <country> country-data/set-flixbus country-data <work>/links           for each of the 19, 8 minutes in all, two at a time
```
