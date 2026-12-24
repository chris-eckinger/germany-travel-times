# Cockpit and air traffic displays

**One find: a legend that says something untrue (24 December 2026).** The rest of this field was already in other notes.

## 1. "All hours" when only the night counts (a fault, repaired as a patch)

**Principle.** Aeroplanes behave differently in different modes. Mode errors on modern flight decks happen when a crew takes the machine to be in another mode than it is; poor feedback is one main cause. Such a mode is most easily forgotten when it stays on by itself: in an experiment with a text editor, people made fewer errors when they had to hold a pedal down for the mode than when a switch stayed set.

**Here.** Visitors can change which hours count and how much. This recolours the whole map, and the page remembers it for the next visit. A general check of the settings exists (`medical-imaging.md`, 5zs), but it did not try changed hours; the perception session repaired the shared link for this case, not the page's own words (`perception.md`, 28).

**Test:** the live page of 24 December, phone size, from Kassel Hbf. The settings were stored as the page stores them, then the page was opened as on a later visit.

| Changed on the earlier visit | Legend today | Legend with the repair |
|---|---|---|
| nothing | Mon–Thu, except nights | the same |
| morning and evening do not count | **Mon–Thu, except nights** | Mon–Thu, your own hours |
| **only the night counts** | **Mon–Thu, all hours** (untrue) | Mon–Thu, your own hours |
| the night counts too | Mon–Thu, all hours | Mon–Thu, your own hours |
| "Morning" is 4 to 6 h | Mon–Thu, all hours | Mon–Thu, your own hours |
| the same, "Morning" chosen | Mon–Thu, morning | Mon–Thu, your own morning |

The card of a tile said "1 h 29 on average, nights included" where only the night counted; now "1 h 29 on average, your own hours". In the picture to save and send, where the receiver has no way of knowing, the line becomes "average over hours chosen for this picture".

**Repair:** [`own-hours.patch`](cockpit/own-hours.patch), one small function and four texts in `web/main.js` of `claude/equal-countries-ui` (bf030026). The same four replacements also fit the live `docs/page/main.js`. Whoever has changed nothing sees nothing new.

**Limits.** Chromium, phone size, one place. The text in the saved picture was changed but not looked at. With "Morning" changed and chosen, the card still says "nights included". How many visitors change the hours is not known, probably few.

**Where the comparison breaks down.** A pilot has seconds; here somebody only wonders why the map looks different, or shows others a wrong one.

## 2. Looked at, nothing new

| Principle | Where it stands already |
|---|---|
| Show only what is unusual | `medical-imaging.md`, 5zg |
| Decluttering: dim, shrink or remove | small screens and Europe view, `research/`. The study here (2021, abstract) finds clear differences between the ways, but the abstract does not say which one wins |
| A message must move to be seen: with air traffic controllers, colour alone went unnoticed at times, a pulsing box at the object did not, and it disturbed little | `games-film.md` asks that a changed value stay noticeable. **Open:** does anybody notice the lines under the search field? |

## Read

All abstracts only: [Sarter 2008, mode errors](https://doi.org/10.1518/001872008x312233); [Sellen and others 1992, pedal and switch](https://doi.org/10.1207/s15327051hci0702_1); [Imbert and others 2014, notices for controllers](https://doi.org/10.1080/00140139.2014.952680); [Lazaro and others 2021, decluttering](https://doi.org/10.1080/10447318.2021.1890491); [Alexander and others 2008, what pilots call clutter](https://doi.org/10.1177/154193120805201806).

**Closed on 24 December 2026.** Showing doubt and rounding are answered in other notes (`medical-imaging.md`, "Showing doubt"; `perception.md`, 15: next-door tiles differ by about 3 minutes, so rounding would hide what matters). Checklists are for our own work, not for the map. Trend lines: not read.
