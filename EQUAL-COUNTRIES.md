# All countries equal: what still favours Germany, and what gets in a visitor's way

Written on 23 December 2026. `SPEC.md`, section 3, asks for it: every country has the same rank and is always switched on. This file is a working list; `PROGRESS.md` says what is done.

**Effort:** small = under an hour in the page; medium = several hours, or needs a check; large = new data or a rebuilt part.

**State on 23 December 2026** (the tables below describe the page before):
- Built on the interface branch: section 1, numbers 4 to 9; section 2, numbers 1 to 6, 10 and 18 to 21 (20 except the zoom buttons).
- On trial by link (`#trials=1`, see `web/README.md`): section 1, numbers 1 to 3 and 10, and section 2, number 17 (`everywhere=on`; the loading behind it is a stand-in); section 2, numbers 7 (`card=dayparts`) and 11 (`panel=low`).
- Also built: one list of all countries under About; estimated residents say "about" (section 1, number 13, the words).
- On trial for several places on a phone: `filter=map` and `add=direct` (`web/README.md`). Open there: from about four places on, a tile does not say how long each person travels, because only the sum is kept.
- Everything else is open.

## 1. Where Germany is favoured

| # | What | Where | Equal treatment means | Effort |
|---|---|---|---|---|
| 1 | Germany is always loaded, every other country is a tick box with a price in MB, and the page restarts for it | `web/main.js` (`switchCountries`, `renderCountries`), `web/countrychoice.js` | no choice at all: everything is on | large (loading: two other branches); the interface small |
| 2 | "Germany is always loaded", "runs with Germany alone", "needs … together with Germany", "Loading the tiles of Germany" | `web/main.js` | "the map", or the names of the countries concerned | small, once 1 is there: until then the sentences are true |
| 3 | Start view centred on Germany; only Germany has grey tiles in it | `web/settings.js` (`firstView`) | all countries in view, or the visitor's last view | small |
| 4 | Title, description, preview picture, "Map of Germany" for screen readers | `web/index.html`, `web/preview-1.png` | a name without a country; the address stays | small; the name is the owner's choice |
| 5 | Search answers in German ("Zypern", "Brüssel") while the page is in English | `web/settings.js` (`searchLanguage`) | English, as in the interface and on the map | small |
| 6 | A search result names its country only when the country is off; a German one never does | `web/search.js`, `web/main.js` | every result names its country | small |
| 7 | Search answers from countries not on the map use up the seven places before they are left out | `web/search.js` | ask for more, keep the seven best | small |
| 8 | Credits: Germany's source stands first and in the short line, the others hang on behind | `web/mapview.js`, `web/index.html` | one line per country, in alphabetical order; the short line names no country | small |
| 9 | Legal notice lists the timetable and residents of Germany only | `web/legal-notice.html` | the same table for every country, made from `countries.json` | small |
| 10 | "D-Ticket only" is one of three main switches, on the same level as the kind of day | `web/index.html`, `web/settings.js` | an option that shows only where the ticket can matter | small; which tickets other countries have: large |
| 11 | All six ready-made lists are German, and only Germany's part of them is ready-made | `web/lists.json`, `prestore_lists.mjs` | lists of any country, results for the whole map | large (data); which lists: the owner |
| 12 | With other countries on, a ready-made list shows Germany first and the others grey | `web/main.js` (`homePreview`) | all tiles together | large (with 11) |
| 13 | Residents: a census count at 100 m in Germany, an estimate at 0.7 km² elsewhere; some are wrong around Copenhagen | `walking/README.md`, card of a tile | the same source everywhere, or "about" where it is an estimate | words small, data large |
| 14 | Small tiles from the start in Germany; elsewhere only after zooming in or adding a place, on phones never | `web/refine.js`, `countriesAreFine` | the same rule for all: small where one looks | large (tiles branch) |
| 15 | The rule against walking across open water does not hold inside Germany (Lake Constance, islands), where such walks still count | `web/worker.js` (`lookForGaps`), `engine/list_results.c` | the same rule everywhere | medium, and the ready-made lists have to be written again |
| 16 | All hours are German time, also in Finland, Estonia, Latvia, Cyprus, Ireland and Iceland. "Morning 6–10" is 7–11 there | `web/main.js` (`hasOtherClock`), service days | the clock of the place | large (data); a sentence: small |
| 17 | Germany's tables are one file set, the others packages; Germany's station numbers win | `web/countries.js`, `package_countries.py` | Germany as a package like the others | large, invisible to visitors |
| 18 | Ranking: "how well each tile reaches everyone in Germany" | `SPEC.md`, section 2 (not built) | everyone on the map | the owner's wording |
| 19 | About: three paragraphs on Germany's days, D-Ticket and feed; each other country gets one | `web/main.js` (`renderAbout`) | one table for all: dates, source, what is missing | small |
| 20 | Suburban trains get shorter change times in Germany and Switzerland only | `prep/change_scheme.py` (`SUBURBAN_COUNTRIES`) | each country's own suburban lines looked up once | medium, per country |
| 21 | Eight countries are not joined to any other | `countries.json`, `links` | joined wherever a train, bus or ferry runs | large (data) |
| 22 | Specification, section 1: "Germany and the neighbouring countries added to it" | `SPEC.md` | – | the owner's wording |

