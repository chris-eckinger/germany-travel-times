# Trial "Difference from the last tile"

With several places, two tiles can have the same average and yet suit different people. When a second tile is tapped, its card therefore says how it differs from the tile tapped before: one line for the average, and a small figure beside each trip.

Pictures: [phone](difference/phone.jpg), [laptop](difference/laptop.jpg) (own screenshots: Berlin, München and Freiburg; first Erfurt tapped, then Nürnberg). The average differs by 2 minutes, but Berlin travels 1 h 18 longer and München 1 h 17 less.

**How to get it.** It is built for the page that draws by regions, not for the present one: [difference.patch](difference/difference.patch) applies to commit `ed997de` of `claude/always-on-tiles` (`git apply research/difference/difference.patch`). Then `#trials=1&difference=on`. No new calculation, no new colour, nothing kept or sent.

**How it behaves**
- The tile tapped before stays known when the card is closed, because on a phone the card covers tiles that somebody wants to tap next. It is forgotten when the page is closed.
- The trips stand in the order of the places list, not longest first, so that two cards can be read side by side. Only with the trial on.
- While "Where is it quicker than here?" is on, that comparison alone is shown.
- Differences come from the whole minutes in the two cards, so they always add up to what is read there.
- Nothing is said until every place is calculated for both tiles. The first version compared half-finished sums after a change of direction; the check found it.

**What readers did with it.** Six fresh language-model helpers played first-time users on a phone; they are not people, so this shows what a card says, not how people behave. Half saw the two tiles in the other order.

| Card | Readers | What happened |
|---|---|---|
| without the difference | 2 | Both named a comparison with the first tile as the thing most missing. They worked the differences out from memory and said a person would not remember the minutes. The changed order of the names made it harder. |
| first form: line "+ − against Erfurt, tapped before" | 2 | Both read off at once who gains and who loses. The line itself was called clumsy, "reads like code". |
| second form: "2 min more than Erfurt, your last tap", fixed order | 2 | Read off at once again. Standing below the night figure, the line seemed for a moment to be about the night. |

The present form follows from that: "On average 2 min more than Erfurt, your last tap", directly below the average. This last step was not tested again. All six chose the same town, with or without the difference, so the gain is less remembering and calculating, not another choice.

**Open**
- Readers would also like words ("1 h 18 longer") instead of signs. Probably too wide for a phone beside name, bar and time; not tried.
- All six stumbled over "by day" beside "Day", "tile", and "Add as place", which some took for "remember this spot". That is not part of this trial.
- With more places than the page keeps each place's own times for, the card says nothing about the tile before.

**Check** (`checks/site/difference_check.js`, part of the patch, about 2 minutes): both sizes; the figures against the times in the two cards, closing the card, the same tile again, a third tile, comparing with "here", the other direction, switched off. Passed on `ed997de`. The other checks of that branch were not run with the patch.
