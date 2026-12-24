# The post office and the emergency call: how strangers write where they are

**Result (24 December 2026): most forms of an address work. Two small repairs in one patch, `post-office/station.patch`: "Göttingen station" finds the station, and a postcode no longer leads to a stop in Spain. Not built in; the lead decides.**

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

**Repair for numbers**, one line in `web/search.js` of `claude/equal-countries-ui`: no guessing if the question has no three letters in a row. Then the page says what is true, that the address search isn't answering.

**Checked** in the published page with the same line, address search switched off: the five postcodes no longer lead to a foreign stop; "Goetingen" and "Hambrug" still find Göttingen and Hamburg. A stop whose name really contains the number is still found, because that step comes before.

## "Göttingen station"

**Why it goes wrong.** Few stations have the word in their name: they are called "Göttingen", "Bath Spa", "Dijon". The page's own names are searched for every word typed, so nothing fits, and the address search offers whatever calls itself a station.

**Repair.** If nothing has the whole question, words for "station" (English, German, French, Italian, Spanish) and a "near" in front are left out, and only train stations are searched. What the address search found stays below.

| Typed, address search answering | Published page, first line | With the patch, first line |
|---|---|---|
| Göttingen station | air rescue base | Göttingen, train station |
| Bath station | Green Park Station (James Street West) | Bath Spa, train station |
| Gare de Dijon | Gare de Dijon, then motorway toll stations | Dijon, train station, then the same |

**Checked.** Every 37th of the page's train stations, 682 names: the name alone gives the same as before, always. "Name + station" found something for 24 of them before; now 669 lead to the same first station as the name alone. "Gare de Lyon", "Stockholm station", "Victoria station" are unchanged; "police station Göttingen", "bus station Göttingen", "petrol station" find no train station, as before. Four questions on an emulated phone with the address search silent, no script error.

**Limits.** Chromium only. "Cork station" gives Cork in Kent among the train stations first, as "Cork" does. "London station" gives London Bridge, one of many. With the address search silent, "Bath station" gives only the bus station, because a stop has that very name. How often the address search is silent for visitors is unknown; from here it fails often.

**Already done elsewhere:** coordinates and links from other maps (`trials/pasted-places` on the branch `claude/ideas-genetics-search`), short forms such as "Bf" (`medical-imaging.md`, 5zy). Not tried: plus codes, what3words (asks another company), signs at emergency phones.
