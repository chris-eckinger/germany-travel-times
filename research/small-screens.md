# Small screens: the card must not hide what was tapped

23 December 2026.

![Phone after a tap on Fulda: as now, and with the trial](small-screens/tapped.jpg)

**In short:** on the phone the card covers half of the map, and often the very town that was tapped. In the trial the map moves down just far enough for the town and its name to stand under the card. I recommend it for all taps on the phone, whatever the colours.

## Would a visitor notice it, and miss it?

Yes. Three fresh readers (language-model helpers, not people) had seen the card as it is now for another question. All three complained, without being asked about it, that it hides Fulda or much of the map. Then two more got the same questions, one per picture:

| | As now | With the trial |
|---|---|---|
| Where is Fulda? | "No, not with confidence" | Found at once, by its name |
| Good towns near it? | Only Nuremberg; "anything north of Fulda is hidden" | Erfurt, Nuremberg, and one whose name is hidden (Leipzig) |
| Next step to compare | Close the card, look at the map, tap again | Tap Erfurt |

One reader per picture is little. The gain can also be seen without readers: the town is hidden or it is not.

**Still open:** nothing marks which town was tapped (the reader found it by its name). The card itself stays as large as it is.

## How it works

Trial `tapped` in "On trial", or `#trials=1&tapped=seen`. Patch: [tapped.patch](small-screens/tapped.patch), for `9cb30db` of `claude/equal-countries-ui`.

- Only on phones, only after a tap on the map, and only if the card would cover the spot. The zoom stays.
- Once the visitor has moved the map, the page leaves it alone.
- When the card is closed, the map stays where it is.

Checked: its own new check, 6 of 6, twice (`checks/site/tapped_check.js`: does not move without the trial, for a spot that is not covered, and on the laptop; Fulda and Hamburg end in view). The check of "Best areas in detail" with the trial off: 14 of 14 on the phone. The page's other checks have not been run with it.

## What research says

| Finding | Source | How good |
|---|---|---|
| Ten people did map tasks better on large screens, with less zooming and moving; on the phone most felt they worked harder | [Master's thesis, Twente](https://essay.utwente.nl/essays/93967) | 10 people, a phone of 3.5 inches. **Only a summary seen** |
| On desktops people were efficient in detailed tasks; on phones they adapted with touch | [Popelka and others 2025](https://doi.org/10.5194/ica-abs-10-232-2025) | 42 people, but the text gives no figures. English, abstract is all there is |
| News map makers hardly rely on interaction on phones; what is crucial must be visible without a tap | [Houtman 2026](https://doi.org/10.1080/15230406.2025.2484210) | Interviews with 18 professionals, so experience, not measurement. English, passages on phones read |
| In user tests people hit the wrong one of several signs close together, because a finger is larger than a sign | [Nielsen Norman Group](https://www.nngroup.com/articles/mobile-maps-locations/) | Usability tests, number of people not given, about ten years old. English, read in full |
| Signs on phone maps can be much smaller than usually advised: 0.7 mm for clearly different icons, about 6 pixels of the page | [Ledermann 2022](https://repositum.tuwien.at/handle/20.500.12708/139892) | Three studies in a doctoral thesis; good eyes, strong contrast. English, general guidelines read |

**What that means for us** (my reading)

- The finger problem is the fault we repaired in "Best areas in detail": a tap on a town now means that town.
- Our rings are larger than the smallest size Ledermann found. That size is for good eyes and strong contrast, so it is no reason to make them smaller.
- "Crucial without a tap" speaks for the minutes at the towns.

**Not found:** a study that measures what happens when a card covers the chosen place on a map. The recommendation rests on our own pictures.

## Searched

Web, English: phone maps, legend and panel over the map, overview and detail, thematic maps on phone and desktop, card or sheet over the chosen place, smallest legible signs. Chinese: 手机地图 小屏幕 专题地图 图例 布局 眼动实验 (studies of signs and icons, none on the covering). German: Karten auf kleinen Displays, Nutzerstudie, Legende, Kartenfläche (Ledermann, and theses on type size and zoom).
