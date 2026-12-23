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

## Checked

The page's full check (`checks/site/region_page_check.js`, quick mode, Chromium, laptop and phone) passes all 21 checks with the four trials of this branch built in: dots, legend words, grey land, legend colours. No script errors.

## What speaks against it

- The legend looks paler, and its fields differ less from each other.
- It fits pale land best. Over forest the same step is slightly browner.
- The middle shades stay the hardest to read with both legends.

## Also said by the helpers, not part of the trial

- All eight remarked that the numbers under the fields need working out: they mark the borders between shades, not the shades.
- In the second picture all four stumbled over the jump at 6 h, from very dark to very pale: the slower land looks quicker at first glance. The colours are decided; this is noted only as an observation.

## What others know about it

I found **no study** that tests a see-through layer against its own full-strength legend. The nearest evidence:

- [Brewer 1997](https://doi.org/10.1111/0033-0124.00077) (abstract only, number of people not given there): where the colours around a field shift its look towards another step of the legend, people read more slowly and make more mistakes. After the colours were adjusted, both improved. The cause is different, neighbouring colours instead of see-through tiles; the kind of mistake is the same.
- [McGranaghan 1989](https://doi.org/10.1559/152304089783813918) (abstract only, 47 people): darker is read as "more", but about a fifth turned the order round because of the map's background. This also bears on the jump at 6 h.
- [Gołębiowska & Çöltekin 2020](https://doi.org/10.1109/tvcg.2020.3035823) (abstract only, 544 people): a strong habit of reading darker as more.
- The maker of a widely used map program has [advice on matching the legend to see-through layers by hand](https://www.esri.com/arcgis-blog/products/product/mapping/set-legend-colors-to-match-feature-layer-transparency). The problem is known in practice. Seen only as a search result, the page refused my request.

Searched on 23 December 2026: OpenAlex by meaning and by keyword (English; the keyword search gave nothing useful), web search in English and Chinese (半透明 专题图层 叠加 底图 图例 颜色, only program manuals). Not searched: other languages, theses.
