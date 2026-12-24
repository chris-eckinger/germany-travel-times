# Older visitors and large text

Research note, 24 December 2026. Tried on the packed trial page with 22 countries; the page itself was not changed.

## Result

**One thing to repair:** on a phone with enlarged text the time ranges in the legend run into each other. [Picture](large-text/legend.jpg): left now, right with the repair. From top to bottom: normal text; text at 150%; a narrow phone at 130%; the whole page enlarged to 150%.

| Phone | first text size tried at which labels collide |
|---|---|
| 390 px wide | 150% (130% still fits, 4 px apart) |
| 360 px wide | 130% (120% still fits, 2 px apart) |

Repair tried: the ranges move to a second row when they do not fit.

```css
@media (max-width: 700px) {
  #legendScale { flex-wrap: wrap; row-gap: 5px; }
  #legendScale .legendRange { min-width: max-content; }
}
```

At normal text size the measured distances and the height of the legend stay the same on both phones. At 150% the legend grows from 155 to 194 px on the wider phone. Against it: "> 24 h" then stands alone in a full-width bar, and the legend covers more of the map. Only somebody who chose large text sees this.

**Everything else held up.** With one place and an open card, nothing left the screen, on a phone at 130, 150 and 200% and on a laptop window of 1280 × 720 enlarged to 150 and 200%. At 200% the card covers nearly the whole phone. The hint in the search box is cut off from 150%.

Limits: a simulated phone in one browser. The text was enlarged by a style setting, which stands in for the text size menu of phone browsers; no real phone and no person was involved.

## What studies say

| Finding | Source | How good |
|---|---|---|
| 17 people aged 60 and over used Google Maps on their own devices: 172 problems. Most were about touching, but all 19 tasks given up were given up for other reasons: a button was not noticed, its use was unclear, or the next step could not be guessed. | [Yu and Chattopadhyay 2020](https://doi.org/10.1145/3373625.3416997), English; abstract and [the author's own summary](https://yujaa.github.io/portfolio/challenges.html) read, paper closed | Small, but real use |
| Older people preferred zooming by tapping, younger ones with several fingers | [Gao and Sun 2015](https://doi.org/10.1177/0018720815581293), English, abstract only | 40 older and 40 younger people; larger touch screens |
| Content was easier for 22 older people to use than menus and icons | [Li and Luximon 2019](https://doi.org/10.1080/0144929x.2019.1622786), English, abstract only | Small |
| Larger text did not make people faster or better on a website in any age group; a simpler design helped young and old | [Chadwick-Dias and others 2002](https://doi.org/10.1145/957205.957212), English, abstract only | 49 people, old study. **Speaks against** larger text for everybody |

What this means for our page, my own judgement:
- **Keep the + and − buttons on phones.** They are there today.
- **No larger text for everybody.** Whoever needs it sets it in the browser; the page must then hold up.
- Whether older visitors notice the bar at the bottom of the phone, behind which all settings lie, is open. Only people can answer that, not a helper program.

## Searched

OpenAlex by meaning (older adults and maps; little map experience) and all 42 works that cite Yu and Chattopadhyay; the web in English, German, Chinese, Japanese and French. No study of older people reading coloured maps of values was found. A Zurich master's thesis on adjustable text size in phone maps for older people looked fitting, but its server did not answer.
