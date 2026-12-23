# Ideas from counting species: does nothing live there, or did nobody look?

23 December 2026. `SPEC.md` ranks above this note. Nothing here is on the page. Programs: `ideas/species-counting/`, they use `legs_by_day.py` from `ideas/medical-imaging/`.

## In short

| | Idea | Kind | Outcome |
|---|---|---|---|
| 1 | **Benchmark species:** what every similar place has and this one lacks was probably overlooked | method | finds towns whose company is missing, on every day too; half missing ones often |
| 2 | **A second observer:** the official list of bus stops against the stops where something calls | method, Great Britain only so far | puts towns with known gaps at the top; finds fewer planted gaps than 1, but does not need the neighbours to be healthy |
| 2b | **Map of ignorance:** show where nobody looked, beside the map of what was found | inspiration | not built; shows that the page's list of gaps leaves out Great Britain and Germany |
| 3 | **Repeat visits:** seen on Saturday, so probably there on Thursday | method | already done by `legs_by_day.py`; nothing new |

## 1. Benchmark species

**Principle.** Botanists look at the plants that grow in nearly every similar square. If even the daisy is missing from a list, the square is not poor, the visit was short.

**Here.** The daisy of a town is its own bus line: a trip whose stops all lie within 6 km of the centre. A town (15,000 residents or more within 3 km) is compared per resident with the 40 towns nearest to it in size, by three signs: trips of its own, all stops made, share of residents without 10 departures a day within 600 m. One sign alone misleads: suburbs have no lines of their own because the bus comes from the city next door.

**Test** (`company_test.py`): from each town that looks normal the largest company is taken out of the whole country, as a missing file does. Share of these towns found, if 5% of the normal towns may be false alarms:

| The lost company made | Great Britain | France | Czechia | Netherlands | Sweden |
|---|---|---|---|---|---|
| 80 to 100% of all stops made | 100% of 184 | 100% of 206 | 100% of 43 | 99% of 88 | 100% of 71 |
| 60 to 80% | 89% of 118 | 87% of 15 | 100% of 16 | 89% of 9 | none |
| 40 to 60% | 72% of 83 | 3 of 3 | 14 of 14 | 1 of 2 | none |
| 20 to 40% | 8 of 14 | none | 5 of 5 | none | none |

**How far to trust it.**
- The table flatters. "Normal" leaves out the towns that already look thin. Counted against **all** British towns, real gaps and thin ones included, the shares fall to 85, 34, 16 and 0%. So it is a list to look through, not a verdict.
- The weights of the three signs were set by hand on these countries.
- The older gauge (`residents_without.py`) found 2 or 3 of 60 half gaps. That test was built differently, so the two numbers show a direction only.
- The simple rule in `town_lines.py` (no weights) finds 80 to 100% of the nearly empty towns and few of the half empty ones.

**Real data, simple rule, Monday to Thursday:**

| | Towns | "Missing" | "Half" | Judgement |
|---|---|---|---|---|
| France | 470 | 73 | 9 | 26 of 29 gaps named beforehand are "missing", 1 "half". About 35 of the other 55 fit a network in our list of files not fetched |
| Great Britain | 576 | 19 | 17 | Telford, Rhyl, Ipswich, High Wycombe and Basingstoke (all known) are "missing", Wrexham "half" |
| Germany | 734 | 10 | 19 | Delmenhorst, Meppen, Papenburg found; Montabaur not |
| Netherlands | complete as far as known | 2 | 8 | false alarms, partly from residents placed in harbours |
| Denmark | complete as far as known | 2 | 3 | false alarms |

