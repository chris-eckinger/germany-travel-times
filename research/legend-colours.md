# The legend shows other colours than the map

The tiles are drawn at 68% strength over the background map, the legend and the slider at full strength. So every colour on the map is paler than its field in the legend. In the dark steps the difference is a whole step.

**Proposal: legend and slider show the colours as they look on the map.** The scale, its ranges and the 68% stay as decided. It is a trial, off by default: `legendcolours=map`, six lines, [legend-colours.patch](legend-colours/legend-colours.patch), to be applied after [zoomed-out.patch](europe-view/zoomed-out.patch).

![Left: the legend of today. Right: the legend in the colours of the map.](legend-colours/both-legends.jpg)

## Calculated

Colour distance (CIEDE2000) between each step as it looks on the map, over pale land, and all steps of the legend:

| Strength of the tiles | Steps of 16 that look closer to another step of the legend than to their own |
|---|---|
| 68% (today) | 6 |
| 80% (until 22 December) | 2 |
| 100% | 0 |

At 68% these are 50–60 min, 4–5 h, 5–6 h, 8–12 h, 12–18 h and 18–24 h. All six look like the next **quicker** step, so a mistake makes trips look shorter than they are.

## Read

Eight fresh language-model helpers, **not people**, each saw one phone picture with marked spots and gave the time for each spot. The true step was known from the picture. The words of the task were the same for both legends; one helper of each pair went through the spots in reverse order.

| Picture | Legend of today | Legend as on the map |
|---|---|---|
| One place (Frankfurt), 6 spots, all steps from 1 to 6 h side by side | 12 of 12 right | 12 of 12 right |
| Three places (Hamburg, Köln, München), 4 spots | **4 of 8 right** | **8 of 8 right** |

- **The mistakes:** both helpers with today's legend read 4–5 h as 3–4 h and 5–6 h as 4–5 h. One said it had ruled out 5–6 h because that field is almost black and nothing on the map is.
- **Why the first picture shows no difference:** where all steps lie side by side, one can count them from the palest. With several places the quick steps are often missing, and there is nothing to count from.
- An earlier helper, asked about something else, had made the same mistake on a similar picture. That led to this test.

**How good is this evidence?** The calculation is solid. The test is small: two helpers per legend and picture, two pictures, no person. I looked for the second picture on purpose, after the first had shown no difference. It is the case of a meeting place, one of the two main uses.

## What speaks against it

- The legend looks paler, and its fields differ less from each other.
- It fits pale land best. Over forest the same step is slightly browner.
- The middle shades stay the hardest to read with both legends.

## Also said by the helpers, not part of the trial

- All eight remarked that the numbers under the fields need working out: they mark the borders between shades, not the shades.
- In the second picture all four stumbled over the jump at 6 h, from very dark to very pale: the slower land looks quicker at first glance. The colours are decided; this is noted only as an observation.
