# The page's own sentences, held against what the page does

24 December 2026. Not a far-off field, but what came out of one (`court-evidence.md`): a sentence on the page is a claim, and a claim can be checked.

## 1. "My location ... is not sent anywhere": not quite

**In short.** The privacy page says the position from "My location" is "not sent anywhere". The map moves to that position, though, and the next address search sends the middle of the map, rounded to about one kilometre. So the search service learns roughly where the visitor is. Rough only, and only with a search, but the sentence is not right. New wording: `page-claims/privacy-wording.patch`.

**Trial.** The published page of e13d9c45 in Chromium, laptop size, with an invented position and all outside requests written down. (Outside services were not reached; the address search got an empty answer.)

| Step | What went out |
|---|---|
| Position of the device: 50.12734, 8.70861 | to the map service: requests for the background map there |
| "Show travel times from here", waited 15 s | nothing further to outside services |
| Typed "Bahnhofstraße" | to the address search: the word, the frame of all countries, **`lat=50.13&lon=8.71`** |

Our own server got no address with these coordinates in it, and nothing was sent by any request other than fetching files.

**Three sentences, three states**

| Where | Says | Right? |
|---|---|---|
| Privacy page, Photon | receives the text and "the rough centre of the map (rounded to about one kilometre)" | yes |
| Privacy page, "Your location" | "is not sent anywhere" | **no**, see above |
| Map page, "About" | "The address search sends what you type" | **incomplete**, the centre is missing |

**Suggestion.** Take the patch: two sentences, no change in how the page works. The privacy page is still marked as a draft; whoever completes it should have the right facts.

**Also possible, but a choice:** round the centre to a tenth of a degree (about 10 km) instead of a hundredth. The centre is there so that "Hauptstraße" finds the one nearby. A small look at this did not settle it: the search service answered only 3 of 8 pairs of questions. In two the first answer was the same, in one it was another point of the same street name in the same city; further down the lists differed (3 of 6, 2 of 4 and 3 of 8 in common). So it would cost some closeness.

**Limits.** One run, one browser, one position. The patch was made for `web/` of `claude/equal-countries-ui` (615d28e5) and checked for syntax only. The files in `docs/` are made from it. This is a check of facts, not legal advice.
