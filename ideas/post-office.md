# The post office and the emergency call: how strangers write where they are

**Result (24 December 2026): goes in, for everybody (the lead's decision). One patch, `post-office/station.patch`, for `web/search.js` of c5d0fa03:** "Göttingen station" finds the station, in the languages of the map; a postcode no longer leads to a stop in Spain. It holds the repair for short forms of `medical-imaging.md` (5zy: "Göttingen Bf", "München Ostbf") too and replaces `short_forms.patch`.

**Principle.** A letter still arrives with a typing error in the street, because words say more than they need to. A number does not: a postcode with one other digit is another place. So a search may guess at words, never at numbers. (Own reasoning, no source read.)

**Tried** on the published page, Chromium, the way a stranger would write it.

| Typed or pasted | What the page does |
|---|---|
| "10 Downing Street, London"; "SW1A 1AA"; "M4 5BD" | right |
| Two streets: "Kurfürstendamm / Joachimsthaler Straße, Berlin" | right, the station at that corner |
| Address of two lines, pasted | becomes one line with a blank; no answer from the address search in two tries, so open |
| "near Göttingen station", "Göttingen station" | **an air rescue base or a "Wetterstein-Station" first; the railway station is not among the first three** |
| **"37073"** (Göttingen), "10115" (Berlin), "75011" (Paris), "28013" (Madrid), while the address search is silent | **bus stops in Spain with a similar number in their name**: "Jaume I (36073)" |
| "1012 AB" (Amsterdam), the same | "Elend Ab_So 012 P12" |

**Why.** If nothing has the name, the page looks for stations with nearly that name, for typing errors. That helps with "Hambrug", but not with numbers. It also happens when the address search answers and has nothing on the map.

**Repair for numbers**, one line: no guessing if the question has no three letters in a row. Then the page says what is true, that the address search isn't answering.

**Checked** in the published page with the same line, address search switched off: the five postcodes no longer lead to a foreign stop; "Goetingen" and "Hambrug" still find Göttingen and Hamburg. A stop whose name really contains the number is still found, because that step comes before.

## "Göttingen station", "Kauno stotis", "Gare de Dijon"

**Why it goes wrong.** Few stations have the word in their name: they are called "Göttingen", "Bath Spa", "Kaunas". So the page's own names do not fit, and the address search offers whatever calls itself a station.

| Typed | First line before | First line with the patch |
|---|---|---|
| Göttingen station | air rescue base | Göttingen, train station |
| Bath station | Green Park Station | Bath Spa |
| Copenhagen station | København syd | København H |
| London station | Brent Cross West | London Bridge (one of many) |
| Klaipėdos stotis (Klaipėda) | gas installation | Klaipėda, train station |
| Tartu jaam (Tartu) | a road section | Tartu, train station |
| Galway train station | a gym called "Train Station" | Galway (Ceannt) |
| Oslo airport, address search silent | the stop of a hotel, "Scandic Oslo Airport" | Oslo lufthavn stasjon |

**How.** If no station has the typed words as its name, words for "station" and a "near" are left out, and train stations are taken whose name begins with the rest as a whole word. Words in German, Luxembourgish, English, French, Dutch, Danish, Norwegian, Swedish, Finnish, Estonian, Latvian, Lithuanian, Czech, Slovak, Slovenian, Romanian, Italian, Spanish, Catalan, Basque and (one word) Irish. Where the town changes its ending ("Helsingin", "Vilniaus", "Rīgas"), the usual endings are turned back. Airports the same way: one word for airport stands for all of them.

**Real names stay first.** A station whose name holds the typed words ("Gare du Nord", "Victoria Street Station") comes before any guess. So does a place of exactly the typed name, and a first answer of the address search that has no word for a station in it: "Gare d'Orsay" still gives the museum first, then Orsay's station.

**Checked** (trial page of c5d0fa03, Chromium).
- 1,480 station names: typed alone, the same answer as before for 1,479; the other found nothing before and is found now. "Name + station" leads to the same first station as the name for 1,266 (before: 56), "gare de + name" for 1,463 (before: 3). Of the rest many carry such a word already.
- About 95 questions in the languages above by hand; 21 with answers of the address search put back in, one of them written by hand after an earlier answer (Orsay); 12 with the search itself.
- The 60 short forms of `medical-imaging/short_forms.js`: the four that went wrong are right, "Hbf Ulm" gets a second entry below, the other 55 are unchanged.
- Checks of the project: `search_order` and `pasted_links` pass, `station_order` gives the same as before.
- No script error; a few questions on an emulated phone. A question costs 5 ms instead of 3.

**Limits.**
- The list has room for seven: with the station on top, entries further down drop out, mostly platforms and stops of the same station.
- "Estación de Sevilla" gives a building of exactly that name in Huelva first, then others.
- Not found: "Lausanne station" when the address search answers (Switzerland was not on the map), "Donostia geltokia", "Stáisiún Chorcaí" (Irish endings), Greek.
- "Cologne airport" still gives the stop "K Airport Businesspark" first, the airport's own station second. Berlin, Stockholm, Prague and other airports whose station names lack the town stay with the address search, which knows them.
- Not tried: Firefox, Safari.

**Seen on the way, not changed:** "Luxembourg" alone gives the station Luxembourg in Paris before the one in Luxembourg, among the page's own stations.

**Already done elsewhere:** coordinates and links from other maps (`trials/pasted-places` on the branch `claude/ideas-genetics-search`), short forms such as "Bf" (`medical-imaging.md`, 5zy). Not tried: plus codes, what3words (asks another company), signs at emergency phones.
