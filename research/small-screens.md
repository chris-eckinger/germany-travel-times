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

Trial `tapped` in "On trial", or `#trials=1&tapped=visible`. Independent of "Best areas in detail", off without the link. The interface session built in the first form (`ad9a980`, there still `tapped=seen`). [tapped.patch](small-screens/tapped.patch) holds only what has changed since, for `077c00a` of `claude/equal-countries-ui`.

- Only on phones, only after a tap on the map, and only if the card would cover the spot. The zoom stays.
- Once the visitor has moved or zoomed the map, the page leaves it alone.
- When the card is closed, the map stays where it is.
- **One move.** The first form moved up to three times after one tap, because the card grows while its times come in. Now the map waits until the card is complete, at most about 1.5 s, and moves once. The price: it starts about 0.5 to 1 s after the tap (test machine without a graphics card).

**Does the edge show a recalculation?** Looked at frame by frame at four zooms (4.65, 7, 8.2, 9.5), two places, usual colours, first form: the strip that comes into view had its colours from the first frame. Afterwards only roads and names of the background map faded in, for up to about 0.7 s. The bar at the bottom says "Working out the tiles in view…" for a moment when zoomed out; it says so after a tap without the trial too. Files came from the same machine: with a slow connection the background map can come later.

Checked on `077c00a`: its own check, 10 of 10, twice (`checks/site/tapped_check.js`). The check of "Best areas in detail" with the trial off: 14 of 14 on the phone. The page's other checks have not been run with it.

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

## Short card and "More" (24 December 2026)

The interface session proposes a shorter card on phones (`trials/interface/short-card.md` on its branch): 156 instead of 283 pixels with one place. **Research supports it, with one condition: whatever is needed to believe the number must not go behind "More".** That is the wait, see [averages.md](averages.md).

| Finding | Source | How good |
|---|---|---|
| People spent 67% of the time moving and zooming the map and 8% with the information of a place; half of the visits lasted under 44 seconds | [MapRecorder 2020](https://doi.org/10.1080/0144929x.2020.1714733), English, results read | 28 people, 4 weeks, 443 visits, recorded; mostly students, Google Maps |
| Sheets at the bottom are for short content. The small handle for pulling them up is easily ignored; a visible X is needed | [Nielsen Norman Group 2023](https://www.nngroup.com/articles/bottom-sheet/), English | "In our studies", no number of people |
| Overlays with a clear X were closed by accident less often | [the same, 2022](https://www.nngroup.com/articles/accidental-overlay-dismissal/), English | 8 people |
| Nothing critical behind a tap, it may be overlooked | [Ohio State University 2026](https://bux.osu.edu/blog/accordions-vs-tabs), English | 27 and 8 people |
| Most people hold the phone with both hands when using a map; one hand comes second. The upper corners are out of reach for most | [Rymarkiewicz & Medyńska-Gulij 2026](https://doi.org/10.1080/15230406.2026.2771881), English | **Abstract only** |

**For the page**

- The card has an X and a word ("More") instead of a handle: right as it is.
- "More" does not say what is behind it. As only extras are there, that is acceptable.
- A card at the bottom is fine, but not because the thumb reaches it better: according to Nielsen Norman the middle of the screen is easiest.

**Not found:** a measured limit for how much text on a card is still read. Any number of lines would be a guess.

**Searched:** OpenAlex by meaning (sheet or card over a phone map; thumb reach; length of text on phones); web in English (sheets, hidden content) and Chinese (手机地图 底部面板 单手操作 眼动: only patents).
