# Ideas from court evidence: how lay people take an expert's numbers

24 December 2026. Looked at first: no note on the other branches deals with courts. Neighbours: the sentence on missing town buses (`ideas/astro-physics.md`, section 29) and its numbers (`ideas/genetics-search.md`, "How wrong is a map with a gap?").

**In short.** The trial's card says "real trips are often 5 to 10 minutes quicker" where town buses are missing. In our own data that is true for 41% of the residents on the way to their station and for 25% on the way to a big city: not "often". **"0 to 15 minutes quicker" is true for about nine in ten.** Patch of one line: `court-evidence/range.patch`.

## What the courts know

For fifty years studies have tested what jurors make of an expert's numbers. From a review ([Martire and Edmond 2020](https://doi.org/10.1201/9780367527709-9), first half of the full text read, with the whole result part):

- **Weak words can work backwards.** Told that a trace gives "weak or limited support" for guilt, 62% thought the accused *less* likely guilty than before. With a number ("4.5 times more likely") it was 13%.
- **People do not put two numbers together by themselves.** Given the chance of a chance match and the much larger chance of a mistake in the laboratory, most did not see that the larger one decides. Results differ between studies.
- **"1 in 1,000 people" is understood better than "0.1%".** Counted people make one think of the others it could be.

A neighbour from advertising: "**up to**" is hardly heard. A study for the American consumer authority showed shoppers a made-up window advertisement: of those who read "save up to 47%", nearly half still said it promised 47% ([report 2012](https://www.ftc.gov/sites/default/files/documents/reports/effects-bristol-windows-advertisement-savings-claim-consumer-take-away-beliefs/120629bristolwindowsreport.pdf); known to me only from summaries in a web search).

## Trial: is the card's sentence true?

`court-evidence/words.mjs`, built on `trials/hidden-town-buses/hidden.mjs` (branch `claude/ideas-genetics-search`): 20 German towns that have their buses in the data, homes within 5 km of the station, weekday, average of 6 to 22 o'clock. The town buses are taken out; the table shows by how many minutes the map is then too long, in % of the residents. The big city is one for each town, chosen by hand.

| Home, trip to | below 1 | 1 to 2½ | 2½ to 5 | 5 to 10 | 10 to 15 | over 15 |
|---|---|---|---|---|---|---|
| over 2 km out, own station | 4 | 5 | 15 | **41** | 23 | 11 |
| over 2 km out, big city | 18 | 16 | 20 | **25** | 13 | 9 |
| 1 to 2 km out, own station | 31 | 23 | 32 | 14 | 0 | 0 |
| 1 to 2 km out, big city | 64 | 20 | 12 | 4 | 1 | 0 |

(Rounded, so a row may not add up to 100.)

The averages behind today's sentence are right. But an average is not what "often" says: the single homes lie far apart.

| Distance | Today in the trial | True for | Suggestion | True for |
|---|---|---|---|---|
| over 2 km | "often 5 to 10 minutes quicker" | 41% / 25% | "**0 to 15 minutes quicker**" | 88% / 92% |
| 1 to 2 km | "often a few minutes quicker" (taken as 1 to 5) | 55% / 32% | "**0 to 5 minutes quicker**" | 86% / 96% |

(own station / big city)

**Why not "up to 15 minutes"?** It is as true, but many would hear "15 minutes". The 0 says openly that it may be nothing.

## Literal or inspiration

Inspiration for the rule, literal for the check: **a sentence with "often", "usually" or "a few" on the page is a claim, and can be counted.** Whoever writes the next one can ask: for what share of the people is it true?

## Where the comparison breaks

- Jurors decide once about somebody else, with the number as the main thing. Our visitor reads a small line beside a time.
- The backward effect was found with evidence for guilt. That a "may be quicker" makes anybody think "slower" is not shown.

## Limits

German towns only. The new ranges were chosen on the same 20 towns; elsewhere the share will differ. At more than 5 km nothing was counted. Trips of several places at once were not tried. Nobody was asked which sentence they understand better. The patch was only checked for correct syntax, not in a browser; it fits `web/main.js` of `claude/equal-countries-ui` of today.

## Read, open

| Source | How far read |
|---|---|
| Martire and Edmond 2020 | see above |
| [Martire and others 2013](https://doi.org/10.1037/lhb0000027), the backward effect, 494 and 411 people | abstract, and as told in the review |
| [Thompson and Newman 2015](https://doi.org/10.1037/lhb0000134), 541 people | abstract, and as told in the review; the open copy could not be loaded |
| Open: what juries say to each other about numbers; courts outside the English-speaking world | not searched |
