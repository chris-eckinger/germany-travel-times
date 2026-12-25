# Germany transit map: build spec

**For:** the owner to review (the only file he needs to read) and Claude Code to follow. Claude Code starts with `CLAUDE.md`.
**Status:** sections 1 to 4 are what the owner said or approved by 20 December 2026, except the new wording of section 2, which is waiting for his OK. Sections 5 and 6 are Claude's proposal.

**Decision needed from the owner, once, before the build starts**
- Check the word in each heading (how binding the section is) and the stand-ins in section 5. They are Claude's guesses.
- Starting the build means they hold until he changes them. It also lets Claude Code publish the site and make the GitHub repository public, so that everyone can read everything in it, this file included.

## 1. What we are building (fixed)

A public website for Germany and the neighbouring countries added to it. For any place, it shows how long the trip takes to that place or from it, by public transport and walking, from every other tile on the map, for every hour of the day.

It continues the Frankfurt map. It should keep at least 95% of what that map is for, without costing much to build or run.

## 2. What it is for, in this order (fixed)

The answer to each of these is a tile map of everything that is switched on: every tile is coloured by how well it does. It is not a single best tile or a shortlist.

1. **Meeting place.** People live in any combination of tiles. The map shows how good each tile is as a place for them to meet.
2. **Where to live.** Someone has to reach any combination of tiles. The map shows how good each tile is as a place to live.
3. **Ranking.** With no places chosen, the map shows how well each tile reaches everyone in Germany.

When two goals pull in different directions, the one higher in this list wins.

## 3. What must stay true (fixed)

- **Any tile can be a place.** There are no second-class areas.
- **All countries are equal.** Every country has the same rank as Germany and is always switched on. The map runs as smoothly with all of them as it did with Germany alone.
- **Door to door.** Walking to the stop, waiting, riding, changing and walking from the stop all count. Nothing is cut off. The only cap is 24 hours.
- **Both directions.** To the places and from the places.
- **Weights.** Each place carries a weight.
- **Phone and laptop.** It works on both, without an account.
- **Public and free to run.** No server and no monthly bill. Spending money needs the owner's explicit OK.
- **Private by design.** A visitor's places stay on their device.

## 4. Decisions (decided)

- **Tiles:** H3 resolution 9 (about 0.1 km²) where at least 20 people live in the surrounding resolution 8 tile, resolution 8 elsewhere.
- **Walking:** real paths from OpenStreetMap at 4.8 km/h, with no cut-off. Each tile uses all stops within 800 m, the nearest few beyond that, and its nearest train station.
- **Time of day counts.** By public transport, travel time depends on when you leave. So the map keeps hourly averages, waiting included, for all 24 hours, and the visitor chooses which hours count: one hour, a range around it, a part of the day such as the morning, or single hours, also with gaps. The chosen hours all count the same.
- **Kinds of day:** Monday–Thursday as one, Friday, Saturday, Sunday. Friday staying its own kind of day is fixed (the owner, 20 December 2026).
- **Hosting:** a static site on GitHub Pages, from a public repository.
- **Map:** a street map in the background and an address search, so that it is easy to see which tile to pick. On the Frankfurt map that was very hard.
- **Ranking:** hourly steps. The first run covers the weekday only. Tiles with no residents and no stop nearby stay blank.
- **Caching and zoom levels** (follow the intent; a bit below decided; the owner, 20 December 2026): returning visitors do not download unchanged data again, and when zoomed out the map shows coarser tiles that summarise the ones inside them. How this is done is Claude's call.
- **Dropped on purpose:** 15-minute steps, minute-level precision, a single offline file, storing all pairs of tiles.

## 5. Open, with a stand-in until the owner decides

These used to be points where the build stopped and waited for the owner. Each now has a stand-in that holds until he says otherwise.

- **Repository:** `germany-travel-times` under the owner's GitHub account, private until the site is published. If it does not exist when the build starts, Claude Code creates it.
- **Where the ranking is computed:** on the owner's laptop, in the background, even if that takes days. It can be paused and resumed.
- **Rankings for Friday, Saturday and Sunday:** none for now. The report says how long they would take.
- **Measures the ranking shows:** the same as the Frankfurt map. The run keeps enough to add others later without repeating it.
- **Regions where real walking paths are not ready:** a straight-line estimate stands in, and the report says where.

## 6. How the build runs (decided)

- **No planned stops.** Claude Code builds everything in one go, the places view first and the ranking last. Checks, and a second Claude that did not do the work, take the place of the owner's review.
- **Interrupting the owner** follows `company/core/how-we-work-together.md`: only when the work is stuck and nothing close enough can be done instead, or when something that cannot be undone is about to happen and this file does not settle it.
- **What the owner gets:** the address as soon as the site is online, and one report at the end that fits on one screen.
- **Who decides what:** this file is what the owner wants, and it ranks above every other file and all code. It changes when the owner changes or approves the wording. A quick reply in passing does not change it. Everything else is Claude's call.
