# Long lists: four changes in one patch

`first.patch` goes on d8645a6d (claude/always-on-tiles): `git apply trials/joined-lists/first.patch`. It holds

- the kept lists (f07d5b42, claude/storage-format): `web/` files and their two checks only,
- "only news" for the rounds with Paris and Lyon (b8501fd4, claude/additional-sets),
- a list that is given up no longer keeps the next place waiting (a4ae5879, claude/ideas-perception).

Joined by hand in three places:

- `forgetOldSearches()` keeps the places that are still in the sums (kept lists) and lets go of the others with `dropSearch()` (d8645a6d).
- `listmap.js` has both `stop()` (the pass ends, the preparation goes on: used when kept sums arrive) and `giveUp()` (no long list is wanted any more).
- In `prepareList()` every job goes through `ask()` of the give-up change, those of "only news" too.

## Checks

| Check | Result |
|---|---|
| `stopped_search_check.js`, laptop and phone size | 11 of 11 each |
| `kept_lists_check.js`, laptop size | 16 of 16 |
| `kept_lists_check.js phone`, `kept_region_map_check.js`, `map_moves.js` | under way |
| `kept_lists_check.js days` | not run |

Not tested: Firefox, Safari, real phones. The gains in time were measured by the sessions the changes come from, not again for the joined patch.
