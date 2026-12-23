# Comparing two towns without keeping one in mind

23 December 2026.

![Phone and laptop: Erfurt tapped after Fulda](earlier-spot/cards.jpg)

**In short:** whoever taps a second town loses the numbers of the first. The trial adds one line to the card: "Before: Fulda Bahnhof 3 h 50, longest 4 h 18". A tap on it leads back. I recommend it for everybody.

## Would a visitor notice it, and miss it?

Yes. In the test of the [tapped town](small-screens.md) both readers said, without being asked about it, that they would have to remember Fulda's numbers. (All readers here are fresh language-model helpers, not people.)

Five friends in Aachen, Berlin, Munich, Hamburg and Dresden, first Fulda tapped, then Erfurt:

| | Fulda | Erfurt |
|---|---|---|
| Average | 3 h 50 | **3 h 25** |
| Longest trip | **4 h 18** | 5 h 25 (Aachen) |

- **Line with the average only, 2 readers:** both understood it and expected a tap to lead back. Both called Erfurt better, and missed each person's time to Fulda; one of them "especially the longest".
- **Line with the longest trip too, 1 reader:** saw both sides and suggested Fulda, because it "saves the worst-off friend over an hour".

So the second number can change the choice. One reader is little, and this pair of towns shows the effect especially well.

## How it works

Trial `earlier` in "On trial", or `#trials=1&earlier=on`. Patch: [earlier.patch](earlier-spot/earlier.patch), for `e61d6e9` of `claude/equal-countries-ui`.

- Both times always belong to the view shown now. With another day, direction or "Longest trip" the line changes too.
- It also comes after the card was closed in between.
- With one place, for example when looking for a home near work, it shows the time alone. With "Longest trip" on, there is only one number too: the longest.
- No line for the visitor's own places, and none in "Where is it quicker than here?", which compares by itself.

Checked: its own check, 17 of 17, also that no line appears during "Where is it quicker than here?" (`checks/site/earlier_check.js`, about 4 minutes); the check of the tapped town, 10 of 10; the check of "Best areas in detail" with the trial off, 14 of 14 on the phone. The page's other checks have not been run with it.

**Found on the way:** the first form took the time from the map's stored values. After a change of view on the phone the card then showed the longest trip and the line still the average. Now the time comes from the single trips, and the check watches for it.

## What speaks against it

- One more line on a card that is already long.
- The page keeps the exact times of one more tile in memory. How much that is on a phone has not been measured.
- "Where is it quicker than here?" also compares, for the whole map. The line is for two towns; whether visitors want both is open.
- Each person's time to the earlier town is still missing. The tap back shows it.

## What research says

| Finding | Source | How good |
|---|---|---|
| Comparing patterns in two places made far more errors when people had to zoom back and forth than when both were in view: people keep very little in visual memory and look back too seldom | [Plumlee and Ware 2006](https://vislab-ccom.unh.edu/pdfs/PlumleeWareZoom.pdf), English | Experiment, 20 people; results read. Patterns, not numbers |
| Layers of a map side by side did better than switching between them | [MapStack 2020](https://www.scitepress.org/Papers/2020/89786/89786.pdf), English | In virtual reality. **Only a search summary** |
| On phones, comparing products mostly relies on memory; two columns worked best | [Foolproof 2014](https://foolproof.co.uk/journal/making-product-comparison-work-on-mobile), English | Practitioners, eight tests. **Only a search summary** |

**Not found:** a test of comparing places on a map by tapping one after the other.

## Searched

Web, one search each. English: comparing several places on a map and working memory; switching against side by side. Chinese: 产品比较 移动端 工作记忆 对比功能 并列 呈现 决策质量 用户实验 小屏幕. German: Orte vergleichen, interaktive Karte, Nutzerstudie, Wohnortwahl, Arbeitsgedächtnis. The Chinese and German searches gave no study on this question.
