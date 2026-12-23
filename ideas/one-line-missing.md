# What if this line did not run?

From genetics: switch off one gene after another and see what the cell cannot do without. Here one line after another is taken out of the timetable and all journeys are worked out again. Programs, results and picture: `trials/one-line-missing/`. Tried on 23 December 2026 with the German weekday timetable.

## What came out

120 starting places spread by residents, four times of day, 4,590 places to go to (near ones count more, up to 120 km). Of 22,623 lines, 3,001 are used in at least one fastest journey. The 900 most used were taken out one by one, and every fifteenth of the rest.

- **How much a line is used says little about how much it is missed** (agreement in order 0.57, where 1 would be the same). Of the 100 most used lines only 58 are among the 100 most missed.
- For the people who use it, a missing line costs 13 minutes in the middle. For 27 percent of the lines it is under 5 minutes, for 22 percent over 30, for 3 percent over an hour.
- Used by many, missed by hardly anyone: RE1 (Ostdeutsche Eisenbahn) 1 minute, line 15 in Cologne and Bonn 2 minutes, X77 near Stuttgart under 1 minute. Something else runs alongside.
- Used by few, missed badly: bus 195 in the southern Emsland 125 minutes, bus 446 near Dresden 105 minutes. Nothing else runs there.
- About 140 lines make up half of all minutes lost.

![Two lines missing](../trials/one-line-missing/two-lines.png)

Left: without the RB15 along the Danube, 52 of 195 places within 70 km lose over 5 minutes per journey, and 37 of them have no stop of that line themselves. Right: without the RS12 only the three places at the end of its valley lose much. Black is the line, one dot is one place.

## What it could be good for

1. **Guarding updates (true travel times).** Compare a new timetable with the old one not only by the number of trips but by these lines first: if one of the most missed ones is gone or has lost half its trips, stop and look. A list of 300 names is enough.
2. **A picture for people (a suggestion, nothing to build now).** Click on a line, and the map shows which places it carries. Useful when a line is to be cut or is closed for months. One line for one region takes about a minute and a half on one processor core here; in the browser it would be the usual map computed twice.

## Limits

- Few starting places: a line next to one of them looks more important than it is. The order of single lines is therefore rough; the general statements hold for the 900 lines together. For a real list, start from several thousand places.
- Own small journey search, not the map's: walking in straight lines times 1.3, up to 500 m between stops, two minutes to change, at most five hours. Who finds nothing within that walks or counts as five hours, so losses over two hours depend on this limit.
- A "line" is a name at one operator. Two lines of the same name at one operator count as one.
- Nobody is on replacement buses, and nobody travels by car.

## Read for this

In transit research this is known as a "full scan"; new is only its use for checking a timetable and for the map.
- "Robustness of the public transport network against attacks on its routes", arXiv 2409.12460 (full text, most pages): whole lines removed in Buenos Aires; looks at which parts stay connected, not at travel times. Removing the line that lies on most shortest paths does the most harm there, once a fifth is gone.
- "The value of new public transport links for network robustness and redundancy", https://doi.org/10.1080/23249935.2015.1087232 (abstract): a new line in Stockholm helps in every disruption, yet some disruptions get more costly, because people had come to rely on it.
- "Beyond a complete failure: the impact of partial capacity degradation on public transport network vulnerability", https://doi.org/10.1080/21680566.2016.1267596 (abstract).
- "Measuring the vulnerability of public transport networks", https://doi.org/10.1016/j.jtrangeo.2014.01.008 (title only).
