# Library science: one entry, all its names

**Result (24 December 2026): a small repair, `second-names/second-names.patch`; in `claude/equal-countries-ui` since that morning.**

## See also: Den Haag

**Principle.** A library catalogue keeps one entry per person or place and leads there from every other name ("see ..."). Nobody has to know which name the catalogue prefers.

**Here.** The page's own station search has such a list (`searchTownNames` in `web/settings.js`), but it was made mostly for Germany and its nearest neighbours. Later countries are hardly in it. The page is in English, and "Bucharest", "Seville" and "The Hague" did not lead to a station.

**What a visitor saw** (published page of 24 December, laptop size, Chromium):

| Typed | Address search answers | Address search does not answer |
|---|---|---|
| Bucharest | the city, a mall, two shops in England; no station | one bus stop |
| The Hague | the city, a university; no station | a bus stop, not the main station |
| Seville | the city; no station | "Seville Street" in Great Britain |
| Straßburg | the city; no station | bus stops in Germany |
| Helsingfors (Swedish, an official language in Finland) | **a bus stop in Lapland, Sweden, and no Helsinki** | the same bus stop |
| Munich, for comparison | the city, then München Hbf | München Hbf |

**With the repair** the town's station stands first or second in all of these, in both cases. While we tested, the address search failed several times by itself, so the right column does happen.

**What the patch does.** 46 more names in the list, English, German or the other language of the country; "Helsingfors" and "Åbo" are also passed on to the address search as Helsinki and Turku; "The" before "Hague" is ignored.

**Checked.**
- All 46 new names lead to the same first station as the town's own name.
- 5,104 questions before and after, among them the names of about 1,060 places in 17 languages: only the questions with the new names changed.
- The names come from Wikidata (CC0), places with over 70,000 residents, plus a few added by hand.

**Left out on purpose:** names that are also a place of their own: Brünn, Löwen, Reichenberg, Karlsbad, Bergen (for Mons).

**Limits.** Chromium only. Other languages: see the next section. The patch fits `web/` of `claude/equal-countries-ui` and `claude/always-on-tiles`; `web/` of the published branch is older and does not take it.

## The same in 20 more languages: "Parigi", "Keulen", "Прага"

**Result (24 December 2026): goes in (the lead's decision). Ready as `second-names/other-languages.patch`, for `web/` and `prototype/` of `claude/equal-countries-ui`, where the first patch is in already.**

**Why.** The map covers 22 countries, but the address search we use knows a town by its own name and in English, German or French at best. Whoever types another language's name gets something else:

| Typed | Published page | With the table |
|---|---|---|
| Londres (Spanish, French) | a stop near Alicante, then London | London and a station, then that stop |
| Parigi (Italian) | a café in Paris | Paris, a station, then the café |
| Keulen (Dutch) | an address in Limburg | Köln, Köln Hbf, then that address |
| Monaco di Baviera (Italian) | nothing | München, München Hbf |
| Прага (Russian), Λονδίνο (Greek), Βερολίνο (Greek) | nothing | Praha, London, Berlin, each with a station |

**How.** `townnames.json`: 2,535 names of 559 towns with the town's place, 22 KB packed, from Wikidata (CC0). If the question is one of these names, the town stands first and its station second. **Everything found for the question itself follows below**, so a village of that name is still there. The address search gets no additional request. Without the file the search works as before.

**The table:** places with over 70,000 residents in the countries on the map; names in 24 languages, also in Greek and Cyrillic letters. Left out: English names and names the page finds already, Latin names of under four letters, names that a train station elsewhere begins with (Bergen, Valence, Tolosa), most names of districts and municipalities.

**Checked** (published page of that morning with the patch, Chromium, laptop size).
- Twelve questions, with the address search and without it, before and after: the only results that go are second entries of the same city.
- Questions that are no such name (Berlin, Valence, Kopenhagen) keep their results.
- All names are stored in the form in which the page compares them, none twice. 556 of the 559 towns have a station within about 12 km; Limassol, Reykjavík and Vantaa stand alone.

**Limits.** No other browser, no phone. Only the whole name counts: "Parigi Nord" goes the old way. The first line shows the town's own name (Köln), not the one typed. Київ and other towns outside the map give nothing. Not in the table: Arabic and other scripts.

**Credit.** CC0 asks for none; the patch adds one sentence to the legal notice.

# Fields that gave nothing new

| Field | Principle | Why nothing to do |
|---|---|---|
| **Archaeology: putting finds in order** ([overview 2010](https://doi.org/10.1002/sam.10071), [survey 2016](https://doi.org/10.1111/cgf.12935), abstracts) | Rows in the right order show a pattern that the alphabet hides | The card already puts the longest trip first, with a bar for each place |
| **Archaeology: the land within an hour's walk of a settlement** | Reach is counted in time, not in distance | That is the map itself; hills are handled in `genetics-search.md` |
| **Science of measurement: two instruments, one piece** (search only) | Measure the same thing in two ways | Exists: both directions are compared (`checks/symmetry.mjs`), a second program calculates independently, faults are planted |
| **Insurance: the rare bad case** (search only) | Say "one in ten", not a percentage | Other notes have it (bad days, longest trips) |
| **Calculating charts** (search only, nothing read) | Read a result off instead of calculating it | The colours and the slider do this |
