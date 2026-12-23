# Lines that end at the turn of the year

Many companies enter their timetable only up to New Year. Their lines are then missing on our January days, although they most likely go on. This turned up in Great Britain, France, Spain and Sweden. `lines_that_end.py` lists such lines for any timetable file in the GTFS format.

    python3 lines_that_end.py FILE.zip [MORE.zip ...]        (needs duckdb; --all also lists the lines that are replaced)

**What it lists:** lines that run in the week of 14 to 20 December, have no trip after 6 January, and whose stops lose at least half of the line's calls in January. If another line serves the same stops as often as before, the line counts as replaced. Files of one area belong in one call, because the successor may stand in another file.

**Where to start:** the count "with nothing within 500 m" gives the places where no line of the given files stops nearby in January. A line that ends beside another stop is a smaller loss. (Taken over from the search made for Finland.)

**What to do with the list:** it is a question, not an answer. Look at the operator's page before a line is carried on.
- "new in December" is often a Christmas service, "in place of trains" a replacement for works. Usually leave both out.
- Carry on an ordinary week's timetable, not the days from 21 December on, which can be the Christmas timetable.
- A line that is already carried on by the country's own program still appears here, because this reads the source file.

**Files that begin late.** Some files always begin with the current day. With no trips in the week of 14 December, the first version answered "0 lines" without a warning. Now the program counts the trips on 15, 16, 22 and 23 December, falls back to 22 and 23 December or the 23rd alone, compares them with the same days of the week in January, and says so. A single late file among others is named and should be run alone.

**The same bus under another line.** A line can end while the bus runs on at the same time under another number or none. Carrying it on would show it twice. The program looks for a January trip that calls at half or more of the same places within 15 minutes; lines where this holds for 80% of the trips are only counted. (Both points were found by the session for Finland: lines 400 and 730.)

**What it does not see:** lines that keep a few trips (`prep/thinned_lines.py` does), other formats than GTFS, and the true number of trips where a file gives only a frequency. A replacement is judged by the number of calls at a place, not by where the buses go.

**Tests on 23 December 2026:** a made-up timetable with nine lines gave the expected answer for each. Four French files known to end at New Year were found (La Ciotat, Nord Bassin, Côtes d'Armor, the Grenoble cable car: 73 lines, 5,992 trips a week); two files that go on gave none. The count "with nothing within 500 m" was compared with a separate calculation on 247 random places: 137 against 138 (distances are taken between squares of about 200 m, so borderline places can fall either way). A made-up file of 1.5 million trips took a little over a minute and about 6 GB of memory. Finland's file of 23 December (53,476 trips on that day): 68 lines without a successor, most of them on Åland and around Salo; 114 run on under another line, 400 and 730 among them.
