# Germany: more buses and ferries (24 December 2026)

Germany's days with the trips that the country's file lacks. Base: `country-data/germany/built` of `claude/always-on-timetables` (weekday file bb4c4a2d, stations 0e01dc8f as git names them).
Every trip and stop of the base is still there, unchanged; old stops keep their numbers. **Trip numbers change, and 2,147 stops are new** (numbers 247319 to 249465, `new-stops.tsv`).

| Step | Settings | Trips Mon-Thu / Fri / Sat / Sun | New stops |
|---|---|---|---|
| 19 bus lines, 2 Rhine ferries, North Rhine-Westphalia | `countries/germany-lines-vrr.json` | 572 / 581 / 426 / 322 | 54 |
| 8 car ferries by hand | `countries/germany-ferries.json` | 857 / 857 / 808 / 756 | 12 |
| Schleswig-Holstein | `countries/germany-trips-schleswig-holstein.json` | 1,421 / 1,375 / 358 / 38 | 1,302 |
| Baden-Württemberg, Rhineland-Palatinate, Saarland (NVBW) | `countries/germany-trips-nvbw.json` | 1,523 / 1,445 / 733 / 426 | 486 |
| Westerwald, **still the timetable before 13 December 2026** | `countries/germany-trips-westerwald.json` | 788 / 758 / 130 / 72 | 293 |

`trips-*.tsv.gz`: every trip added in the last three steps, with line, days, first and last stop.

## To do after this

1. Walks: tiles, `stations.walk.bin`, `tile-starts.bin` and footpaths with the new `stations.bin`; the ferry landings are new stops too.
2. All links with Germany, the groups and the ticket files, in full: they name trips by number. Until then `checks/links_fit.py` rightly fails.

## Commands, from the repository folder

The three files are fetched by hand into a folder of their own, here `files/`: the address of Schleswig-Holstein's file changes with every update (see `source_page` in the settings).
Each step reads the folder the step before has written. About 3.2 GB of memory at most, 1 to 5 minutes each, one after another.

    python3 -I prep/cut_feed.py files/nrw_whole.zip countries/germany-lines-vrr.json files/nrw.zip
    python3 -I prep/add_lines.py country-data/germany/built countries/germany-lines-vrr.json none files/nrw.zip work/1
    python3 -I prep/ferries_by_hand.py countries/germany-ferries.json files/ferries.zip
    python3 -I prep/add_lines.py work/1 countries/germany-ferries.json none files/ferries.zip work/2
    python3 -I prep/missing_trips.py germany work/2 countries/germany-trips-schleswig-holstein.json files/sh.zip work/sh.tsv.gz work/3
    python3 -I prep/missing_trips.py germany work/3 countries/germany-trips-nvbw.json files/bw_rp_sl.zip work/nvbw.tsv.gz work/4
    python3 -I prep/missing_trips.py germany work/4 countries/germany-trips-westerwald.json files/bw_rp_sl.zip work/westerwald.tsv.gz work/5
    python3 -I prep/check_added_trips.py work/5 countries/germany-trips-nvbw.json files/bw_rp_sl.zip 20          (the same for the other two)

Start from the base named above, not from the days in this folder: those have the trips already.
The lines on demand of `trials/drivable-lines` were not run again: none of those trips has changed. `built/drivable-lines.json` names the new files.

## How trips were compared

By stops within 350 m and times, and by line number; the rules stand at the top of `prep/missing_trips.py`. Unsure means left out. Trips on the day for Monday to Thursday:

| | Schleswig-Holstein | NVBW | Westerwald |
|---|---|---|---|
| ours already | 21,737 | 155,160 | 1 |
| added | 1,421 | 1,523 | 788 |
| unsure, left out: another edition of a line of ours | 1,133 | 874 | 0 |
| the rest of a line that is mostly ours | 802 | 596 | 2 |
| ours within ten minutes | 675 | 663 | 2 |
| half of it is ours | 529 | 785 | 7 |
| ours drives the same way | 182 | 524 | 36 |
| a stop abroad | 0 | 1,180 | 0 |
| a ride no bus can make | 4 | 7 | 2 |
| twice in the file | 7 | 16 | 19 |

Trains, buses in place of trains, coaches and ships were not looked at.

## Westerwald: how to swap

The file ends these lines on 11 and 12 December, although they run on. So their trips are those of 9 December (Monday to Thursday), 11, 12 and 6 December. Their ids begin with `westerwald:`.
The file is renewed every week. As soon as a new one has the lines on the dates of the other settings, leave the Westerwald step out: `germany-trips-nvbw.json` then finds them by itself.
Line 438 is not in the file at all; 466 is a seasonal bus for bicycles without trips on these days.

## Sources for the page

Already in `web/legal-notice.html` and `web/mapview.js`; the wording for the tables is in `TECHNICAL-NOTES.md`.

- AVV, NWL, VRR, VRS (Soll-Fahrplandaten NRW), CC BY 4.0
- nah.sh, CC BY 4.0
- MobiData BW / NVBW, Datenlizenz Deutschland – Namensnennung – Version 2.0. It asks for the provider, the licence with its link, the link to the dataset, and the note that the data were changed.

The Deutschlandticket counts on all buses added, by the general rule (`prep/ticket_coverage.py`). For the community buses (Bürgerbus) nobody has checked it; some may not accept it.

## Left out on purpose: side villages in Mecklenburg-Vorpommern

An earlier program gave each side village of the on-demand buses a run of its own, so that the main road keeps its minutes (program `prep/side_villages.py`, kept here, not used;
it needs "side_villages": [{"operator": "Verkehrsgesellschaft Mecklenburg Vorpommern mbH", "why": "..."}] in `countries/germany-repairs.json`). The base repairs the same buses in a newer way: the whole list is driven at 40 km/h and split
(`trials/drivable-lines`). Both together do not work. For a later step:

1. take the original times of this operator's trips again, from the days before the newer repair (weekday file 9f776234): 1,219 trips changed on the day for Monday to Thursday, 752 of them in two parts;
2. undo the newer repair for these trips only, and take the operator's lines out of the list in `trials/drivable-lines`;
3. run the program: about 13,000 runs more on the days Monday to Friday;
4. check around Hagenow, Parchim and Ludwigslust, where the newer repair makes 13 to 18 % of the residents 10 minutes or more slower.
