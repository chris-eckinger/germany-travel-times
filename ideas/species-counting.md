# Ideas from counting species: does nothing live there, or did nobody look?

23 December 2026. `SPEC.md` ranks above this note. Nothing here is on the page. Programs: `ideas/species-counting/`, they use `legs_by_day.py` from `ideas/medical-imaging/`.

## In short

| | Idea | Kind | Outcome |
|---|---|---|---|
| 1 | **Benchmark species:** what every similar place has and this one lacks was probably overlooked | method | finds towns whose company is missing, on every day too; half missing ones often |
| 2 | **A second observer:** the official list of bus stops against the stops where something calls | method, Great Britain only so far | puts towns with known gaps at the top; finds fewer planted gaps than 1, but does not need the neighbours to be healthy |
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
- **Tamworth**, 73,000 residents: no Arriva line in our data. [Staffordshire's notice of January 2026](https://www.staffordshire.gov.uk/Transport/Buses/Changes-to-bus-services/103-January-2026.aspx) names Arriva lines there. Very probably a gap.
- France, not in our list of missing files: Vitrolles, Salon-de-Provence, Martigues, Épernay, Pontarlier, Sallanches, Saverne, Molsheim, Pamiers. Some may really have few buses.
- Germany: Kevelaer, Nördlingen, Füssen, Marktoberdorf, Sömmerda (all listed as open before), and Vreden with Stadtlohn. Hamm is a gap of the week only, known from comparing the days.

**Where the comparison breaks down.** Plants do not belong to a company; bus lines vanish by the file, all at once. That makes our gaps easier to see than theirs. And where the whole region is missing, the neighbours are poor too and nothing stands out: the method's authors name this weakness themselves.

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

**Searched with little result:** Chinese, Japanese, German and French, one or two searches each. PubMed answers "dark" and "opportunistic" with medicine.

**Open:** estimating how many species are still unseen (Chao), capture and recapture with two lists, the length of a list as a measure of effort, camera traps, traces in water, joining lists of different quality.
