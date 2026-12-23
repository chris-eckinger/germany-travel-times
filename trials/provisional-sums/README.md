# Provisional values in the sums of a long list

`break-off.patch` belongs on d86c55c4 ("show first, correct afterwards", branch claude/always-on-tiles).

**Fault:** when a list grows past the limit for long lists (12 places, 6 on phones) while a search is still running, that search is broken off, but the values it had already handed over stay in the sums. If they were provisional, nobody corrects them, the map counts as complete, and the kept lists would store the wrong sums.

**Repair:** what a broken-off search has put into the sums is thrown away and worked out again.

**Check** (Chromium, laptop size, all of Germany, from 12 to 14 places in the middle of a search, sums compared with an undisturbed calculation, 96 tile groups). To force provisional values, each search's times were handed over 600 minutes too late at first and correctly at its end:

| Switched after about | d86c55c4, groups wrong | With the patch |
|---|---|---|
| 40 groups | 60 and 50 | 0 and 0 |
| 70 groups | 86 and 86 | 0 and 0 |

Without forcing, no provisional value was caught in 19 switches where this was looked at, and no sum was wrong. So the fault is real in the code but was not seen in natural use.

Not tested: phone size, Firefox, Safari, the patch together with the joined list patch (one place in `searchNext()` has to be joined by hand).
