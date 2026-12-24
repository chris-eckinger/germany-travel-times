# Trials for the card of a tapped spot

`card-trials.patch` holds the last two, "Who shares the ride?" and "When should the meeting end?", against `claude/equal-countries-ui`, commit c44c3b41. Of the first three, "week" and "back" are in that branch for everyone, and "ticket" is out. Each is a trial of its own, off by default, with a sentence in `web/settings.js` and an example for "Show me" in `web/trialguide.js`. The two together: `#trials=1&share=on&end=on`.

New in the patch since 7eed0417:

- **It works on the page of today.** That page dropped a function the two buttons asked for, so they stayed hidden.
- **"There by 14:00" and "End at 13:50" go by the clock of the meeting place.** Before, both were Central European Time, an hour off in London. Tried with places in Paris and Bruxelles and a meeting in London. "Week" and "back" follow the same rule in that branch already.
- Both count towards the two trials that fit on the card.
- Some tiles around Paris and Lyon never answered the card (see `trials/arrive-by/README.md`).

This patch and `trials/arrive-by/arrive-by.patch` touch some of the same lines, so whichever comes second needs `git apply --3way` and a few lines merged by hand: both entries of `CARD_TRIALS`, of the trials and of the examples stay; the fix for the tiles around Paris and Lyon is in both and is needed once.

**When it is taken in, the page has to be packed anew:** "Who shares the ride?" reads small new files, `trainstops*.json`, which `prototype/trains_per_station.py` writes beside `trainstations*.json`. Without them it says "Could not be loaded." The file of the additional set stays a file of its own, like the others of that set.

What they share: `web/aside.js` searches another day or the other way round for the tapped spot only. It starts when the map is finished and stops when the map needs something.

## 1. Week at a glance: `#trials=1&week=on`

One row per kind of day, one field per hour, in the colours of the map; a tap on a field tells its time. Idea: `ideas/medical-imaging.md`, 5zf. Drawn by `web/week.js`, checked by `checks/site/week_check.js`.

Seconds after the card opened until each row stood (Chromium, 4 cores, no slow line). The day on the map is there at once:

| Three countries | Friday | Saturday | Sunday |
|---|---|---|---|
| Laptop size, 1 place | 2.2 to 3.0 | 3.2 to 4.7 | 4.7 to 6.4 |
| Laptop size, 3 places | 4.9 to 7.3 | 8.1 to 11.7 | 12.0 to 16.8 |
| Phone size, 1 place | 2.2 to 3.1 | 3.8 to 5.2 | 5.6 to 7.5 |
| Phone size, 3 places | 5.6 to 7.9 | 10.0 to 13.5 | 14.8 to 20.0 |

- Sweden, Denmark, Germany: 864 hours of the other days, all the same as on the map after a change to that day.
- Meanwhile the line below says for example "Working out Friday, place 2 of 3 …".
- An earlier run with places in three countries, "to the places", took 38 s, with D-Ticket 33 s.
- Loaded for the other days: 2.4 MB for a first spot, 5.7 MB more for one in another part of the country. On mobile data, where the browser tells, the other days wait for a button.

## 2. And the way back?: `#trials=1&back=on`

A button on the card, and in its place the answer: "Back: 1 h 00, about the same · last trip 23:52". Rule of the last trip: `ideas/living-navigation.md`, 27. `web/wayback.js`, checked by `checks/site/way_back_check.js`.

- Same day, same ticket, the other way round. "About the same" is up to 5 minutes, up to 2 on trips under half an hour.
- The last trip is named when the way back takes up to 3 hours. The rule was tried for up to 2; the 3 is a choice.
- Friday to Sunday, "to the places" on the map: the search does not hold the night that follows. If one still gets back before 4:00, the line says "last trip after midnight".
- Several places: the one where it is over first. With a long name the answer takes two lines.
- Answer after 0.1 to 4.1 s with one place, 0.4 to 10 s with two.
- The minutes are the same as on the map after a change of the direction (5 spots). The trips behind the last trip give the page's hourly minutes again, at most 0.6 minutes apart (10 cases of 24 hours).

## 3. Is the D-Ticket enough?: `#trials=1&ticket=on`

One line on the card. Idea and figures: `ideas/earth-weather.md`, 14. `web/ticketline.js`, checked by `checks/site/ticket_line_check.js`.

| The map shows | Example from Frankfurt | The line |
|---|---|---|
| All connections | Darmstadt | "The D-Ticket is enough: 2 min longer" |
| All connections | Erfurt | "With the D-Ticket only: 3 h 46 longer" |
| D-Ticket only | Erfurt | "With all trains 3 h 46 quicker" |
| All connections | Strasbourg | "With the D-Ticket only in Germany: 1 h 58 longer" |

- "Enough" is up to 5 minutes longer, up to 2 on trips under half an hour.
- Abroad the switch "D-Ticket only" counts all public transport. So with one end abroad the line speaks of Germany only, and with both ends abroad there is none.
- A trip between two places in Germany that runs through another country is not told apart.
- The minutes are the difference of the two maps (6 spots, both tickets, both sizes). The line stood after at most 3.0 s with one place; several places were not timed.
- On mobile data, where the browser tells, it waits for a button; 2.1 s after the press in one try.

