# The pattern file

One file holds the timetable of a country or region for all four kinds of day, with and without the ticket. This page is enough to write a reader. The reference is `code_patterns` in `engine/pattern_file.h`, about 150 lines that both write and read.

## The idea

Many trips differ only in when they start. A **pattern** is a chain of rides that such trips share: same stations, same ride and dwell seconds, same rules for getting on and off, same ticket, same kind of vehicle. A **trip** is then a pattern, a start second and the kinds of day it runs on. Germany's 63 million rides on four kinds of day become 4.7 million pattern rides and 1.26 million trips.

Patterns resemble each other too. The file therefore says "goes on like that earlier ride" wherever it can and writes down only what differs.

## The container

The file is a container `GTTDATA1` (`prep/README.md`): a header, a directory, and streams compressed with deflate, which every browser unpacks by itself. The header holds the number of stations, trips (`trip_count`) and pattern rides (`hop_count`). The number of patterns is the length of the stream `pattern_mode`. `dates` holds eight 32-bit numbers: service date and fill date of weekday, Friday, Saturday, Sunday.

All other streams are bytes. **Number** means: 7 bits in each byte, lowest first, high bit set when more bytes follow. **Folded** means: 0, −1, 1, −2, 2 … written as 0, 1, 2, 3, 4 …

## Reading

Read pattern after pattern; for each one its head, its rides, its trips.

**Head.** `pattern_first_station`: Number, folded, difference to the first station of the pattern before (0 at first). `pattern_mode`: 0 bus, tram and others, 1 underground and suburban rail, 2 train.

**Rides.** Keep the *model*: an earlier ride from the present station that this one is expected to equal. For the first ride it is the first ride of the pattern before, if that began at the same station; else there is none.

1. If there is a model and no count is known, read `same_rides`, a Number *n*. 0: all rides to the end of the pattern equal their models. Otherwise the next *n* − 1 rides do, and the one after them does not. After a ride that differs, the count is unknown again.
2. A ride equal to its model takes over next station, seconds, rules and "last ride of the pattern".
3. Any other ride has a byte in `ride_change`:
   - bits 0–2, the next station. 0: the expected one (the model's; without a model, the first *follower* of this station). 1–6: the first to sixth follower, not counting the expected one. 7: `new_station`, Number, folded, difference to the present station.
   - bit 3: the ride seconds are not the expected ones. Expected are the model's if bits 0–2 are 0 and there is a model; else those of the last ride on this leg; else those of the last ride on the leg the other way round; else there are none (counts as 0). If there are some and they are whole minutes, read `ride_minutes_more`: folded minutes to add, or 255. Otherwise read `ride_minutes`: minutes, or 255. After 255 the seconds are a Number in `ride_seconds`.
   - bit 4: the dwell before the ride is not the model's (without a model, or on the first ride: not 0). `dwell_minutes`: minutes, or 255 and then a Number in `dwell_seconds`.
   - bit 5: the marks are not the model's (without a model: not 7). `ride_marks`: 1 may board where the ride begins, 2 may alight where it ends, 4 the ticket covers it.
   - bit 6: "last ride" is not as in the model (without a model: this is the last ride).
4. After a ride of step 3, update the followers, a list of up to six for each station: the next station moves to the front of the present station's list (if it is new and the list is full, the sixth drops out), and the present station goes to the end of the next station's list if it is not in it and there is room.
5. The next model. If this ride followed its model (step 2, or bits 0–2 were 0 with a model) and the model was not its pattern's last ride: the ride after the model. Otherwise the ride after the last one with the same previous, present and next station, or else after the last one with the same present and next station, if that one had a next. "Previous station" is the number of stations on a first ride.

"The last ride with …" is looked up in two tables of 2^20 entries by the function `situation`. An entry is simply overwritten when two situations meet in it, so a reader has to use the same function and the same comparisons as the reference.

**Trips.** `pattern_trips`: Number, the trips of the pattern minus one. For each trip `trip_kinds`: 1 weekday, 2 Friday, 4 Saturday, 8 Sunday, added up. Start of the first trip: `first_hour` and `first_minute`, or 255 and the seconds as a Number in `trip_seconds`. For every other trip `trip_step`, the time since the trip before it:

| Byte | Step |
|---|---|
| 0 | the step that followed exactly one hour ago; without a trip there, the last step; without that, an hour |
| 1 | the last step |
| 2 | the last step that was different from it |
| 3 | seconds, a Number in `trip_seconds` |
| 4 and more | that many minutes, less 4 |

The start is when the first ride departs. Starts are below 2^19 seconds. Trips past midnight belong to the day they start on.

## Special cases

- A trip that goes on from another station than it arrived at has a ride of 0 seconds in between, without boarding or alighting.
- Equal trips on the same day stand side by side.

## Joined trips across borders

The file of a link or group of countries is a pattern file of the joined trips with more streams. `prep/package_patterns.py` lists them: the stations as (country, number), the trips of other files that the joined ones replace, and rides abroad that the ticket does not cover. Each country's own file stays as it is, so each keeps its own licence.

## In the engine's memory

`engine/patterns.h` keeps 4 bytes for a pattern ride (step to the next station's number, and the number of a combination of seconds, dwell and marks), 4 bytes for a trip and 20 for a pattern. The search reads this directly; no list of single rides is ever written. Why that gives the same results stands at the top of that file.

Number the stations along the map (`mapOrder` in `web/patterns.js`, `map_order` in `prep/patterns.py`): neighbours then lie together in memory and nearly every step fits into 2 bytes.
