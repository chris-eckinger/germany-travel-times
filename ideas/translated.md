# Translators: names are not words

**Result (24 December 2026): the page can be read in a translating browser; one small repair, `translated/names-stay.patch`. Not built in; the lead decides.**

**Why.** The page is in English, its visitors come from 22 countries. Browsers offer to translate such a page with one tap. Translators know two dangers: a page that breaks when its text is exchanged, and names that are taken for words.

**Tried.** A script (`translated/check.cjs`) does to the published page what a translating browser does: it puts every piece of text into new elements and changes "Nice", "Bath", "Reading", "Cork" and "Essen" into words, also in text that appears later. Then: search and add three places, open a tile's card, choose Friday and the evening.

| Question | Answer |
|---|---|
| Does anything break? | No. No error; the same places, map and texts, no old text left standing |
| Do names stay? | **No.** The list of results says "Lecture" for Reading and "Agréable-Ville" for Nice-Ville. What the browser stores stays right |

**The repair.** HTML has a mark for this, `translate="no"`. The patch sets it on the names in the search results, in the tile's card and in its list of places. With it these names stay as they are, everything around them is translated.

**Limits.** Imitated, not tried with a real translating browser. Google's and Microsoft's services respected the mark in the [tests of the W3C](https://www.w3.org/International/i18n-tests/results/translation-services) (search summary). Whether they change place names on this page is not known; it depends on the language. Names inside sentences ("Calculating: ← Reading", "Compared with ...") are not marked. The patch is for `web/` of `claude/equal-countries-ui`. Chromium, laptop size.

**Seen on the way.** With longer words the ends of the colour legend are cut off ("> 24 h"). Seen with added quotation marks only; nothing proposed.

# Looked at, nothing read

| Field | State |
|---|---|
| Signs in hospitals and airports | one search, 20 hits, titles only; `medical-imaging.md` has three abstracts with nothing for a map |
| English as a second language | one search, 935 hits, titles only, none about maps |
| Leaflets for medicines | not begun |
