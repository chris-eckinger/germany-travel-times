# Places searched before, offered in the empty search field (trial `again=on`, off by default)

Tapping the empty search field shows up to five places chosen from the search earlier, newest first; each can be looked at or added. One or two letters narrow the list down, from the third on the usual search runs. Places already on the map are left out. Nothing is sent anywhere: the last 20 are kept in this browser, "Forget" deletes them. Picture: `phone.jpg`.

- `searched_before.patch`: for `web/` of the interface branch at 2f23ef95 (main.js, settings.js, style.css).
- `searched_before_after_times.patch`: the same for a state that has `trials/times-in-results/times_in_results.patch` already.
- `searched_before.mjs`: goes through it in Chromium with fixed address answers: `node searched_before.mjs <served folder> <off|on> <laptop|phone>`.

**Seen** (Chromium, laptop size and an imitated phone): list appears on tapping, also after opening the page again; choosing an entry asks the address search nothing; Escape, a tap on the map and arrow keys work as with results; after "Forget" nothing is left. Switched off: no list, nothing kept.

**Together with the times beside results** (`again=on&times=results`): the list becomes a small comparison, the places looked at with their travel times (`with_times.jpg`). Tried at laptop size: works, and the times are still those of the card (4 of 4).

**Not tried:** real phones, Safari, Firefox, screen readers, the site checks.

**Before it is switched on for everyone:** the privacy notice needs half a sentence (places searched for are kept in the browser as well), and on a shared computer the next person sees them. Places tapped on the map are not kept.
