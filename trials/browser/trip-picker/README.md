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
