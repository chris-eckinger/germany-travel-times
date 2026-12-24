# How the new page says how good the data is

A proposal, 24 December 2026. The owner decides. Nothing on the page has been changed. The pictures are mock-ups drawn for this proposal; maps, times and texts of the cases come from the page of today (places: Kassel, Leipzig, Hanover).

## Recommendation: at the spot, and one sentence in the legend

1. **The card says it for the spot,** above the button, in the words of today. New: the sentence about a country is no longer behind “More” on phones.
2. **The legend says it for the country:** one short sentence with “All gaps”, only while a country with gaps over all its area fills most of the view and no card says the same. Gaps of single towns (Germany, France, Great Britain, Latvia, Slovenia) stay on the card.
3. **A setting explains itself where it is opened:** holidays, month and clock in “When?”, the D-Ticket in “How?”, grey and residents in “Which areas?”.
4. **Everything else is one page behind “⋯”,** “How good are the times?”: all countries from A to Z in one list, then days, method, sources.
5. **When nothing is wrong there is no note:** only “Door to door, with walking and waiting.” and the sources, small, in the legend.

The legend shows one message at a time: calculating, then “nothing connects these places”, then the gap of the country. What grey or no colour means stands beside it whenever such land is in view.

Pictures: `recommended-phone.jpg`, `recommended-laptop.jpg`, `where-the-other-notes-go.jpg`, `three-proposals.jpg`. All notes of today with their new places: `notes-of-today.csv`.

## The three proposals and the readers

Five blind readers (AI, not people) saw only pictures: one each for proposals 1, 2 and 3 on the phone, one for proposal 2 on the laptop with the opened lines, one compared all three.

| Proposal | What the readers said |
|---|---|
| 1. Only at the spot | Believed the dark map of Slovakia “because nothing here warns me”; called it misleading after seeing the card |
| 2. Spot and legend | Trusted Slovakia “only roughly”, as they should. Preferred by the reader who compared. The box was too wordy, so the sentence was shortened afterwards |
| 3. A fifth line “Data” | Seen last. “Gap” was unclear: no direction, no size. “No known gaps” made one ask “what gaps?” |

- The note for Delmenhorst (“0 to 15 minutes quicker”) was called short, useful and honest, because it has a size. “Much quicker” left all of them asking how much.
- “16 h 02” looked too exact beside “much quicker”. Not solved here: the card stays as it is.
- Changed after the reading and not tested again: the shorter sentence, “Door to door …” on phones, the end of the D-Ticket sentence, and the tapped spot kept visible under a taller card. The last one needs the map to move a little.

## What others do

Evidence:

- Saying that a number is uncertain lowers trust in the number only a little when a range is given (d = -0.15) and more when it is only words (d = -0.55). Trust in the source hardly falls with a range (d = -0.03). [Five experiments, 5,780 people](https://pmc.ncbi.nlm.nih.gov/articles/PMC7149229). So: a size wherever we know one.
- Notices that come again and again are no longer seen, and this [carries over to rare, important ones](https://www.usenix.org/conference/soups2019/presentation/vance). Shown for security warnings, not for maps. So: nothing when nothing is wrong.
- We found no study that compares a pattern on a map with a sentence beside it.

Guidance and practice, so opinion:

- The British statistics service wants [vital warnings beside the figures they belong to](https://analysisfunction.civilservice.gov.uk/policy-store/communicating-quality-uncertainty-and-change/), not in footnotes, and no bare “use with caution”.
- [Our World in Data](https://ourworldindata.org/grapher/share-of-the-population-with-access-to-electricity) keeps missing data and estimates behind “Show more”; easy to miss.
- [Transitous](https://transitous.org/sources/), a public timetable service, lists its sources by country, but the part of the page we read does not say what is missing.
- Google Maps tells people that it does not have [the most recent timetables for this area](https://support.google.com/transitpartners/answer/1095631?hl=en): a sentence about the area in view.

The studies were read in summaries, not in full.

## Found on the way, on the page of today

- **Romania contradicts itself:** the list of countries says “No known gaps”, the long text says that only trains are in. The card there says nothing either.
- **On phones the largest gap is hidden:** a spot in Slovakia shows 15 h 56, and that the regional buses are missing stands only behind “More”.
- What “D-Ticket only” counts abroad stands only in the long text under “About”.

## Extra: not said anywhere today

- How much quicker real trips in a country with gaps can be. A checked example or a range would help most, but needs its own work.
- The month of the timetables beside the setting. Proposed in “When?”: “mostly in January 2027”; it has to follow the data.
- That “no known gaps” does not mean complete.

## Not tested

Real people, a browser's translation, a screen reader, the working page, very small phones and views with several countries with gaps. The share of the view at which the legend speaks is still a guess; `web/sources.js` already works out these shares.
