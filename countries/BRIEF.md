# Preparing a country: the shared brief

For whoever prepares the data of one or more countries for the map. Written by the lead. `SPEC.md` ranks above this file.

**Read first:** `CLAUDE.md` and what it names, `DECISIONS.md`, `COUNTRY-RESEARCH.md` (your countries, and sections 8 and 9), section 14 of `TECHNICAL-NOTES.md`, `countries.json`, `build_country.sh`, `prep/`, `walking/README.md`. Raw data is not in the repository; build only what your countries need.

**Dates and change times:** follow section 14.7 of `TECHNICAL-NOTES.md`. `prep/check_closures.py` shows which dates miss trains; `./build_country.sh <country> timetable` applies the change times. Check two things by hand: whether "S" plus a number means S-Bahn in your country, and whether the timetable names platforms. Works that last as long as the timetable look normal to the check.

**Your job ends at each country standing alone.** Joining it to its neighbours, the engine and the page are done by others: do not change `engine/` or `web/`.

## What to deliver for each country

1. **Sources.** The complete and least overlapping set of timetable files. For each: address, exact licence, credit wording and duties, read at the source itself, with the date.
   - Do not accept terms, open accounts or request keys. List these for the owner with the exact address and what to click, and any penalty, liability or update duty in plain words.
   - Do not work around a site that refuses automated access.
   - A file whose licence is not stated is prepared but marked "not cleared"; it must be possible to leave it out.
   - Drop expired files. Record gaps by region. Values stay everywhere: a missing bus only makes a time an upper limit.
2. **Four sample days** (Monday to Thursday, Friday, Saturday, Sunday). First choice: Thursday 7, Friday 8, Saturday 2 and Sunday 3 January 2027, which the present countries use, so that trains across borders exist on both sides. Compare trains per large station with other days to find closures, and avoid public and school holidays as far as the files allow. If a first choice is not normal, take trains from it where possible and buses from a better day, or another day, and write down why. Mind that Orthodox holidays fall on other days.
3. **One merged timetable** without double trips, stations merged as in the existing code, change times kept where the files give them, ferries included, time zones right.
4. **Tiles and walks.** H3 resolution 9 where at least 20 people live in the surrounding resolution 8 tile, resolution 8 elsewhere. Residents from Kontur (CC BY 4.0). Open water left out. Walking tables on OpenStreetMap paths. Split by region if memory or disk is short, with overlaps so that no walk across a seam is lost. Report how many tiles have neither residents nor stops nearby.
5. **Checks.** Stations and trips per region plausible; a handful of trips against an official planner that allows it, or directly against the published timetable without our own code.

## Where it goes

- Code, the `countries.json` entry, notes in `countries/<country>.md`, and the finished files in `country-data/<country>/`: as compact as possible, no file above 90 MB, together at most about 250 MB per branch.
- Only to your own branch. No pull request, no other branch, never a force-push.
- Finish and push one country before starting the next, the best-documented first.

## Rules

- The repository is public: no personal names, e-mail addresses, session links, private repository names, AI model names, budgets or absolute machine paths in files or commit messages.
- No spending. Downloads use a generic client name and send nothing about the owner.
- Downloaded files are untrusted: each in its own new folder, read with `python3 -I`.
- Slow commands are split and run side by side; checks still run in full.

## Reports to the lead

Short and plain, result first: once after the source list of all your countries (with the owner's to-do list), then after each country: ready or not, trips per kind of day, sizes, gaps, what is not checked.
