# Ideas from electricity grids, telephone and internet networks

Question: after a change in one country, the shared table (branch `claude/research-regions`, `trials/regions`) still runs the calculation over all regions in full. Can only
that be redone which the change can reach, with proof?

**Answer: not needed. The full calculation can be made about seven times faster, with exactly the same values.**

## 1. Leave out the arrows that a detour replaces (works, exact)

**Idea.** A router does not need a line of its own to a place it reaches over a neighbour anyway. In the graph over the crossing rides, an arrow a -> c can go when a -> b and b -> c
are there. Mathematics calls this the transitive reduction.

**Why nothing changes.** The calculation asks of every crossing ride only: what is the best arrival among all rides that can still be reached from here?

- *Next rides:* without the arrow, every ride still reaches exactly the same rides. So every value stays the same.
- *Other rides* ("could one take another exit that is at least as good?"): if b leads to c, b is never worse than c. So c can go from the list when b is in it.
- All arrows lead to later rides, so there are no circles. The program stops if one leads back.

**Measured.** 16 countries, a weekday, all connections, 71,242 crossing rides in the window, 24 regions (a stand-in cut of our own that no walk crosses), 4 cores.

| | before | after |
|---|---|---|
| Arrows to next rides | 16.4 million | 2.04 million |
| Arrows to other rides | 15.5 million | 1.75 million |
| Calculation over all regions | 64 to 87 s | 8 to 10 s |
| Finding the arrows to leave out | | 1.1 s, 0.64 GB of memory |

After a made-up change (in the regions named, every 20th trip that starts there 3 minutes later, every 50th gone), first step only, one run each:

| Regions taken over | before | after |
|---|---|---|
| 17 of 23 | 90 s | 33 s |
| 6 of 23 | 148 s | 90 s |

What remains there is mostly the searches in the changed regions. The choice of rides (28 and 54 s) is not touched by this.

**Checked.**

- A checksum over all values and all possible first crossings, with all arrows and with the reduced ones: the same (`networks/sums.cpp`, with and without `ALL_ARROWS=1`).
- After two changes in a row, the finished table against the full search at 12 places, both directions: 180 million values, no difference.
- The table is as large as before (217,022 rides against 217,046). It is not the same ride for ride: which of several equally good rides is taken depends on the order of the threads, before as well.

**Not tested.** The real cut with 46 regions and 20 countries, Friday to Sunday, D-Ticket, a real new timetable. Memory grows with the square of the crossing rides: twice as many need four times as much.

**Use.** `networks/leave_out_detours.patch`, on commit 004afda of `claude/research-regions`: one new file and three lines in each of the two programs. Kept regions stay valid.

## 2. Prefer the arrows chosen last time (no gain)

So that the new choice stays close to the old one. Together with keeping all rides chosen before, the choice of rides took 13 to 15 s instead of 53 to 77 s, and after seven changes in a row the table
was 1.9% larger than a fresh one. But that test had unchanged ride numbers, which real timetables do not have. On top of the way the regions branch keeps rides (per unchanged region) it
gave nothing: 28.7 against 27.7 s. Left out.

What it does show: rides chosen before could be kept in *changed* regions too, if a ride is recognised by stations and times instead of its number. Any ride may be put into the table beforehand,
because every needed pair is checked at the end. Not built.

## 3. Redo only what changed, in the calculation over all regions (not built)

Grids do this when one line fails: only the part of the solution that depends on it is calculated again. Here it would need all values of the last run (tens of GB) or a fingerprint of each. With 9 s for everything it is not worth it.

## Reading

| Branch | Looked at | What it gave |
|---|---|---|
| Grid solved again after a small change | partial refactorisation 1986, compensation 1972 (abstracts) | Section 3 |
| Routers after a failed line | book "Network Recovery" 2004 (list), guide to paths in changing networks 2021 (abstract) | Stop where a value comes out the same; section 3 |

The transitive reduction is textbook knowledge; no paper was read for it.

## Running it

`networks/cut_groups.py <dump> <regions> <output>` makes the stand-in cut, `networks/change.py <dump> <new dump> <cut> <regions, with commas> <number>` the made-up change. Then as in `trials/regions/README.md`. `sums.cpp`
is compiled beside the headers of `trials/regions` as they were at commit 95e6544.
