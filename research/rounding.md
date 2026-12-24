# Times to the minute, or rounded?

**Decided by the lead on 24 December 2026: the times stay to the minute** (hardly noticeable, and a card's rows would no longer add up). This note stays as a record.

24 December 2026. The page writes "3 h 18". Does the minute help, and from what size on does a difference matter to people?

**In short:** a small proposal, not built: from 1 h on, write times in steps of 5 minutes ("3 h 20"), below 1 h to the minute as today. Round times are easier to remember and compare, and our averages are not exact to the minute anyway. Colours, order and calculations stay exact. The 10 minutes in "Where is it quicker than here?" can stay.

## Would a visitor notice it, or miss it?

Hardly anyone would notice it, and nobody would miss the minute on a long trip. The gain is small: less to read and remember, and "3 h 18" no longer looks better than "3 h 20". So it is worth doing only if the wording of the card is being changed anyway.

## What research says

| Finding | Source | How good |
|---|---|---|
| Whoever had read round numbers later came closer to the *exact* value: 68% against 49% within a tenth. In estimates made from them, 60% against 27% | [Nguyen, Hofman & Goldstein 2022](https://doi.org/10.1145/3491102.3501852), English, experiment and results read | 1,047 people online. Large numbers in news texts (41,282 or 40,000), rounded much more strongly than proposed here |
| Round clock times are easier to remember and to calculate with | [Solt, Cummins & Palmović 2017](https://doi.org/10.1163/18773109-00901010), English | Two experiments. **Abstract only**; times of day, not lengths of trips |
| A risk without decimals was believed by 7 to 10% more people and remembered better | [Witteman and others 2011](https://doi.org/10.2196/jmir.1656), English | 3,422 people online. **Abstract only**; medicine |
| In a Dutch travel survey 85 to 95% of the reported times of day are multiples of 5, 15 or 30 minutes | [Rietveld 2001](https://www.econstor.eu/bitstream/10419/85888/1/01110.pdf), English | National survey. **Abstract only** |
| If an estimate turns out wrong, people trust the source less when it had been exact | [Pena-Marin & Wu 2019](https://doi.org/10.1002/jcpy.1117), English | Four studies. **Abstract only** |
| People judge differences in relation to the trip: on average, less than 31% made no difference to them | [González Ramírez and others 2020](https://doi.org/10.1016/j.tbs.2020.06.011), English | 496 people, 5,535 choices of a route on a computer. **Abstract only**; one's own route in a city, not a choice of place |

## For the page

- **The numbers themselves:** the first comparison with the old Frankfurt map differed by 4 minutes in the middle (`DECISIONS.md`, step 1). The two maps count differently, so this is not an error of ours, but it shows how much the way of calculating moves. `SPEC.md` lists "minute-level precision" among the things dropped on purpose. I read that as being about the calculation; whether it is also meant for the display, only the owner can say.
- **The 10 minutes of "Where is it quicker than here?":** on a trip of 40 minutes that is a lot, on one of 6 hours very little. A limit that grows with the trip would fit people better, but needs explaining. One fixed number is easier to understand, so I would leave it.

## What speaks against rounding

- Some readers trust exact numbers more: "3 h 20" can look like a guess.
- The rows of a card no longer add up exactly to its average.
- "2 h 15 on average, 14 min of it waiting": the wait is below an hour and would stay exact beside a rounded time.
- Steps at 1 h: 59 min, then 1 h 00, then 1 h 05.
- **Not found:** a test of rounded against exact lengths of trips, on a map or in a travel app. The step from the studies to our page is my inference.
- Not tested on readers: language models remember numbers differently from people, so our usual helpers cannot answer this.

## Searched

OpenAlex by meaning, four searches in English: smallest difference that matters; exact against round numbers; round clock times; rounded times in travel apps. Web, one search each: Chinese (出行时间 感知阈值 无差异阈值 最小可觉差), German (kleine Reisezeitgewinne, Schwellenwert), Dutch (kleine reistijdwinsten, drempelwaarde). The last three gave no figure in minutes that could be used here.