## 2. What a new visitor runs into

Seen on the public page at 1366 × 768 and 390 × 844, with screenshots, on 23 December 2026. The address search answered only sometimes from the test machine (its connection was cut at random).

**Finding a place**
1. "Frankfurt" with the address search silent offers "Frankfurt(Oder)(Gr)" first: a border point nobody lives at. Enter takes it at once.
2. One failed request turns the address search off for a whole minute. "Munich", "Nicosia" and "Lefkosia" then find nothing.
3. "Lefkosia" finds seven streets called "Lefkosias", not the city.
4. A result does not say whether it is a city, a street or a stop.
5. After adding a place the map stays at street level. The answer, the coloured country, is only seen after zooming out by hand. The text stays in the search field and has to be deleted before the next search.

**Reading the map**
6. "5 h 10" for a tile is the mean over 24 hours, nights included. Nothing near the number says so; people read it as a journey.
7. The card does not say how the time differs between morning and night; that costs four taps on dayparts.
8. The hint "looking for a place to meet?" shows only for loaded lists, not for places added by hand.
9. The first use in the specification (meeting place) and the second (where to live) have no words on the page; "from" and "to the places" have to be worked out.

**Space**
10. Laptop: with five countries on, the credits cover a fifth of the map and hide place names; with fourteen it would be about half.
11. Phone: the open panel covers 72% of the screen, the card another 20%. A change of day cannot be watched on the map.
12. The list of countries is 14 rows long and stands above "Hours that count", which is needed far more often.
13. "Calculations" (seconds, megabytes, engine) and "About" are long and stand open.

**Lists and sharing**
14. Only the six ready-made lists can be shared by link. A visitor's own places cannot, and nothing says so.
15. The weight field has no label on screen, only an explanation under the list.

**Countries**
16. Ticking a country restarts the page (4 to 10 s). A list then has to be calculated again.
17. Nothing says which countries are complete and which have gaps until the end of the long "About".

**Accessibility**
18. The chosen switch is marked by colour only; a screen reader hears no difference. The same for dayparts and hours.
19. Grey small text has a contrast of 3.5 to 1, white on blue 4.4 to 1 (4.5 is the usual minimum).
20. "Clear selection" is 17 × 19 points, the ✕ and ⌖ of a place 32 × 36, dayparts 30 high.
21. The status line (what is being calculated) is not announced. Search results cannot be walked through with the arrow keys.

**For the owner:** the name of the page (4), which ready-made lists (11), whether a visitor's own places may travel in a link (14; they would stand in the address after "#", which is not sent to any server, but whoever gets the link sees them), and the wording of 18 and 22.