**To look at, not confirmed at the source:**
- **Tamworth**, 73,000 residents: no Arriva line in our data. [Staffordshire's notice of January 2026](https://www.staffordshire.gov.uk/Transport/Buses/Changes-to-bus-services/103-January-2026.aspx) names Arriva lines there. The [county's list](https://www.staffordshire.gov.uk/roads-parking-and-transport/public-transport-and-travel-passes/plan-your-journey/tamworth) has Arriva on most routes. A gap.
- France, not in our list of missing files: Vitrolles, Salon-de-Provence, Martigues, Épernay, Pontarlier, Sallanches, Saverne, Molsheim, Pamiers. Some may really have few buses.
- Germany: Kevelaer, Nördlingen, Füssen, Marktoberdorf, Sömmerda (all listed as open before), and Vreden with Stadtlohn. Hamm is a gap of the week only, known from comparing the days.

**Where the comparison breaks down.** Plants do not belong to a company; bus lines vanish by the file, all at once. That makes our gaps easier to see than theirs. And where the whole region is missing, the neighbours are poor too and nothing stands out: the method's authors name this weakness themselves.

### Every country, with residents from the census

`species-counting/towns_by_census.py` asks the question of idea 1 for 21 countries at once (8 seconds). Residents come from the European census per km² of 2021, because the page's own figures are partly wrong near ports and big cities. Towns with 12,000 or more residents within 3 km, timetables as of 23 December 2026.

**The best proof so far is Latvia.** The page says that city transport is missing in eight cities there; the program, which does not know this, calls eight towns "missing": Daugavpils, Liepāja, Ventspils, Rēzekne, Jēkabpils, Jelgava, Jūrmala and Valmiera. These are exactly the eight that Latvia's own notes (`countries/latvia.md`) list, with none left out and none too many.

| | Towns | "Missing" | "Half" | At the top of the list, not confirmed unless it says so |
|---|---|---|---|---|
| Germany | 956 | 13 | 33 | Kiefersfelden, Sömmerda, Papenburg, Füssen, Nördlingen, Meppen, Delmenhorst, Buchloe, Marktoberdorf. Füssen has a town bus ([timetable of 2024](https://fuessen.de/fileadmin/userdaten/docs/oepnv/allgaeumobil_fahrplanheft_2024.pdf), [map for 2027](https://www.mvv-muenchen.de/fileadmin/mediapool/downloads/plaene/netzplaene/2027/2027_layout_MVV_Regio_OAL_SCREEN_web.pdf)) |
| France | 553 | 109 | 28 | Nîmes, Melun, Valence, Valenciennes, Antibes, Arras, Ajaccio, Douai, Belfort, Tarbes |
| Spain | 469 | 198 | 12 | known: only part of the country is in |
| Portugal | 108 | 82 | 0 | nearly everything outside Lisbon and Porto |
| Poland | 397 | 86 | 26 | Warsaw (known), Białystok, Olsztyn, Bielsko-Biała, Częstochowa, Koszalin |
| Romania | 150 | 44 | 8 | Bucharest (left out because of its terms); Galați, Botoșani, Tulcea, Zalău (file exists, licence not cleared); Hunedoara (no file known) |
| Bulgaria | 63 | 14 | 2 | Sofia, Burgas, Silistra (file exists, licence not cleared); Haskovo, Razgrad (no file known) |
| Slovakia | 73 | 10 | 4 | known: regional and most city buses are missing |
| Ireland | 50 | 7 | 2 | Letterkenny, Ballina, Castlebar, Mallow, Gorey |
| Finland | 59 | 3 | 1 | Raahe, Forssa, Jakobstad |
| Sweden | 120 | 2 | 4 | Köping, Mjölby |
| Norway, Denmark, Slovenia | 56, 63, 23 | 1 each | 1, 2, 3 | Steinkjer; Holstebro or Struer; Slovenia's gaps are known |
| Belgium, Netherlands, Czechia | 147, 209, 130 | 0 | 2, 3, 2 | |
| Estonia, Lithuania, Luxembourg, Cyprus | 16, 30, 7, 11 | 0 | 0 | |

Limits: small towns may really have no town bus, so the lower a town's size the weaker the sign. Smaller countries are compared with towns of all countries. A town beside a country whose timetables are not given (Switzerland, Austria, Italy) looks emptier than it is.

### Lines known to run

`species-counting/known_lines.py` looks up 36 town bus lines in 20 countries after every rebuild (`known-lines.tsv`: town, line, source, what the source shows). Each line was confirmed on 23 December 2026 through a web search of the company's, the transport association's or the city's own site; the pages were not opened one by one, and seven show no date. It reports a line that is gone or has less than half its trips of that day.

All 36 are there in the files of 23 December. In a copy of Finland with one line taken out and three quarters of another removed, it reported exactly these two. It takes a few seconds.

Limits: one or two lines per country say nothing about the other towns, so this guards against losing a company or a whole file, not against gaps that are there already. Lines were picked among those in our files. A failure may also be a new line number. Sweden, Latvia, Slovenia and Slovakia have one line each, because no second one was confirmed on an official page. Cyprus has none: its files carry no line names.

## 2. A second observer

**Principle.** Two people walk the same wood with separate lists. What one has and the other lacks tells how much each overlooks.

**Here.** Great Britain keeps an official list of all stops, [NaPTAN](https://naptan.api.dft.gov.uk/) (open, 101 MB, fetched without a login). Counted per town: active bus stops of that list without any call within 40 m in our week.

Among the towns with the most silent stops: Telford 93%, around Oswestry 94%, Chesham and Amersham 81%, Rhyl 75%, Tamworth 72%, Basingstoke 71%, High Wycombe 70%, Wrexham 64%, Ipswich 61%. Bletchley 62%, Aylesbury 60%, Waterlooville 60%.

| The lost company made | Found by silent stops | Found by the three signs |
|---|---|---|
| Against normal towns: 80 to 100 / 60 to 80 / 40 to 60% | 83 / 64 / 53% | 100 / 89 / 72% |
| Against all towns: the same | 76 / 41 / 30% | 85 / 34 / 16% |

Adding both did not beat the better one. Use: the register needs no healthy neighbours, and it says **which stops** are silent.

**Where it breaks down.** Lists of stops keep dead ones: ordinary towns have silent stops too, and St Neots has 6 registered stops in reach of the count, all silent, which says nothing. Other countries' registers were not tried.

## 2b. Map of ignorance

**Principle.** Beside the map of where a bird was seen lies a second map: how well was looked there? A white spot then means "not there" or "not known", and the reader can tell which.

**Here.** The page has one sentence of known gaps per country (`web/coverage.js`, in the trial "everywhere"). A country without an entry stands under "No known gaps". **Great Britain and Germany have no entry**, although town buses are missing in Telford, Tamworth, Ipswich, High Wycombe, Rhyl, Wrexham and Basingstoke (in the week), and in Delmenhorst. So the page promises more than it knows.

**Finer than a country:** the sentence could stand only on the card of tiles in the towns concerned ("the town buses are missing here; real journeys can be shorter"). "Missing" by the simple rule are 73 towns in France (2.3 million residents within 3 km), 19 in Great Britain (0.8 million), 10 in Germany (0.3 million). These include false alarms, so only checked towns should get the sentence. Not built, not tried.

**Where it breaks down.** The birdwatchers' score counts sightings per square. For us many trips are no proof that all are there: half missing towns would look well known.

**Where the sentence should stand.** Better than one sentence per country: only on the tiles of the towns concerned. It would need a small checked list: town, middle and radius (or tile numbers), the sentence, the kinds of day it holds for, the source and the date it was checked. An entry goes when the timetable comes in. Only confirmed towns belong on it; the ranked list above is where to look next, not something to show.

## 3. Repeat visits

**Principle.** A bird heard on one of four mornings lives there; the other three mornings missed it.

**Here.** Four kinds of day are four visits. That is what `legs_by_day.py` and `two_timetables.py` do. A second program written from the ecologists' side found the same places (Basingstoke, Havant, Grimsby, Hamm, and the British companies with Saturday's timetable on top of the week's) and nothing better, so it was deleted.

## What is read

| Source | Read | Gave |
|---|---|---|
| Hill 2012, Frescalo, [doi](https://doi.org/10.1111/j.2041-210x.2011.00146.x) | full text | idea 1; neighbours by likeness, not only distance; lists of unexpected absences as a routine check |
| Goury and others 2026, practical guide to Frescalo, [doi](https://doi.org/10.1002/ecog.08270) | in part | neighbourhoods are the choice that matters most; the share of benchmark species is not critical |
| Vallet and others 2012, completeness of French plant atlases, [PubMed](https://pubmed.ncbi.nlm.nih.gov/23312299) | search summary | found divided by estimated number of species, per square |
| Yang and others 2013, Chinese counties, [text](https://alumni.uni-goettingen.de/de/document/download/45dd21899b7ef3f531947416b8cf427e.pdf/Yang_etal_2013_JBI.pdf) | search summary | 91% of counties under-sampled, judged by how steeply the count still rises |
| Kellner and Swihart 2014, [doi](https://doi.org/10.1371/journal.pone.0111436); Kéry 2010, [doi](https://doi.org/10.1111/j.1365-2699.2010.02345.x); Guillera-Arroita 2014, [doi](https://doi.org/10.1371/journal.pone.0099571) | abstracts | imperfect detection, idea 3 |
| Miller 2011, false positives, [doi](https://doi.org/10.1890/10-1396.1) | abstract | the opposite fault, seen but not there: a timetable that is in twice |
| Johnston 2021, [doi](https://doi.org/10.1111/ddi.13271); Rapacciuolo 2021, [doi](https://doi.org/10.1111/oik.08215); Boyd 2023, [doi](https://doi.org/10.1111/brv.12961) | abstracts | complete lists help most; four ways to deal with uneven looking |
| Pärtel 2011, dark diversity, [doi](https://doi.org/10.1016/j.tree.2010.12.004); Lewis 2015, [doi](https://doi.org/10.1111/2041-210x.12443) | abstracts | species that could live there and do not |
| Ruete 2015, ignorance maps, [text](https://pmc.ncbi.nlm.nih.gov/articles/PMC4549634) | text, by an automatic summary; formula inferred there | idea 2b; not tested with readers |
| Rocchini 2011, maps of ignorance; Ladle and Hortal 2013 | search summary | idea 2b |
| Eaton, Plaisant and Drizd 2005 in a [survey on showing missing data](https://arxiv.org/abs/2410.03712) | search summary | readers often do not notice a gap that is drawn as an ordinary value |
| Xiao and others 2019, camera traps and occupancy, [Chinese](https://www.biodiversity-science.net/CN/10.17520/biods.2018195) | search summary | idea 3 again: repeated visits separate "absent" from "not seen" |
| Two lists compared: Brittain and Böhning 2009, [doi](https://doi.org/10.1007/s10182-008-0085-y); [census preprint](https://arxiv.org/abs/1703.03022) | search summaries | lists that miss the same things make the total look too small: a stop list and a timetable from the same companies would do that |
| Six conditions for capture and recapture with incomplete logs, 2026, [preprint](https://arxiv.org/abs/2611.41784) | full text, in part | the estimate fails without a sign when the lists share a fault or lose whole blocks. A missing bus company is a whole block, so counting from two lists does not suit us; comparing with similar towns does |
| Bowler and others 2025, gaps as missing data, from PubMed, [doi](https://doi.org/10.1111/brv.13127) | full text, in part | three ways out: use fewer places, weigh them, fill them in. All need to know why the gap is there. Filling in would show an estimate as a timetable, so not for the page |
| Fritz, Auer and Zipf 2021, bus lines in OpenStreetMap, [doi](https://doi.org/10.14627/537707025) | full text (German) | the nearest relative: expected bus lines per area from residents, night light and built-up land, compared with the lines found. Its error is large (1.42 on a logarithmic scale, roughly a factor of four), and areas without buses are missing from what it learned. Good for a ranking, not for a verdict on one town |
| Recurring public transit schedules, 2026, [preprint](https://arxiv.org/abs/2606.14713) | full text, in part | finds kinds of day by comparing sets of trips with some tolerance in time; close to `two_timetables.py` |
| Schmitz and Rahmann 2025, review of estimates of unseen species, [doi](https://doi.org/10.1093/bib/bbaf158) | abstract | simple estimates give a lower limit and fall short when the kinds differ a lot |
| Chao and others 2020, completeness of a sample, [doi](https://doi.org/10.1111/1440-1703.12102) | abstract | the share of all individuals that belong to species already found |
| La Sorte and Somveille 2019, completeness of bird records, [doi](https://doi.org/10.1111/ecog.04632) | abstract | how complete a square looks depends strongly on its size |
| Sánchez-Fernández and others 2022, five insect groups, [doi](https://doi.org/10.1111/icad.12566) | abstract | well searched for one group says little about another: a complete railway timetable says nothing about the buses |
| Pardo and others 2013, FIDEGAM, [doi](https://doi.org/10.1371/journal.pone.0052786); [completeness per commune in Brittany](https://bretagne-environnement.fr/sites/default/files/2024-05/MethodeCompletudeCommunaleListeEspecesBretagne.pdf) (French) | search summaries | judged by how the count still rises with more looking; we have one look per timetable, so there is no such curve |
| Isaac and others 2014, [doi](https://doi.org/10.1111/2041-210x.12254) | abstract | simple corrections for effort mislead; Frescalo is among the two recommended |
| Simmonds and others 2020, is more data always better, [doi](https://doi.org/10.1111/ecog.05146); Isaac and others 2019, [doi](https://doi.org/10.1016/j.tree.2019.08.006); Fletcher and others 2019, [doi](https://doi.org/10.1002/ecy.2710) | abstracts | joining lists does not by itself repair a gap that is bound to a place; one has to know where each list is blind |
| Traces in water: Furlan and Gleeson 2016, [doi](https://doi.org/10.1071/mf15349); Guillera-Arroita and others 2017, [doi](https://doi.org/10.1111/2041-210x.12743); Sepulveda and others 2020, [doi](https://doi.org/10.3389/fevo.2020.609973) | abstracts | the control that must succeed (tried above); missing and false finds can only be told apart with a second, certain source |

**Searched with little result:** Chinese, Japanese, German and French, one or two searches each. PubMed answers "dark" and "opportunistic" with medicine.

**Tried and dropped: silent stops in our own files.** Stops that are listed but never served could betray a missing company without a second source. In 14 countries the share is 0%: our files keep only stops with service. Towns with known gaps look no different.

**Tried and dropped: the station as a control.** Laboratories that look for traces of fish in water also test for a fish that is certainly there; if that fails, the test failed, not the fish. For us: a railway station in a town should have buses at its door. Counted were bus and tram calls within 400 m of stations with 15,000 residents or more within 3 km, Monday to Thursday, in nine countries. Sweden, Finland and Denmark: no station without buses. Germany: 18 of 1,182 places without, 10 more with under 20 calls. Sömmerda and Marktoberdorf are among them, but Delmenhorst and Köping, both known gaps, are not: regional buses call at the station even when the town buses are missing. Others on the list may simply have their stop further away. The comparison with similar towns finds more. A better control is a short list of town bus lines known to run; see "Lines known to run".

**Not possible for now: OpenStreetMap as second observer in every country.** Its stops could be compared with ours. Two download services could not be reached from here, and the statistics service [ohsome](https://docs.ohsome.org/ohsome-api/v2/migration_guide.html) now asks for an account. Île-de-France publishes [such a comparison](https://www.data.gouv.fr/datasets/ecarts-arrets-transporteurs-referentiel-arrets-arrets-openstreetmap) for its own region.

**State:** every branch has been looked into at least once. The last searches brought one new idea, which failed its test. Still open: full texts of the rows marked abstract or summary, and OpenStreetMap as second observer. Fritz and others are the only study found that applies such an estimate to bus lines.
