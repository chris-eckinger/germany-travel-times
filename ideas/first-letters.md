# Which stations after the first letters?

From web search. 23 December 2026. Not on the page yet; a patch is ready in `trials/first-letters/`.

**In short.** Type "lon", and the page's own station list shows Lonzée, Longwy and Longton, but not London. "bar" gives Barr and Barry, not Barcelona. The reason: among equal matches the shortest name wins. **The town with the most trains first, one entry per town,** puts the right town into the list after three letters for 82 of 100 people instead of 71 (Germany), and for 66 instead of 54 (all countries). It needs one number per station, about 15 kB.

This list is what a visitor sees while the address search is slow (more than half a second) or does not answer. With a fast answer the address search decides, and nothing changes. It was not reachable from here, so its own order was not tested.

## The idea

Search engines complete a question after a few letters. The [survey of query auto completion](https://doi.org/10.1561/1500000055) (2016, about the first quarter read in full text) names a simple rule that heuristics seldom beat: what most people ask for comes first. We have no questions of visitors and want none. **The number of trains a day can stand in for them.** The rule alone has a weakness: "ham" then gives seven stations in Hamburg. The survey's remedy is variety, here: one entry per town.

## The trial

21,538 train stations of the 19 published countries, with the page's own search code. Who searches is drawn by residents, not by trains, so that the rule is not tested against itself. Each cell: how many of 100 have what they mean among the seven entries; an entry within about 2 km counts.

| | 2 letters | 3 letters | 4 letters |
|---|---|---|---|
| **Means the town**, Germany: today | 42 | 71 | 86 |
| one per town, most trains first | **52** | **82** | **91** |
| all countries: today | 18 | 54 | 83 |
| one per town, most trains first | **26** | **66** | **88** |
| **Means one station**, Germany: today | 25 | 59 | 79 |
| one per town, most trains first | 34 | 67 | 83 |
| most trains first, without towns | 36 | 70 | 85 |
| all countries: today | 14 | 50 | 82 |
| one per town, most trains first | 19 | 60 | 85 |

In the first place (only one entry is shown while the address search is slow and a town is asked for): 49 instead of 39 after three letters, Germany, for the town.

| Typed | Today | One per town, most trains first |
|---|---|---|
| lon | Lonzée, Longwy, Longton, Longueau | **London Bridge**, Long Eaton, Longbridge |
| bar | Barr, Barry, Barca, Barnes | **Barcelona-Sants**, Barking, Barneveld |
| par | Pardubice, Par, Parla, Parga | Pardubice, **Paris Montparnasse**, Partick |
| fra | Frankenthal, Frankfurt Hauptbahnhof | **Frankfurt Hauptbahnhof**, Frankfurter Allee (Berlin), Frankfurt (Oder) |

## How it is built

The patch differs from the trial in two points: a town with the typed letters as a whole word comes first ("Par" is a place too), and names that begin with "La" or "Gare de" wait behind. The numbers above were not measured again for it.

- Preparation, at every update: one byte per station with the trains on a weekday, on a logarithmic scale. About 15 kB for all countries together.
- Page: stations that begin with the same word within 20 km form a town; its main station stands for it, otherwise the busiest one. The order among towns is the sum of their trains. Then single stations, most trains first.
- One question takes 2 ms on this machine, against 5 ms for today's order (both without the first preparation of the names).

## Where it breaks down

- "mar" still misses Marseille in the list of all countries: Munich's Marienplatz and Martorell have more trains.
- Paris comes second for "par", behind Pardubice, probably because many stations in Paris do not have the town in their name.
- For someone who means one certain small station, "most trains first" without the towns is a little better (70 against 67).
- Residents stand in for visitors. What people really type is not known.
- Gains after five letters are small (Germany, town: 95 instead of 91).
