# Long lists with an additional set (Paris and Lyon): why they take longer, and a trial

Measured on `docs/trial` of 527a2ae: the ready-made list of 49 places, the Berlin area in view, four views one after the other in one page (weekday, Saturday, weekday in the other direction, Friday), laptop size, Chromium, 4 cores, files on the same machine, region map without drawing, one run each.

| Seconds until the view is complete | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Without the set | 15 | 11 | 17 | 15 |
| With the set | 31 | 24 | 37 | 30 |
| With the set, in the run that also timed the steps | 36 | 29 | 50 | 42 |
| The same with `side-by-side.patch` | 32 | 22 | 37 | 28 |

The values in these four views are the same in every tile and hour, with and without the set. That holds for this area only; near France they must differ.

**Why:** with a set, the shared table and the two joined regions take turns, three rounds here for most places, because a way through Paris or Lyon could be better. The table's part, which is spread over all helpers without a set, is done by one helper alone: 2.5 to 5.6 s a round. A joined region also belongs to one helper: 1 to 6 s a round.

**The trial:** `side-by-side.patch` spreads the table's part over all helpers again: 1.3 to 2 s a round. Same values in the four views. The page's process took 1,992 instead of 1,675 MB at its highest, because every helper then holds the shared table at the same time.

Not tested: views near France, the other days and directions, phones, other browsers, the memory limit of a real device.

## Three places: which part comes from the code, which from the files

The new page of 29edef6 (`docs/page`) against the state of f4af225. Berlin, Hamburg and Munich, all of Germany in view, the same four views, laptop size, the same measuring as above, seconds as the mean of two visits with four views each.

| | All three places in the first tiles | Complete |
|---|---|---|
| f4af225 with its own files (19 countries) | 5.9 | 7.0 |
| Code of f4af225 on the files of 29edef6 (21 countries), without the set | 6.9 | 8.8 |
| Code of 29edef6, without the set | 7.2 | 9.1 |
| Code of 29edef6, with the set: as published | 9.7 | 11.3 |

So of 4.2 s more, about 2.2 come from the set, 1.8 from the larger files and 0.2 from the code, which is within what two runs differ. What the page itself does around the map (interface, painting) is not in these figures.

Tried and dropped: while the table and the joined regions take turns, helpers that wait work ahead on other regions, and the answer counts if nothing has changed at the end. 17 to 45 of 47 regions a place were ready early and nearly all could be used, the values were the same, but the map was not complete sooner (10.3 to 13.9 s against 10.6 to 13.8) and the first tiles came later: the processor's cores are busy anyway.

## The helper's queue

The search helper began every job at once. While one waited for its files, another could put its own region into the engine, and the first then searched the wrong one. Repaired by a queue (`trials/browser/memory/helper-queue.patch` on `claude/research-browser`). Tested on 29edef6 in Chromium, three places, all of Germany, two visits with four views: with the critical moment forced and no queue, 96 searches on the wrong region and a wrong map without any error; with the queue 0, and the same values as the live page. Without force it was not seen in 16 views. `side-by-side.patch` needs the queue.

## Long lists: queue, "only news" and side by side together

"Only news" (`prototype/set-rounds-only-news.patch` on `claude/additional-sets`): later rounds search only with the values that got better. `side-by-side-after-only-news.patch` is the side-by-side trial for on top of it. Measured on `docs/page` of 29edef6 with the list of 49 places (47 calculations), four views in one page, laptop size, Chromium, one run each. Seconds until complete, mean of the four views; megabytes: the page's process at its highest.

| | Berlin area | Alsace and Lorraine | Memory |
|---|---|---|---|
| As published | 34.7 s | 42.0 s | 1,837 and 1,757 MB |
| Queue and only news | 30.8 s | 36.7 s | 1,765 and 1,757 MB |
| The same and side by side | 27.4 s | 32.2 s | 2,170 and 2,400 MB |

The values are the same in every tile and hour in all three. So "only news" costs no memory and can always be used; side by side costs 400 to 650 MB and should not be used on phones. Not tested: phone size, Firefox, Safari, the D-Ticket, views near Paris and Lyon.

## Show first, correct afterwards: tried here, finished elsewhere

With one place and all of Germany in view the first tiles came after 1.5 instead of 2.4 s, but the map was complete after 5.5 instead of 3.9 s; with three places 7.4 instead of 9.8 s and 11 to 17 instead of 11.3 s. Same final values. Stopped because the session for tiles has its own version.
