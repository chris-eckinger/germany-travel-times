// How many hours a day out leaves at the chosen spot. trips: the quickest trips of the day in one direction, five numbers each (tileworker.js, endWalks): the seconds of the day from and to which it is
// the quickest, its walk, when it sets out and when it arrives. The other direction is taken to run alike, which timetables mostly do. checks/site/day_out_check.js compares with the real ways back.
const HOUR = 3600, FROM = 8, BY = 22, LONG = 6, SHORT = 4.5;      // out from 8:00 on, home by 22:00

// The hours left there: there with the first trip, back as late as the last trip that is home in time. ahead: how many hours the clock at home is ahead of the trips.
export function hoursThere(trips, onFoot, ahead = 0) {
  const first = (FROM - ahead) * HOUR, last = (BY - ahead) * HOUR; let there = first + onFoot, back = last - onFoot;
  for (let at = 0; at < trips.length; at += 5) { const leave = trips[at + 3], arrive = trips[at + 4]; if (leave >= first && arrive < there) there = arrive; if (arrive <= last && leave > back) back = leave; }
  return (back - there) / HOUR;
}
export function dayOutWords(hours) {
  const about = Math.floor(hours + 0.25) + " h there";
  return hours >= LONG ? "Day out: about " + about : hours >= SHORT ? "Long day out: only about " + about : "Better stay the night";
}
