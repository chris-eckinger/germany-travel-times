# The trip picker in WebKit

24 December 2026, the picker as of 39147884, WebKit for Linux 2.52, software graphics. `wheel_rest.patch` changes one file, `web/when.js`, and applies on 27d71899 too.

## What was found

1. **The wheel stops at a wrong hour.** Always a whole hour, and map, sentence and wheel agree, but it is not the hour the movement was heading for. Turning by 8 hours ended 5 hours on, or where it began. Two causes:
   - The first message about a movement can come late in WebKit, when the wheel is already half an hour on. Then the page draws anew before it has noted that the wheel turns, takes it for resting, and puts it on the nearest hour. That ends the movement.
   - If the browser stands still for 160 ms in the middle of a movement, the page takes that for the end.
2. **For about 0.45 seconds after a turn the hours lie on the legend, hard to read.** At the end of a turn the wheel loses its background at once, while the sheet waits 0.25 seconds and then fades in for 0.2. The rule for `#whenDial` needs the same delay as the sheet. Not in the patch.

A finger on the glass protects against the first cause, not against the second. How often a real iPhone stands still for 160 ms is not known.

## The patch

The page notes the turning first and draws then. Where the browser says itself that scrolling has ended (`scrollend`), the page waits for that, one second at most without any message, and 0.3 seconds after a finger lets go.

| `when_check.js` | Before | With the patch |
|---|---|---|
| WebKit | 86 passed, 19 failed | first run 102 and 3, second run 99 and 6 |
| Chromium | 111 passed (reported by its author) | 111 passed |

The WebKit figures are without the last part. Each run there stops at the part on arriving, which needs a changed page; that part passed on its own (5 of 5). The failures with the patch:

- First run: an hour chosen last was missing after a reload; it did not come back in 8 tries. And one turn that WebKit began only after more than a second, while the check waits 0.9.
- Second run: two of the turns at phone size stopped too early, the other failures follow from them. So the patch makes it much rarer, not impossible.

## A finger

Touches were handed to the window as GTK does it for a touch screen, so WebKit scrolled by itself, with its own momentum. All swings ended on a whole hour and stayed there. The sheet went once and came back once each time; after swings with pauses in between it can come back in the pause. No sticking.

**Cannot be judged here:** where a swing goes. With this WebKit a swing upwards runs backwards on any list that snaps, without our page too. An iPhone scrolls with code of its own.

Memory, all of the browser's page process, phone size, one place: 1,436 and 1,443 MB before opening, 1,472 and 1,501 with a finger on the wheel, at most 1,538 after six swings, 1,346 and 1,291 at rest after 24. It does not grow with turning. The window has one pixel per point; a phone with three has nine times as many, so 8 bytes for each are about 24 MB there, by calculation.

Not tested: a real phone, the trackpad of a Mac.

# The new row of hours in WebKit

24 December 2026, `web/newpicker.js`, same WebKit, software graphics. `row_rest.patch` is made on 53246d4d and also applies to c39ada76 and d0bd0084.

## What was found

1. **A page that stands still for more than a second can leave the row at a wrong hour** (4e8904d8). The page takes the standstill for the end of the swing, draws, sees the row between two hours and puts it on the nearest one. That ends the swing. Only in WebKit; Chromium had none in 30 swings.
2. **The first cure had a price.** It said that a row between two hours is not at rest, and asked again for up to 8 seconds. If a finger holds the row and lets go without a swing, WebKit for Linux leaves the row between two hours for good, so the panel came back only after 8.4 seconds. This is in c39ada76, d0bd0084 and 53246d4d. Whether an iPhone leaves the row there too is not known.

## The patch

It asks four times instead of fifty, and starts counting anew after every movement. A timer cannot fire while the page stands still, so on a page that stands still the four questions take longer by themselves; on a free page they take 0.64 seconds.

| WebKit | Without a cure | First cure | With the patch |
|---|---|---|---|
| Wrong hours in 60 swings, page standing still for 1.3 s at a time, phone size | 4 | 0 | 0 |
| The same, laptop size | 21 | 0 | 0 |
| Panel back after a held finger has let go, free page | not measured | about 8.4 s | about 1 s |

The first two columns are from c39ada76 with and without the line, the panel's 8.4 s and the last column from 53246d4d.

A finger that takes hold again 0 to 0.8 seconds after letting go keeps the row: in 60 rounds (free page, busy page, page standing still for 1.3 s at a time) the page wrote nothing and the row did not move under the finger.

Not tested: a real iPhone, the trackpad of a Mac, how often a real phone stands still for a second.

## The state that was taken over

9f5465e1 holds the patch unchanged, and hours that are a whole number of pixels wide. All runs in WebKit:

- `newpicker_check.js`, 60 swings: phone size 22 of 22 (the check as of 53246d4d), laptop size 25 of 25 (as of 9f5465e1). The newer check at phone size with 30 swings: 23 of 23.
- Chromium, 30 swings: 24 of 24 and 25 of 25.
- Laptop size, 30 swings on a free page, 30 with stalls of 90 ms, 40 with 700 ms, 20 with 2.5 s: none at a wrong hour.
- A finger, 15 movements each: thrown, held, one into the other, each on a free and on a busy page. Row, marked hour and map always agree.
- A finger throw, then a real tap on a part of the day: the tap won in all 136 rounds. The row was seen moving in only 13 of them, so this says little about a tap in the middle of a throw. The check covers that case with swings and clicks by script.
- Distance off centre at rest: 0.000 of an hour's width in 240 movements by script, 120 throws and the 90 finger movements above. Before the whole pixels it was up to 0.046.
- `scrollend` is no safe sign of rest: in 5 of 120 throws a `scroll` event followed it in the same millisecond, at the same place. The page does not rely on it alone.

The panel after a held finger has let go: about 1 s on a free page, 1.1 s on a busy one, 2.2 s on one that stands still for 1.3 s at a time (20 rounds each).
