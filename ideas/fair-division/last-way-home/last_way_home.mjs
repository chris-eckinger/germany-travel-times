// The last good way home from one meeting place to each person of a group, to the minute, from the real departures.
//
// lastWayHome(engine, room, tables, place, homes, options) -> [{ name, leave, minutes, allNight, nextHome }], in the order of homes
//   engine   the exports of the page's engine (engine/engine.c), with stations and change times set
//   room     { stations, seconds }: two blocks of the engine's memory for the place's access list, 4 bytes per entry each
//   tables   { yesterday, today, tomorrow }: the numbers of the loaded tables of the chosen kind of day, as given to choose_days
//   place    { stations, seconds }: the stations the tapped tile walks to, and the walking seconds
//   homes    [{ name, stations, seconds, walk, usual }]: the same for each home; walk = seconds on foot all the way (NEVER if too far);
//            usual = the usual minutes of this way home, from the page's average
// Times in the answer are minutes after 0:00 of the chosen day: 1457 is 0:17 in the night after it.
//   leave     when to leave the meeting place at the latest; null: no good way home in the evening
//   minutes   how long that way home takes
//   allNight  true: a good way home still leaves within an hour and a half of the end of the look (4:00); show "all night"
//   nextHome  when one gets home after missing it by a minute; null: not within the look
//
// Why two searches: from a place, the engine counts every departure after 24:00 as leaving at 24:00. So the second search takes
// the next day as today. It needs no further table: what the table of the day after next would add leaves too late to matter.
// Afterwards choose_days stands at the given days again, but the results of the last search are gone.
export const NEVER = 0x3fffffff;
export const RULE = { extraMinutes: 30, longestGap: 90, from: 20 * 60, until: 28 * 60 };      // chosen, not measured
const DAY = 24 * 60;

function minutesHome(engine, place, homes, from, before, into, shift) {
  homes.forEach((home, number) => {
    for (let minute = from; minute < before; minute++) {
      const leave = minute * 60; let best = home.walk;
      for (let entry = 0; entry < home.stations.length; entry++) {
        const arrival = engine.earliest_arrival(home.stations[entry], leave);
        if (arrival < NEVER && arrival + home.seconds[entry] - leave < best) best = arrival + home.seconds[entry] - leave;
      }
      into[number][minute + shift] = best / 60;
    }
  });
}

// The rule alone: travel[minute] = minutes home when leaving at that minute. Exported for the test.
export function lastGood(travel, usual, rule = RULE) {
  const limit = usual + rule.extraMinutes; let last = null;
  for (let minute = rule.from; minute < rule.until; minute++) {
    if (travel[minute] <= limit) last = minute;
    else if (minute - (last ?? rule.from) > rule.longestGap) break;
  }
  if (last === null) return { leave: null, minutes: null, allNight: false, nextHome: null };
  const next = last + 1 < rule.until && travel[last + 1] < DAY ? Math.round(last + 1 + travel[last + 1]) : null;
  return { leave: last, minutes: Math.round(travel[last]), allNight: last >= rule.until - rule.longestGap, nextHome: next };
}

export function lastWayHome(engine, room, tables, place, homes, rule = RULE) {
  const travel = homes.map(() => new Float64Array(rule.until).fill(Infinity));
  const search = (yesterday, today, tomorrow) => {
    if (engine.choose_days(yesterday, today, tomorrow) !== 0) throw new Error("choose_days");
    new Int32Array(engine.memory.buffer, room.stations, place.stations.length).set(place.stations);
    new Int32Array(engine.memory.buffer, room.seconds, place.seconds.length).set(place.seconds);
    if (engine.scan(1, place.stations.length, room.stations, room.seconds, 1) < 0) throw new Error("scan");
  };
  search(tables.yesterday, tables.today, tables.tomorrow);
  minutesHome(engine, place, homes, rule.from, DAY, travel, 0);
  search(tables.today, tables.tomorrow, tables.tomorrow);
  minutesHome(engine, place, homes, 0, rule.until - DAY, travel, DAY);
  engine.choose_days(tables.yesterday, tables.today, tables.tomorrow);
  return homes.map((home, number) => ({ name: home.name, ...lastGood(travel[number], home.usual, rule), travel: travel[number] }));
}
