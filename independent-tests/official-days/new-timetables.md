# The new timetables of 24 December 2026 (version e9584d04)

| What | Compared with | Result |
|---|---|---|
| Joined trains | operators' timetables, 21 trains | see `joined-trains.md` |
| Finland, Friday 8 January 2027: 16 trains gone | the operator's open train list (rata.digitraffic.fi) | right: they do not run that day; the morning trains Helsinki–Riihimäki both ways, to Hanko and from Kouvola now equal the list |
| Finland, Norway, Great Britain: 1 to 2 buses a day slower | nothing | not compared; nothing else changed there |
| Germany, slowed village buses, weekday: 2,663 trips | distance in straight lines (`slowed_buses.py`) | none needed less than 60 km/h from stop to stop before; now 20 to 40 |
| Romania, weekend: about 140 trains on other days | no source that a program may read | pattern plausible (early trains Monday to Saturday, evening trains Sunday to Friday), not proven |
| Saarbrücken–Forbach | the timetable itself | the second "Forbach" 4 km away is the border point: nobody gets on or off, trains run through |

`hoplist.py <before> <after> <day> <lines>` lists changed trips from two dumps; `slowed_buses.py <folder>` reads the same dumps.
