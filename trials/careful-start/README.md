# Careful start and small memory limits

**To use now:** `release-of-25-december-on-c8d55a1a.patch`, made for the interface release c8d55a1a. The numbered patches are the older form, for 714e386e.

- It holds: the careful start after the browser has ended the page, the small limits for phones held sideways and iPads, their checks, and two paragraphs in TECHNICAL-NOTES.md.
- When publishing, `web/startguard.js` has to go inline into the head of `docs/index.html`, in place of the older script there. Without it nothing starts the careful way. The trial page doesn't have it.
- c8d55a1a has to be in: without its line the careful start can calculate parts twice (152 and 165 s instead of about 30 on a busy machine).

## What was decided on 25 December 2026

| Part of the work on this branch | What a visitor feels | What it costs | Decision |
|---|---|---|---|
| Careful start after the browser has ended the page | Stays on the new map with the same places instead of landing in the previous version | Slower after a closure, 5 KB at the start | in |
| Small limits for phones held sideways and iPads | Probably fewer closed pages | iPads keep less; going back may take longer (not measured) | in |
| Medium tiles loaded ahead on a slow line | Finer tiles sooner after a jump, but almost nothing on iPhones, which don't tell their line | Up to 46 MB of downloads, much code | out |
| Going back to an earlier view at once | Less than a second, never compared with the page of today | 2 bytes a tile for 4 to 8 views | out |
| Old searches lose their far parts first when the storage is full | Only after many searches, never timed | More complicated storage code | out |
| No limit for the coarsest tiles (`coarseMegabytes`) | Nothing today: 22 countries take 40 MB, the limits are 50 (phone) and 80 (laptop) | Nothing | out |

**When more countries come:** from about a quarter more tiles on, the coarsest tiles no longer fit on a phone, and wide views take up to three times as long. Then raise `coarseMegabytes` in `web/regionmap.js`.

The parts left out stay in the code of this branch.
