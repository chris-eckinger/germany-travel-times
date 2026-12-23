# FlixBus and FlixTrain, for all countries

State: days ready (23 December 2026), walks not yet, not on the site.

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
- **D-Ticket:** not valid in any of these trips.
