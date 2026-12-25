# Less memory and earlier colours while the line is slow, or its speed is not known yet

The same repair for three branches, as the lines around it differ. Only `web/regionmap.js` changes. No data, and no value changes.

| Patch | Branch and commit |
|---|---|
| `places-first.patch` | `claude/equal-countries-ui`, ecb0de86; also applies to 89fbe910 |
| `places-first-redesign.patch` | `claude/redesign-trial`, 06797378 |
| `places-first-tiles.patch` | `claude/always-on-tiles`, 926ac650 |

## What was wrong

As long as the line is slow, or its speed not yet measured, the page works out only the regions around the places ("places first"). That lasted until the **last** place had its times. Then everything held back went to the workers at once: with 12 places 5,600 jobs with 1.5 GB of copies within half a second. The page at the live address (stamp a0879c4c22) does not have this rule: 20 runs, never more than 2.25 GB.

## What changes

1. "Places first" ends as soon as the **first** new place has its colours.
2. What was held back goes to the workers in portions, until the map is complete.

## Measured

Monday to Thursday, "from the places", Chromium on a computer, one run each. Slow: 1 MB per second. "Half coloured": half of the tiles have a value, at first the average of the places that are ready.

| Size, places | Line | Highest memory, MB | First colours, s | Half coloured, s | Complete, s |
|---|---|---|---|---|---|
| Phone, 3 | slow | 1290 → 872 | 23.0 → 23.0 | 58.8 → 36.2 | 59.3 → 59.6 |
| Phone, 3 | fast | 1064 → 996 | 2.1 → 2.1 | 3.5 → 3.4 | 11.3 → 11.6 |
| Phone, 6 | slow | 2377 → 1863 | 25.5 → 25.5 | 88.7 → 55.8 | 89.3 → 89.4 |
| Phone, 6 | fast | 2300 → 1461 | 3.4 → 3.4 | 41.4 → 7.3 | 42.6 → 37.1 |
| Phone, 12 | slow | 1762 → 1753 | 49.4 → 49.8 | 84.2 → 85.2 | 88.5 → 89.7 |
| Phone, 12 | fast | 1909 → 1783 | 5.1 → 5.3 | 27.5 → 26.7 | 29.1 → 28.5 |
| Laptop, 3 | slow | 1670 → 1201 | 25.9 → 26.0 | 57.6 → 42.9 | 65.4 → 69.0 |
| Laptop, 3 | fast | 1500 → 1265 | 3.6 → 2.9 | 13.1 → 5.2 | 13.8 → 12.6 |
| Laptop, 6 | slow | 2384 → 1427 | 33.9 → 33.8 | 77.3 → 53.9 | 79.2 → 81.8 |
| Laptop, 6 | fast | 1416 → 1418 | 3.1 → 3.0 | 5.1 → 5.0 | 21.7 → 21.9 |
| Laptop, 12 | slow | 3906 → 2234 | 40.0 → 40.4 | 115.6 → 65.8 | 116.7 → 115.9 |
| Laptop, 12 | fast | 2005 → 2121 | 4.3 → 3.9 | 6.7 → 6.2 | 42.3 → 43.6 |

- On a fast line it depends on chance whether the speed is known in time, so the old fault struck there too (phone with 6 places).
- A phone with 12 places works in another way (as a long list), so nothing changes there.
- On a slow line the map is complete up to 4 seconds later with 3 or 6 places at laptop size.

On the two other branches, phone size, 6 places, slow line, one run each:

| Branch | Highest memory, MB | Half coloured, s | Complete, s |
|---|---|---|---|
| redesign | 2452 → 1482 | 92.2 → 55.7 | 93.3 → 91.9 |
| tiles | 2544 → 1829 | 92.3 → 56.4 | 93.3 → 93.0 |

## Checked

- The times of three places in all parts of the map that both versions had worked out: identical (843 parts, and 887 when the page takes every line for slow).
- `moving_check.js` (laptop, phone), `failed_files_check.js` and `several_places_check.js` (laptop, phone, every line taken for slow): all passed, before and after.
- The same comparison on the redesign branch (869 parts) and the tiles branch (855 parts), with the repair and every line taken for slow: identical.
- With the trial "ahead" on, 3 places and a slow line, on the interface and the redesign branch: no search and no work for the other direction before the map is complete, and it does come afterwards.
- `ahead_check.js` on the redesign branch with the repair, laptop, 6 rounds of random changes: 19 of 19 passed, also with every line taken for slow.
- Not tested: a real phone, Firefox, Safari, Friday to Sunday.

## Afterwards: `needed-parts.patch`

Found by the builder of the medium tiles. While work goes out in portions, parts of the map still waiting for theirs were taken for old ones, although the view needs them. One line in `look` ends that. The patch applies to `claude/equal-countries-ui` (76f732aa). On `claude/redesign-trial` (9d7d278e) and `claude/research-walks-tiles` (9f5465e1) the lines around it differ: there, put this line by hand right before `forgetFarChunks(now); checkDone();` at the end of `look`. `claude/always-on-tiles` has it since acdc7fec.

    if (goesBySteps()) for (const [region, name] of neededChunks()) chunkOf(region, name).seenAt = now;

Slow line, "from the places", usual limits, one run each, before → after. "Attempts": how often the page tried to make a needed, unfinished part small.

| Size, places | Attempts | Highest memory, MB | Complete, s |
|---|---|---|---|
| Phone, 3 | 124 → 0 | 907 → 914 | 63.2 → 63.7 |
| Phone, 6 | 80,217 → 0 | 1909 → 1501 | 101.3 → 93.5 |
| Laptop, 6 | 0 → 0 | 1382 → 1392 | 84.4 → 85.9 |
| Laptop, 12 | 104,202 → 0 | 2259 → 2011 | 119.6 → 119.2 |

- No needed part was let go of altogether in these runs, with or without the line. With much smaller limits (20 MB) the builder of the medium tiles saw 16.
- "Arrive by" on the redesign branch, 3 places at phone size and 6 at laptop size: no attempts either way.
- Values of three places with the line: identical (851 parts).
- Measured on the interface branch at 7c1e6d0f. Not run with the new walks of 76f732aa.
