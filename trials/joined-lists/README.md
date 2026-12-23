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
| `kept_lists_check.js`, laptop and phone size | 16 of 16 each |
| `kept_region_map_check.js` | 10 of 10 |
| `map_moves.js`, 49 places, laptop size, "to the places" | 0 of 19,426 tiles different |
| `map_moves.js`, 14 places, phone size, "from the places" | 0 of 19,401 different |
| `map_moves.js`, 14 places, laptop size, Friday to Sunday, "D-Ticket only" | 0 of 19,426 different |
| `kept_lists_check.js days` | not run here |

`map_moves.js` compares with the page of d8645a6d, in six views (Germany, Munich, Strasbourg, Paris, Lyon, Zurich): once in a calm run, once
after the map was moved ten times and the direction changed four times while the list was worked out. Nothing was left unfinished. One run each.

Not tested: Firefox, Safari, real phones. The gains in time were measured by the sessions the changes come from, not again for the joined patch.

## On the next state of the page

`first-on-4fbfb38a.patch` is the same on 4fbfb38a (claude/research-walks-tiles), where tiles come in two steps and only the stations they need are
sent, together with the repair for broken-off searches (6dc92e8b, claude/storage-format). Joined by hand there:

- Kept sums can be there before their tiles, so the arrival of tiles still tells the page about new values.
- `dropSearch()` throws the sums away only for a search that had begun (`one.isBegun && !one.isSearched`). The places of a long list have no search
  of their own; without the condition, taking one of them out would throw the whole list's sums away.
- `kept_lists_check.js` needs `prototype/tiles.wasm` in its folder, otherwise it stops with "reading 'content'" of null.

| Check, before the repair 6dc92e8b was added | Result |
|---|---|
| `stopped_search_check.js`, laptop and phone size | 12 of 12 each |
| `kept_region_map_check.js` | 10 of 10 |
| `map_moves.js`, 49 places on laptop size and 14 on phone size | 0 of about 19,400 tiles different |
| `kept_lists_check.js` | not run through yet |

With the repair added nothing has been run yet.

**Without the patch** 4fbfb38a was still without any value 240 seconds after the same moves, in both runs (49 places on laptop size, 14 on phone size).