## 4. Who shares the ride?: `#trials=1&share=on`

A button on the card, then a sentence for one hour, and two arrows for another hour. Ideas: `ideas/living-navigation.md`, 19, and `ideas/fair-division.md`, 37. `web/share.js`.

| Friends from | Meet in | The page says |
|---|---|---|
| Köln, Stuttgart, Freiburg | Berlin, 14:00 | "All 3 of you can share the last 3 h 59, from Frankfurt (Main) Hbf, if Stuttgart leaves 2 min earlier." |
| Regensburg, Passau, Hamburg, Rostock | Berlin, 14:00 | "Two of you (Regensburg and Passau) share the last 3 h 24, from Ingolstadt Hbf." |
| Köln, Nürnberg, Stuttgart | Hamburg, 14:00 | "All 3 of you share the last 1 h 22, from Hannover Hbf." |

- **How:** at each large station it takes the last ride that still arrives in time, and looks who can catch it. Whoever sits in that train already needs no time to change. Only train stations with 20 trains a weekday or more count, at most 400 on the way.
- "Share" costs nobody more than a minute. A second sentence offers a common way for all, if nobody loses more than 30 minutes.
- "Way back" is the same with the map set to "to the places".
- **Compared with the draft's own program:** the first example is the same, to the minute. The third the draft did not find, because it wanted everybody at the station 5 minutes early, also those who sit in the train. The three trips were looked at one by one: Köln arrives in Hannover at 12:28, Nürnberg and Stuttgart at 12:32, the train leaves at 12:36.
- Where several stations are nearly as good for sharing (up to 15 minutes less together), it names the one with the most trains: Frankfurt Hbf, not a stop of the S-Bahn before it.
- Checked: the rule on made-up trips (`checks/site/share_rule_check.mjs`); in the browser a sentence for 8 hours each in Germany, Sweden and Denmark, both sizes (`checks/site/share_page_check.js`). The browser check looks at the form of the sentence, not at whether the trips are right. Also tried once each: friends from the Netherlands, Belgium and Germany to Frankfurt, and within France.
- Answer 3 to 11 s after the press, one more search included; the slowest while another check ran beside it.
- The minutes run to the door of the meeting place, so the last walk is in them.
- Not known: seats, tickets tied to one train, and whether two people really sit in the same carriage.

### What is in `trainstops*.json`, and from which timetables

Only numbers: for every train station in `trainstations*.json`, which stations file it is in and its place in that file. No names, times or trips. The files are split by the same rule, and by the same lines of the program, as `trainstations*.json`, which is on the page already:

| File | Stations | From | Licence |
|---|---|---|---|
| `trainstops.json` | 21,140 | Germany and the 19 countries named below | none that asks for the same licence |
| `trainstops-france.json` | 3,349 | France, transport.data.gouv.fr | ODbL 1.0 |
| `trainstops-slovenia.json` | 266 | Slovenia, DUJPP (IJPP) | CC BY-SA 4.0 |
| `trainstops-set-paris-lyon.json` | 471 | Île-de-France Mobilités and SYTRAL Mobilités | Licence Mobilités |

- The 19: Luxembourg, Netherlands, Denmark, Belgium, Czechia, Slovakia, Ireland, Finland, Estonia, Latvia, Lithuania, Sweden, Norway, Cyprus, Iceland, South Tyrol and Trentino, Great Britain, Spain, Romania. Publisher and licence of each: `countries.json` of the page.
- Compared row by row on 24 December 2026 with the page's packed stations files: all 25,226 rows lead to the station of the same name and latitude, and no stations file is used by two of the four.
- They meet only in the visitor's browser. If the file of France, Slovenia or the set is missing, its stations are left out.
- The program puts a country in a file of its own when its licence in `countries.json` contains SA, share alike, ODbL or Mobilités. A new licence of that kind under another name has to be added there (`STAYS_APART` in `prototype/trains_per_station.py`).

## 5. When should the meeting end?: `#trials=1&end=on`

A button on the card, then for example "End at 13:45 rather than 14:00: the way home is 34 min shorter." Idea: `ideas/medical-imaging.md`, 5i. `web/meetingend.js`, checked by `checks/site/meeting_end_check.js`.

- **Quick now:** the draft needed about 1.5 minutes for one place. The page reads all departures from the trips it has anyway: 2.7 to 8.6 s after the press with one to three places (up to 16 s while another check ran beside it), and nothing noticeable for another hour.
- It tries every 5 minutes within half an hour before and after. 5 minutes for saying goodbye are counted in.
- Waiting for the train counts as time on the way home, as in the draft. If people like to stay, ending on the hour costs nothing.
- Checked for 15 end times at both sizes against a slow sum over the same trips (Göttingen, Nordstemmen, Maastricht).
- The best minute is also the one with the least reserve before a late train.

For 4: whoever lives within 2 km of the spot is left out. For 5: walking home all the way counts, if it is quicker.

Not shown, all five: with more than 6 places, while comparing, for "Longest trip" and "Fairness".

Not tested: a real phone, Firefox, Safari, a slow line.
