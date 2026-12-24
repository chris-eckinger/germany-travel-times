# Library science: one entry, all its names

**Result (24 December 2026): a small repair, ready as `second-names/second-names.patch`. Not built in; the lead decides.**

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

**Limits.** Chromium only. Spanish, Italian, French and other visitors' names for foreign towns ("Londres", "Monaco di Baviera") are still not known to the page's own search; the address search was not tried with them. The patch fits `web/` of `claude/equal-countries-ui` and `claude/always-on-tiles`; `web/` of the published branch is older and does not take it.

# Two fields that gave nothing new

| Field | Principle | Why nothing to do |
|---|---|---|
| **Archaeology: putting finds in order** ([overview 2010](https://doi.org/10.1002/sam.10071), [survey 2016](https://doi.org/10.1111/cgf.12935), abstracts) | Rows in the right order show a pattern that the alphabet hides | The card already puts the longest trip first, with a bar for each place |
| **Archaeology: the land within an hour's walk of a settlement** | Reach is counted in time, not in distance | That is the map itself; hills are handled in `genetics-search.md` |
| **Calculating charts** (search only, nothing read) | Read a result off instead of calculating it | The colours and the slider do this |
