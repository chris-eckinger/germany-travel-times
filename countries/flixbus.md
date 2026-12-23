# FlixBus and FlixTrain, for all countries

State: days and links with all 18 countries ready (23 December 2026), not on the site. Whether the rides may stand in one published file with the countries' (share-alike) is open.

- **Source:** [Horaires théoriques du réseau européen FlixBus et FlixTrain](https://transport.data.gouv.fr/datasets/flixbus-horaires-theoriques-du-reseau-europeen-1), Flixbus France, file of 20 December 2026, valid to 20 June 2027. Licence ODbL 1.0 (share-alike), so these files stay apart from every country's (`country-data/set-flixbus/`, credit in `set.json`).
- **Made by** `python3 -I prep/flixbus_set.py <unpacked file> country-data country-data/set-flixbus` (about a minute). Its head gives the rules. Run it anew at every update: what a country's file has already is worked out each time.
- **Days:** Wednesday 13 January 2027 with the coach rule, then 15, 16 and 17 January.

| | Mon-Thu | Friday | Saturday | Sunday |
|---|---|---|---|---|
| Trips with a ride between two stops on the site | 1,949 | 2,748 | 2,697 | 2,762 |
| of them whole in a country's file | 1,193 | 1,564 | 1,486 | 1,572 |
| there at other minutes, so left out | 7 | 7 | 44 | 15 |
| in the set | 749 | 1,177 | 1,167 | 1,175 |

- 1,020 stops, 705 of them in countries of the site. 118 of the 749 are not of the Wednesday itself but of the coach rule.
- **FlixTrain:** 7 or 8 a day. Germany's file has most of them without some stops (Recklinghausen, Berlin Gesundbrunnen), three or four not at all.
- **Checked** with a second reader (every ride against the raw file): 0 wrong stops or times, every trip on its day or from the coach rule, none twice.
- **Left as it is:** two pairs of trips a day with the same stops and times; a trip held in part may stand twice with minutes that differ.
- **D-Ticket:** the section between two stops counts when both lie outside Germany; never a section inside Germany or across its border. The files here say 0 everywhere, `prep/ticket_abroad.py` sets it when all timetables are joined.

## Links with the countries

`country-data/set-flixbus/link-<country>/` has the files of an ordinary link, the country first, the set second; `footpaths.bin` has the 88 walks among the set's own stops. No trip is replaced or joined.

- **Same stop:** 876 pairs. At most 40 m apart, or at most 150 m (trains 500 m) where the country's own file has FlixBus or FlixTrain calling. 92 pairs are more than 40 m apart, the widest 203 m (FlixTrain in Duisburg).
- **All others** get real walks by the rule of every country: 87,012 from tiles, and those to stations. Every stop inside a country of the site is a pair or has walks from tiles; 7 points in Germany are waypoints and need none.
- **Checked** with a separate path search in Lithuania, Luxembourg and Slovakia (18 stops): the same seconds, no walk within 780 m missing.
- **Known:** paths end 8 km from a stop. A walk longer than that (about 14,800, most in Slovakia, Spain and France) may be given longer than it is, never shorter.
- No lists of far stops for "D-Ticket only" (`link-ticket-*.bin`).

**When a country's timetable or tiles change** (`built-for.json` holds the fingerprints), in this order, before all timetables are joined:

```
python3 -I prep/flixbus_set.py <unpacked file> country-data country-data/set-flixbus                          1 minute
python3 -I walking/set_paths.py country-data/set-flixbus country-data <work>                                   20 minutes, only for new stops
walking/target/release/extract_walk_graph <work>/circles.osm.pbf <work>/graph                                  1 minute
python3 -I walking/set_links.py graph <work>/graph country-data/set-flixbus country-data <work>/links          1 minute
python3 -I walking/set_links.py country <country> country-data/set-flixbus country-data <work>/links           for each of the 18, 10 minutes in all, two at a time
```
