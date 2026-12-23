# The last good way home: a piece to take over

For the card of a tapped place: "Last good way home: Friday 0:17 (Anna)", or "all night". Not built into the page; it waits for the owner's first test of the new page and then comes as a trial.

- **`last_way_home.mjs`**: the calculation. Input and output stand at its top. It needs the page's engine as it is, with the tables of the chosen kind of day loaded.
- **`test.mjs`**: the test, on the real timetables: `node --max-old-space-size=9000 test.mjs <inputs> ../../../docs`, a second time with `night` at the end. `<inputs>` is written by `trials/search/export_inputs.mjs` (branch `claude/research-search`).

**Result of the test:** for 120 pairs of cities on each kind of day the answer is the same as from searches in the opposite direction. Of the single minutes at most 0.4% differ: three pairs, by one minute. The cause was not looked into.

**For the builder**
- **Two searches per tapped place**, not one: from a place the engine counts every departure after midnight as leaving at midnight. The second search takes the next day as today and needs no further table.
- **Seconds per tapped place** on the cloud machine, both searches together: 1.9 (Mon–Thu), 1.8 (Friday), 1.2 (Saturday) with the tables as the page loads them. With tables that hold only the evening and the night 0.16 (Friday) and 0.11 (Saturday). Laptop and phone not measured; by the older ratio of the devices about 1.5 and 3 times as long.
- **Tables for the night alone** need a worker of their own: yesterday from 42 to 56 h, today from 18 to 32 h, tomorrow from 0 to 8 h (the last two numbers of `finish_table`). For Mon–Thu, where one table stands for all three days, the test reads it whole; loading it three times in parts was not tried.
- **The last search is gone afterwards.** Do not call it while the page still reads tiles from the engine.
- **The line shows one person:** the one with the earliest `leave`, and nobody if all have `allNight`. A person with `leave: null` has no good way home in the evening; that needs words of its own.
- **On the ticket:** with "D-Ticket only" the tables already hold only those trips; not tested here.
