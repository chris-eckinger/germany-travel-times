// Trial "daylight": when the sun sets at a point, and until when one has to leave to be there before.
const TURN = Math.PI / 180;

// Moments of sunrise and sunset around noon of a day (year, month 1-12, day) at a point: { up, down } as Date, or "light" or "dark" where the sun does not cross the horizon that day.
// The usual low-precision position of the sun, good to a minute or two; mountains hide it earlier.
export function sunAt(year, month, day, latitude, longitude) {
  const noon = Date.UTC(year, month - 1, day, 12) - longitude / 360 * 86400000; let down = noon, up = noon;
  for (const side of [1, -1]) {
    let moment = noon;
    for (let round = 0; round < 3; round++) {                             // the sun moves a little until it sets
      const days = (moment - Date.UTC(2000, 0, 1, 12)) / 86400000, mean = (280.46 + 0.9856474 * days) * TURN, anomaly = (357.528 + 0.9856003 * days) * TURN;
      const along = mean + (1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * TURN, tilt = 23.439 * TURN, rising = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)), height = Math.asin(Math.sin(tilt) * Math.sin(along));
      const early = Math.atan2(Math.sin(mean - rising), Math.cos(mean - rising));      // how far the sun is ahead of the clock
      const half = (Math.sin(-0.833 * TURN) - Math.sin(latitude * TURN) * Math.sin(height)) / (Math.cos(latitude * TURN) * Math.cos(height));
      if (half > 1) return "dark"; if (half < -1) return "light";
      moment = noon - early / (2 * Math.PI) * 86400000 + side * Math.acos(half) / (2 * Math.PI) * 86400000;
    }
    if (side > 0) down = moment; else up = moment;
  }
  return { up: new Date(up), down: new Date(down) };
}
// The clock time of a moment in a time zone, in seconds of the day.
export function secondsIn(moment, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(moment).map(({ type, value }) => [type, +value])); return 3600 * parts.hour + 60 * parts.minute;
}
// trips: as in overnight.js. The last trip that is there by a second of the day: { leave, arrive } in seconds of the day, or null.
export function lastThereBy(trips, end) {
  let last = null; for (let at = 0; at < trips.length; at += 5) if (trips[at + 4] <= end && (!last || trips[at + 3] > last.leave)) last = { leave: trips[at + 3], arrive: trips[at + 4] };
  return last;
}
