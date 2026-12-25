// The card of a chosen spot. In short: the time, one bar for each place, fairness. Behind "More" the four parts of one round trip, always open and the same for any
// number of places: the way here, the time here, the way back, other days. The single trips come from one search from the spot (spottrips.js), the other days from listweek.js.
// page: what main.js hands over (storyParts); it is asked anew at every drawing.
import { colourOf, minutesOfTile, minutesText, NO_CONNECTION_COLOUR } from "./combine-730e60c2b0.js?v=730e60c2b0";
import { shortStretch, tripsThatCount } from "./cardtimes-730e60c2b0.js?v=730e60c2b0";
import { goodHours, hoursAreClear } from "./day_hours-730e60c2b0.js?v=730e60c2b0";
import { fairnessOf } from "./fairness-730e60c2b0.js?v=730e60c2b0";
import { bestEnd } from "./meetingend-730e60c2b0.js?v=730e60c2b0";
import { settings, KINDS_OF_DAY } from "./settings-730e60c2b0.js?v=730e60c2b0";
import { earliestArrival, HOME_BY, latestDeparture, LEAVES_FROM } from "./together-730e60c2b0.js?v=730e60c2b0";
import { clockText, isSaferAlone, lastTripOf, leavesInTheEvening, rhythmOf, tightnessOf } from "./trips-730e60c2b0.js?v=730e60c2b0";
import { START_HOURS } from "./when-730e60c2b0.js?v=730e60c2b0";
import { escapeText, writeHtml } from "./words-730e60c2b0.js?v=730e60c2b0";

const HOUR = 3600, DAY = 24 * HOUR, HOURS = 24, MORNING = 29 * HOUR, NONE = settings.noConnectionMinutes, WALK_INSTEAD_MINUTES = 60, WORTH_SECONDS = 300;
const MOST_ROWS = 6, SHORT_STAY = HOUR, GOOD_STAY = 3 * HOUR;       // a day out needs an hour there; if some places are too far for that, the others get at least three
const SHORT_DAY = { weekday: "Mon–Thu", friday: "Fri", saturday: "Sat", sunday: "Sun" }, COMING = "…", NOT_LOADED = "could not be loaded";
const DAY_SHARES = Float64Array.from({ length: HOURS }, (_, hour) => (START_HOURS.includes(hour) ? 1 / START_HOURS.length : 0));
const TWO_LINES = new Set(["With timetable", "Last trip", "Shared ride"]);      // the room of two lines from the start: nothing slides when the answer comes
const known = (minutes) => (minutes >= NONE ? NaN : minutes), clock = (hour) => (hour % HOURS) + ":00";
const firm = (text) => text.replace(/(\d) (h|min)\b/g, "$1\u00a0$2").replace(/\bh (\d\d)\b/g, "h\u00a0$1").replace(/ → /g, "\u00a0→\u00a0");
const time = (seconds) => minutesText(seconds / 60), named = (names) => (names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0] || "");
const halves = (seconds) => { const all = Math.floor(seconds / 1800); return Math.floor(all / 2) + " h" + (all % 2 ? " 30" : ""); };
const pairs = (flat) => { const all = []; for (let at = 0; at < flat.length; at += 2) all.push([flat[at], flat[at + 1]]); return all; };
const lengthOf = ([leaves, arrives]) => Math.floor(arrives / 60) * 60 - Math.floor(leaves / 60) * 60;

// The mean minutes in each hour of leaving, from the trips themselves: the next one that arrives first, or walking all the way.
export function hoursOfTrips({ trips, directWalk }) {
  const all = pairs(trips), sums = new Float64Array(HOURS); let at = 0;
  for (let second = 30; second < DAY; second += 60) { while (at < all.length && all[at][0] < second) at++; sums[Math.floor(second / HOUR)] += Math.min(at < all.length ? all[at][1] - second : DAY, directWalk, DAY); }
  return sums.map((sum) => sum / 3600);
}
// The places that fit into one day with a common stay. windows: [{ arrives, leaves }]. All if they have an hour together, else as many as have three.
export function commonStay(windows) {
  const stayOf = (some) => Math.min(...some.map(({ leaves }) => leaves)) - Math.max(...some.map(({ arrives }) => arrives));
  let left = windows; if (left.length && stayOf(left) >= SHORT_STAY) return { fitting: left, seconds: stayOf(left) };
  while (left.length) {
    if (stayOf(left) >= GOOD_STAY) return { fitting: left, seconds: stayOf(left) };
    const late = left.reduce((one, other) => (other.arrives > one.arrives ? other : one)), early = left.reduce((one, other) => (other.leaves < one.leaves ? other : one)), withoutLate = left.filter((one) => one !== late), withoutEarly = left.filter((one) => one !== early);
    left = !withoutLate.length || stayOf(withoutLate) >= stayOf(withoutEarly) ? withoutLate : withoutEarly;
  }
  return { fitting: [], seconds: 0 };
}

export function createStory(page) {
  const { element, state } = page, card = element("selectionCard"), make = (tag, className = "") => { const one = document.createElement(tag); if (className) one.className = className; return one; };
  const row = make("div", "nd-duo"), box = make("div", "nd-story"), foot = make("div", "nd-cardFoot"), mini = make("div", "nd-mini"), load = make("button", "nd-load");
  const parts = {}; for (const key of ["go", "stay", "back", "days"]) box.append(parts[key] = make("section", "nd-part"));
  const stayText = make("div"), ask = make("div", "nd-ask"), end = make("div", "nd-end2"), earlier = make("button"), endHour = make("b"), later = make("button"), endText = make("p");
  for (const [one, sign, words, by] of [[earlier, "‹", "An hour earlier", -1], [later, "›", "An hour later", 1]]) { one.type = "button"; one.textContent = sign; one.setAttribute("aria-label", words); one.onclick = () => { heading = { mark: heading.mark, hour: (heading.hour + by + HOURS) % HOURS, isOwn: true }; draw(); }; }
  const endName = make("span"); endName.textContent = "Heading back at"; endText.setAttribute("role", "status"); end.append(endName, earlier, endHour, later); ask.append(end, endText); parts.stay.append(stayText, ask);
  load.type = "button"; load.textContent = "Load the rest (mobile data)"; load.onclick = () => { page.regionMap().spotTrips.allow(); isAllowed = page.tile(); page.again(); }; box.prepend(load);
  element("selectionValues").after(row); row.append(element("addPlaceButton"), element("moreButton")); row.after(box, foot); foot.append(element("markButton"), element("textButton"), element("textBox")); card.querySelector(".selectionHead").before(mini);
  let heading = { mark: "", hour: 14, isOwn: false }, isAllowed = -1, drawnFor = "", shortHtml = "", shared = { mark: "", text: "" };
  const stops = new Map();                             // station number -> its name, "" while it is asked for
  const stopName = (station) => { if (!stops.has(station)) { stops.set(station, ""); Promise.resolve(page.stopName(station)).then((name) => { stops.set(station, name ? page.shortNameOf(name) || name : "?"); page.again(); }).catch(() => {}); } return stops.get(station); };

  // ---- What all parts need
  function look() {
    const tile = page.tile(), map = page.regionMap(), jobs = page.jobs(tile), shares = page.shares(), isFrom = state.direction === "from", isArriving = page.isArriving(), here = page.shiftAt(tile);
    const hours = [...shares.keys()].filter((hour) => shares[hour] > 0), stretch = shortStretch(hours), isHourly = Boolean(stretch), isLikeTomorrow = state.kindOfDay === "weekday";
    const people = jobs.map((job) => ({ job, key: page.keyOf(job), name: page.shortNameOf(page.nameOf(job)) || page.nameOf(job), weight: job.weight, shift: page.shiftAt(job.tile), isHere: job.tile === tile, hours: map.hoursAt(page.keyOf(job), tile) }));
    for (const one of people) one.minutes = one.hours ? known(minutesOfTile(one.hours, 0, shares)) : null;
    const count = people.length, all = people.reduce((sum, { weight }) => sum + weight, 0), isLongest = page.isLongest() && count > 1;
    // One number from those of all places; none where one of them has none.
    const across = (values) => (values.some((value) => value !== value) ? NaN : isLongest ? Math.max(...values) : values.reduce((sum, value, at) => sum + people[at].weight * value, 0) / all);
    const acrossHours = (each) => Float64Array.from({ length: HOURS }, (_, hour) => across(each.map((own) => known(own[hour]))));
    const meanOf = (own, by) => known(minutesOfTile(own, 0, by));
    return { tile, map, jobs, shares, isFrom, isArriving, here, hours, stretch, isHourly, isLikeTomorrow, people, count, isLongest, across, acrossHours, meanOf, value: page.valueAt(tile), dayShares: isHourly || isArriving ? DAY_SHARES : shares };
  }
  // The trip of a place that counts for the chosen hour. From the search of the spot what leaves after midnight is always one trip at 24:00, so it is read the "from" way.
  function chosenTrip(now, one, trips, isJoined) {
    if (one.isHere) return { isHere: true };
    return trips && now.stretch ? tripsThatCount(trips, now.stretch, { isArriving: now.isArriving, isFrom: isJoined || now.isFrom, isLikeTomorrow: now.isLikeTomorrow }) : null;
  }
  const ends = (now, one, isBack) => (now.isFrom === !isBack ? [one.shift, now.here] : [now.here, one.shift]);      // how far the clocks at the start and at the end of a trip are ahead of the page's
  const tripText = ([leaves, arrives], [start, stop], isShort) => clockText(leaves, start) + " → " + clockText(arrives, stop) + (!isShort && leaves + start * HOUR < DAY && arrives + stop * HOUR >= MORNING ? " next day" : "");

  // ---- The short card
  const bar = (share, colour) => "<span class=\"eachBar\"><i style=\"width:" + Math.max(2, 100 * share).toFixed(0) + "%;background:" + colour + "\"></i></span>";
  function rowsOf(now) {
    const { people, count, isHourly } = now, isMany = count > page.mostNamed(), isReady = people.every(({ minutes }) => minutes !== null), rowCount = isMany ? 8 : count; if (count < 2) return "";
    if (!isReady) return "<span class=\"eachTime isComing\" aria-hidden=\"true\">" + "<span class=\"eachName\">&nbsp;</span> <span class=\"eachBar\"></span> <span class=\"eachMinutes\">&nbsp;</span>".repeat(rowCount) + "</span>";
    const rows = people.map((one) => {
      if (!isHourly) return { one, length: one.minutes, text: minutesText(one.minutes) };
      const found = chosenTrip(now, one, one.isHere ? null : isMany ? now.map.spotTrips.tripsOf(one.key, "there") || now.map.tripsAt(one.key, now.tile) : now.map.tripsAt(one.key, now.tile), isMany && Boolean(now.map.spotTrips.tripsOf(one.key, "there")));
      if (!found) return { one, length: one.minutes, text: COMING }; if (found.isHere) return { one, length: 0, text: "here" };
      if (found.onFoot) return { one, length: found.onFoot / 60, text: minutesText(found.onFoot / 60) + " on foot" }; if (found.isNone) return { one, length: NaN, text: "no trip" };
      return { one, length: lengthOf(found.trip) / 60, text: tripText(found.trip, ends(now, one)) };
    });
    const order = (row) => (row.one.minutes === row.one.minutes ? row.one.minutes : Infinity); rows.sort((first, second) => order(second) - order(first) || 0);
    const shown = isMany ? [...rows.slice(-3).reverse(), ...rows.slice(0, 3).reverse()] : rows, most = Math.max(1, ...rows.map(({ length }) => length || 0));
    const html = shown.map(({ one, length, text }) => "<span class=\"eachName\" translate=\"no\">" + escapeText(one.name) + (one.weight !== 1 ? " × " + one.weight : "") + "</span> " + (length === length ? bar(length / most, colourOf(length)) : bar(1, NO_CONNECTION_COLOUR)) + " <span class=\"eachMinutes\">" + firm(text) + "</span>");
    if (isMany) { html.splice(3, 0, "<span class=\"nd-nf\">farthest</span>"); html.unshift("<span class=\"nd-nf\">nearest</span>"); }
    return "<span class=\"eachTime" + (isHourly ? " isClock" : "") + "\">" + html.join(" ") + "</span>";
  }
  const dayWords = ([leaves, arrives], [start, stop]) => (leaves + start * HOUR < 0 ? ", leaving the day before" : arrives + stop * HOUR >= DAY ? " next day" : "");
  function short() {
    const now = look(), { people, count, value, isHourly } = now, lines = []; if (!count || !(value > 0)) return "";
    if (count === 1 && !people[0].isHere) {
      const wait = isHourly ? NaN : page.waitAt(now.tile), found = isHourly ? chosenTrip(now, people[0], now.map.tripsAt(people[0].key, now.tile), false) : null;
      if (wait >= 0.5) lines.push(minutesText(wait) + " waiting"); if (isHourly) lines.push("<span class=\"nd-only1\">" + (!found ? COMING : found.onFoot ? firm(minutesText(found.onFoot / 60)) + " on foot" : found.isNone ? "no trip then" : firm(tripText(found.trip, ends(now, people[0]), true)) + dayWords(found.trip, ends(now, people[0]))) + "</span>");
    }
    const rows = rowsOf(now); if (rows) lines.push(rows);
    if (count > 1) { const isReady = people.every(({ minutes }) => minutes !== null), fairness = isReady ? fairnessOf(people.map(({ minutes }) => minutes), people.map(({ weight }) => weight)) : NaN; lines.push(fairness === fairness ? "Fairness <b>" + Math.round(fairness) + "%</b>" : isReady ? "No fairness: not every place is within 24 h" : "&nbsp;"); }
    return lines.join("<br>");
  }

  // ---- The pieces of the four parts
  const head = (name, value, hint = "") => "<div class=\"nd-partHead\"><h3>" + name + "</h3><b>" + firm(value) + "</b>" + (hint === null ? "" : "<em>" + firm(hint) + "</em>") + "</div>";
  const list = (rows) => (rows.length ? "<dl class=\"nd-facts\">" + rows.map(([name, text]) => "<dt>" + name + "</dt><dd" + (TWO_LINES.has(name) ? " class=\"isTwo\"" : "") + ">" + firm(escapeText(text)) + "</dd>").join("") + "</dl>" : "");
  const axis = "<div class=\"nd-axis\" aria-hidden=\"true\"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 h</span></div>";
  function bars(own, chosen, shift, what) {
    if (!own) return "<div class=\"nd-bars isComing\"></div>" + axis;
    const local = Array.from(own, (_, hour) => ({ value: own[(hour - (shift || 0) + HOURS) % HOURS], isOn: chosen.includes((hour - (shift || 0) + HOURS) % HOURS) })), most = Math.max(...local.map(({ value }) => value || 0)), said = what + " " + local.map(({ value }, hour) => clock(hour) + ": " + minutesText(value)).join(", ") + ".";
    return "<div class=\"nd-bars\" role=\"img\" aria-label=\"" + said + "\">" + local.map(({ value, isOn }, hour) => "<i title=\"" + clock(hour) + " to " + clock(hour + 1) + ": " + minutesText(value) + "\"" + (isOn ? " class=\"isChosen\"" : "") + " style=\"height:" + (value === value ? Math.max(4, 100 * value / most) : 100).toFixed(0) + "%;background:" + (value === value ? colourOf(value) : NO_CONNECTION_COLOUR) + "\"></i>").join("") + "</div>" + axis;
  }
  // Bars on a line of 24 hours. rows: [{ from, until, text, name }] in seconds by the clock of the spot.
  const line = ({ from, until }) => { const left = Math.max(0, Math.min(100, from / DAY * 100)), right = Math.max(left, Math.min(100, until / DAY * 100)); return "<p>" + (right > left ? "<i style=\"left:" + left.toFixed(1) + "%;width:" + (right - left).toFixed(1) + "%\"></i>" : "") + "</p>"; };
  const stayLine = (span) => "<div class=\"nd-span\" aria-hidden=\"true\">" + (span ? line(span) : "<p></p>") + "</div>" + axis;
  const spanRows = (rows) => "<div class=\"nd-spans\">" + rows.map((one) => "<span translate=\"no\">" + escapeText(one.name) + "</span>" + line(one) + "<b>" + firm(one.text) + "</b>").join("") + "<span></span><div>" + axis + "</div><span></span></div>";
  function strip(sums) {
    if (!sums) return "<div class=\"nd-strip isComing\"><span><i>&nbsp;</i>&nbsp;</span></div>";
    return "<div class=\"nd-strip\">" + sums.filter(([, seconds]) => seconds >= 30).map(([name, seconds, colour]) => "<span style=\"flex:" + Math.round(seconds / 60) + " 1 50px\"><i class=\"" + colour + "\">" + firm(time(seconds)) + "</i>" + name + "</span>").join("") + "</div>";
  }
  const cell = (now, need, text) => (text !== null ? text : now.map.spotTrips.stateOf(need) === "failed" ? NOT_LOADED : COMING);
  function goodText(now, own, trips) {
    if (!own) return null; const isUsual = DAY_SHARES.map(Boolean), shifted = Array.from(own, (_, hour) => own[(hour - (startShift(now) || 0) + HOURS) % HOURS]), found = goodHours(shifted, isUsual);
    return hoursAreClear(shifted, isUsual, found, trips) ? clock(found.from) + " to " + clock(found.from + found.length) : "";
  }
  const startShift = (now, isBack = false) => { const shifts = new Set(now.people.map((one) => ends(now, one, isBack)[now.isArriving && !isBack ? 1 : 0])); return shifts.size === 1 ? [...shifts][0] : 0; };
  const countTrips = (one, { trips, directWalk }) => pairs(trips).filter(([leaves, arrives]) => leaves >= 0 && leaves < DAY && arrives - leaves < directWalk);

  // The last trip of the day, by the rules of trips.js: of several places the one where it is over first. undefined: still coming; isUnsure: the rules name none, then latest is the last one before midnight.
  // With many places those of which nothing certain is known are passed over: "after that not all" stays true.
  function lastOf(now, need) {
    const isBack = need === "back", isMany = now.count > MOST_ROWS, each = now.people.filter((one) => !one.isHere).map((one) => ({ one, trips: now.map.spotTrips.tripsOf(one.key, need) })); if (each.some(({ trips }) => !trips)) return undefined;
    const far = each.filter(({ trips }) => Math.max(...hoursOfTrips(trips)) > WALK_INSTEAD_MINUTES).map(({ one, trips: { trips } }) => { const [start, stop] = ends(now, one, isBack), found = lastTripOf(trips, "from", now.isLikeTomorrow, start, stop); return { one, start, stop, found: found && (found.only || leavesInTheEvening(trips)) ? found : null, latest: pairs(trips).filter(([leaves]) => leaves >= 0 && leaves < DAY).at(-1) || null }; });
    const sure = far.filter(({ found }) => found); if (!sure.length || !isMany && sure.length < far.length) { const some = far.filter(({ latest }) => latest); return some.length && some.length === far.length ? { ...some.reduce((one, other) => (other.latest[0] < one.latest[0] ? other : one)), isUnsure: true, each: far } : null; }
    const ending = sure.filter(({ found }) => found.only || found.last); if (!ending.length) return { isOpen: true, each: far, text: sure.some(({ found }) => found.isLate) ? "after midnight too" : "all night" };
    const first = ending.reduce((one, other) => ((other.found.only || other.found.last)[0] < (one.found.only || one.found.last)[0] ? other : one)), trip = first.found.only || first.found.last;
    const careful = isMany ? null : now.map.spotTrips.tripsOf(first.one.key, isBack ? "carefulBack" : "carefulThere"), tight = careful ? tightnessOf(trip, careful.trips, "from", now.isLikeTomorrow, first.stop) : null, isSaferOnly = Boolean(tight && isSaferAlone(tight.safer, trip));
    return { ...first, ...(isSaferOnly ? { found: { ...first.found, slower: null } } : {}), trip: isSaferOnly ? tight.safer : trip, tight: isSaferOnly ? null : tight, each: far };      // named instead of a tight one a few minutes later: "later only slow ones" would not be true
  }
  function lastText(now, last, isBack) {
    if (last === undefined) return null; if (!last) return "none, on foot at any hour or no trip"; if (last.isUnsure) return tripText(last.latest, [last.start, last.stop]) + (now.count > 1 ? (now.isFrom === isBack ? " to " : " from ") + last.one.name : "") + ", the last before midnight"; if (last.isOpen) return last.text;
    const isMany = now.count > MOST_ROWS, isHome = now.isFrom === isBack, clocks = [last.start, last.stop], text = tripText(last.trip, clocks) + (now.count > 1 ? (isHome ? " to " : " from ") + last.one.name : "");
    if (isMany) return text + ". After that not " + (isHome ? "to all " + now.count : "all " + now.count + (now.isFrom ? " get here" : " get back here"));
    const only = last.found.only ? "Only this one: " : ""; if (last.tight) return only + text + ", with a tight change" + (last.tight.safer ? ". Safer: " + tripText(last.tight.safer, clocks) : "");
    return only + text + (last.found.slower ? ". Later only slow ones, the next " + tripText(last.found.slower, clocks) : "");
  }

  // ---- 1. The way here
  function rhythmText(found) {
    const leaving = found.map(([leaves]) => Math.floor(leaves / 60)), all = leaving.length, { count, period, kept, isWhole, others } = rhythmOf(leaving), two = (minute) => ":" + String(minute % 60).padStart(2, "0"); if (!all) return "none, on foot is quicker";
    if (!kept || count - others <= all / 2) return all < 4 ? "only " + all + " a day" : (all < 10 ? all : "about " + all) + " a day, at irregular times";
    if (period === 60) return kept.length > 4 ? "about every " + Math.round(14 * 60 / count) + " min" : (isWhole ? "" : "almost ") + "every hour at " + named(kept.map(two));
    return (isWhole ? "" : "almost ") + "every two hours: " + kept.map((minute) => minute + 360).map((minute) => Math.floor(minute / 60) + two(minute)).join(", ") + " and so on";
  }
  // Within the day of the timetable: the trips of the evening before and the morning after are those of the day itself.
  const ofTheDay = (trip) => { const by = DAY * Math.floor(trip[0] / DAY); return [trip[0] - by, trip[1] - by]; };
  // The trips whose rides are compared and taken apart: those of the chosen hour, else those that are there at 14:00 (or leave the spot then).
  function tripsMeant(now) {
    const stretch = now.stretch || { from: 13 * HOUR, until: 14 * HOUR };
    return now.people.map((one) => { const trips = now.map.spotTrips.tripsOf(one.key, "there"); if (!trips || one.isHere) return { one, found: one.isHere ? { onFoot: 0 } : null }; return { one, found: tripsThatCount(trips, stretch, { isArriving: now.stretch ? now.isArriving : now.isFrom, isFrom: true, isLikeTomorrow: now.isLikeTomorrow }) }; });
  }
  function spentOf(now) {
    if (now.map.spotTrips.stateOf("followed") !== "here") return null;
    const sums = now.people.map((one, at) => {
      if (one.isHere) return { before: 0, ride: 0, change: 0, walk: 0, longest: 0, changes: 0 };
      if (!now.isHourly) return now.map.spotTrips.spentOf(one.key, now.isArriving ? DAY_SHARES : now.shares);
      const { found } = tripsMeant(now)[at]; if (!found || found.isNone) return null; if (!found.trip) return { before: 0, ride: 0, change: 0, walk: found.onFoot, longest: 0, changes: 0 };
      const trip = ofTheDay(found.trip), rides = now.map.spotTrips.ridesOf(one.key, trip); if (!rides) return null;
      const lengths = rides.map(({ leaves, arrives }) => arrives - leaves), ride = lengths.reduce((sum, length) => sum + length, 0), change = rides.slice(1).reduce((sum, next, before) => sum + Math.max(0, next.leaves - rides[before].arrives - next.walk), 0);
      return { before: 0, ride, change, walk: Math.max(0, trip[1] - trip[0] - ride - change), longest: Math.max(...lengths), changes: rides.length - 1 };
    });
    const used = sums.map((sum, at) => ({ sum, weight: now.people[at].weight, minutes: now.people[at].minutes })).filter(({ sum }) => sum); if (!used.length) return {};
    const chosen = now.isLongest ? [used.reduce((one, other) => (other.minutes > one.minutes ? other : one))] : used, all = chosen.reduce((sum, { weight }) => sum + weight, 0), mean = (key) => chosen.reduce((sum, one) => sum + one.weight * one.sum[key], 0) / all;
    return { before: mean("before"), ride: mean("ride"), change: mean("change"), walk: mean("walk"), longest: mean("longest"), changes: used.map(({ sum }) => Math.round(sum.changes)) };
  }
  // Who sits in the same train at the end of the way (with "To" at its start), and for how long: the group for which most time comes together.
  function sharedText(now) {
    if (now.map.spotTrips.stateOf("followed") !== "here") return null;
    const trips = tripsMeant(now).filter(({ found }) => found && found.trip).map(({ one, found }) => ({ key: one.key, name: one.name, trip: ofTheDay(found.trip) })), mark = now.tile + JSON.stringify(trips); if (shared.mark === mark && !shared.isOpen) return shared.text;
    const pairsOf = now.map.spotTrips.sharedRides(trips), rides = new Map(trips.map((one) => [one.key, now.map.spotTrips.ridesOf(one.key, one.trip) || []])); let best = null;
    for (const one of trips) {
      const own = now.isFrom ? [...rides.get(one.key)].reverse() : rides.get(one.key); let group = null;
      for (const ride of own) {
        const beside = new Set(pairsOf.filter((pair) => (pair.one === one.key || pair.other === one.key) && pair.leaves === ride.leaves && pair.arrives === ride.arrives).map((pair) => (pair.one === one.key ? pair.other : pair.one)));
        group = group ? new Set([...group].filter((key) => beside.has(key))) : beside; if (!group.size) break;
        const seconds = now.isFrom ? one.trip[1] - ride.leaves : ride.arrives - one.trip[0], score = group.size * seconds; if (!best || score > best.score) best = { score, seconds, station: now.isFrom ? ride.from : ride.to, keys: new Set([one.key, ...group]) };
      }
    }
    shared = { mark, isOpen: false, text: "none of them in the same train" }; if (!best) return shared.text;
    const stop = stopName(best.station); if (!stop) { shared.isOpen = true; return null; }
    const who = now.count > MOST_ROWS ? best.keys.size + " of " + now.count : (now.isFrom ? "" : "to ") + named(now.people.filter(({ key }) => best.keys.has(key)).map(({ name }) => name));
    shared.text = who + (now.isFrom ? ", the last " : ", the first ") + time(best.seconds) + (stop === "?" ? "" : (now.isFrom ? ", from " : ", as far as ") + stop); return shared.text;
  }
  function wayHere(now) {
    const { people, count, isFrom, isArriving, isHourly, map } = now, each = people.map((one) => one.hours), own = each.every(Boolean) ? now.acrossHours(each) : null, trips = people.map((one) => (one.isHere ? null : map.spotTrips.tripsOf(one.key, "there"))), hasTrips = people.every((one, at) => one.isHere || trips[at]);
    const counts = hasTrips ? people.map((one, at) => ({ one, found: one.isHere ? null : countTrips(one, trips[at]) })).filter(({ found }) => found) : null, fewest = counts && counts.length ? counts.reduce((one, other) => (other.found.length < one.found.length ? other : one)) : null;
    const spent = spentOf(now), saysLast = isFrom || !isArriving, last = saysLast ? lastOf(now, "there") : null, rows = [];
    let hint = ""; if (saysLast && last && last.trip) hint = "last one leaves " + clockText(last.trip[0], last.start);
    if (!saysLast && hasTrips && isHourly) { const first = people.map((one, at) => ({ one, found: chosenTrip(now, one, trips[at], true) })).filter(({ found }) => found && found.trip).sort((one, other) => one.found.trip[0] - other.found.trip[0])[0]; if (first) hint = "leave " + clockText(first.found.trip[0], now.here) + (count > 1 ? " for " + first.one.name : ""); }
    const changes = spent && spent.changes ? [Math.min(...spent.changes), Math.max(...spent.changes)] : null;
    rows.push(["Changes", cell(now, "followed", spent ? (!changes ? "not known" : (changes[0] === changes[1] ? String(changes[0] || "none") : changes.join(" to ")) + (count <= MOST_ROWS && spent.longest ? ", longest ride " + time(spent.longest) : "")) : null)]);
    const good = goodText(now, own, fewest ? fewest.found.length : hasTrips ? Infinity : NaN); if (good || !hasTrips) rows.push(["Good hours", cell(now, "there", hasTrips && good ? (isArriving ? "to be there: " : "to leave: ") + good : null)]);
    if (saysLast) rows.push([last && last.found && last.found.only ? "Trips" : "Last trip", cell(now, "there", lastText(now, last, false))]);
    const wait = isHourly || isArriving ? NaN : page.waitAt(now.tile), waiting = wait === wait ? wait : spent && spent.before !== undefined && !isHourly && !isArriving ? spent.before / 60 : NaN;
    if (!isHourly && !isArriving) rows.push(["With timetable", cell(now, "followed", waiting === waiting ? "about " + minutesText(now.value - waiting) + ". The " + minutesText(now.value) + " also counts waiting for the next departure" : null)]);
    if (count === 1) rows.push(["Trips", cell(now, "there", fewest ? rhythmText(fewest.found.map(([leaves, arrives]) => [leaves + ends(now, people[0])[0] * HOUR, arrives])) : null)]);
    else rows.push(["Fewest trips", cell(now, "there", fewest ? (fewest.found.length || "none") + " a day, " + (isFrom ? "from " : "to ") + fewest.one.name : null)], ["Shared ride", cell(now, "followed", sharedText(now))]);
    const sums = spent && spent.ride !== undefined ? [...(isHourly || isArriving ? [] : [["waiting", spent.before, "isWait"]]), ["riding", spent.ride, "isRide"], ["changing", spent.change, "isChange"], ["on foot", spent.walk, "isWalk"]] : null;
    return head(isFrom ? "The way here" : "The way there", minutesText(now.value), hint) + bars(own, isHourly ? now.hours : [], startShift(now), "Travel time by the hour of " + (isArriving ? "arriving." : "leaving.")) + strip(sums) + list(rows);
  }

  // ---- 2. The time here
  function stay(now) {
    const { people, isFrom, count, here, map, isHourly } = now, name = isFrom ? "Time here" : "Time there", others = people.filter((one) => !one.isHere), each = others.map((one) => ({ one, there: map.spotTrips.tripsOf(one.key, "there"), back: map.spotTrips.tripsOf(one.key, "back") }));
    const isReady = each.every(({ there, back }) => there && back), isFailed = ["there", "back"].some((need) => map.spotTrips.stateOf(need) === "failed"), wait = isFailed ? NOT_LOADED : COMING; let last = 0;
    const night = (some) => { const far = [...some].sort((one, other) => (other.one.minutes || Infinity) - (one.one.minutes || Infinity)), names = far.slice(0, 2).map(({ one }) => one.name); return some.length > 3 ? some.length + " places, among them " + named(names) : named(far.map(({ one }) => one.name)); };
    if (!isReady) return { html: head(name, wait) + stayLine(null) + list([[isHourly ? "From" : "One day", wait]]), last };
    if (!others.length) return { html: head(name, "any time", "you are there already") + stayLine({ from: 0, until: DAY }), last };
    if (isHourly) {
      const lastBack = lastOf(now, "back"), backs = new Map((lastBack ? lastBack.each : []).map(({ one, found, latest }) => [one, found || { last: latest }]));
      const windows = each.map(({ one, there, back }) => {
        const found = chosenTrip(now, one, there, true), by = now.stretch.until, arrives = !found || found.isNone ? NaN : found.trip ? found.trip[1] : now.isArriving ? by : now.stretch.from + found.onFoot, own = backs.get(one), trip = own && (own.only || own.last);
        return { one, arrives, leaves: trip ? trip[0] : own || !backs.has(one) && lastBack ? DAY - 60 : latestLeaving(back) };
      }).map((one) => ({ ...one, from: one.arrives + (isFrom ? here : one.one.shift) * HOUR, until: one.leaves + (isFrom ? here : one.one.shift) * HOUR })), fitting = windows.filter(({ arrives, leaves }) => leaves - arrives > 0);
      last = Math.max(0, ...windows.map(({ from }) => from || 0));
      const span = (from, until) => clockText(from) + " → " + clockText(until), tooFar = windows.filter((one) => !fitting.includes(one));
      if (!isFrom && count > 1 && fitting.length) {
        const least = fitting.reduce((one, other) => (other.leaves - other.arrives < one.leaves - one.arrives ? other : one)), rows = count <= MOST_ROWS ? spanRows(windows.map((one) => ({ name: one.one.name, from: one.from, until: one.until, text: fitting.includes(one) ? span(one.from, one.until) : "stay the night" }))) : stayLine(least);
        return { html: tooFar.length && count > MOST_ROWS ? head(name, fitting.length + " of " + count, "back the same day") + rows + list([["Stay the night", night(tooFar)]]) : head(name, "at least " + time(least.leaves - least.arrives), "until the last trip") + rows, last };
      }
      const lateOne = windows.reduce((one, other) => (!(other.arrives <= one.arrives) ? other : one)), earlyOne = windows.reduce((one, other) => (other.leaves < one.leaves ? other : one)), from = lateOne.from, until = earlyOne.until;
      if (until > from) return { html: head(name, time(until - from), span(from, until)) + stayLine({ from, until }) + list([["From", clockText(from) + (count > 1 ? ", when the last of the " + (count === 2 ? "two" : count === 3 ? "three" : count) + " trips is in, from " + lateOne.one.name : "")], ["Until", clockText(until) + ", the last trip back" + (count > 1 ? " to " + earlyOne.one.name : "")]]), last };
      if (count > MOST_ROWS && fitting.length) return { html: head(name, fitting.length + " of " + count, "back the same day") + stayLine(null) + list([["Stay the night", night(tooFar)]]), last };
      return { html: head(name, "stay the night", from === from ? "last trip back " + clockText(until) : "") + stayLine(null) + list([["From", from === from ? clockText(from) + (count > 1 ? ", from " + lateOne.one.name : "") : "no trip then" + (count > 1 ? " from " + lateOne.one.name : "")], ["Until", clockText(until) + ", the last trip back" + (count > 1 ? " to " + earlyOne.one.name : "")]]), last };
    }
    const windows = each.map(({ one, there, back }) => { const home = isFrom ? one.shift : here; return { one, arrives: earliestArrival(there, LEAVES_FROM - home * HOUR), leaves: latestDeparture(back, HOME_BY - home * HOUR) }; }), rule = "leaving from 8:00, back by 22:00";
    if (!isFrom && count > 1) {
      const fitting = windows.filter(({ arrives, leaves }) => leaves - arrives >= SHORT_STAY), tooFar = windows.filter((one) => !fitting.includes(one)), least = fitting.length ? Math.min(...fitting.map(({ arrives, leaves }) => leaves - arrives)) : 0;
      const rows = count <= MOST_ROWS ? spanRows(windows.map((one) => ({ name: one.one.name, from: one.arrives + one.one.shift * HOUR, until: one.leaves + one.one.shift * HOUR, text: fitting.includes(one) ? clockText(one.arrives, one.one.shift) + " → " + clockText(one.leaves, one.one.shift) : "stay the night" }))) : "";
      return { html: (!fitting.length ? head(name, "stay the night", "too far for one day") : tooFar.length ? head(name, fitting.length + " of " + count, "places, each in one day") : head(name, "at least " + halves(least), "on a day out, one place")) + rows + list([["One day", rule], ...(tooFar.length && count > MOST_ROWS ? [["Stay the night", night(tooFar)]] : [])]), last };
    }
    const { fitting, seconds } = commonStay(windows), tooFar = windows.filter((one) => !fitting.includes(one)), ahead = here + 0, span = fitting.length ? { from: Math.max(...fitting.map(({ arrives }) => arrives)) + (isFrom ? ahead : others[0].shift) * HOUR, until: Math.min(...fitting.map(({ leaves }) => leaves)) + (isFrom ? ahead : others[0].shift) * HOUR } : null;
    if (!fitting.length || count > 1 && fitting.length < 2) return { html: head(name, "stay the night", "too far for one day") + stayLine(null) + list([["One day", "too far, " + rule]]), last };
    if (!tooFar.length) return { html: head(name, "about " + halves(seconds), "on a day out") + stayLine(span) + list([["One day", "about " + halves(seconds) + ", " + rule]]), last };
    return { html: head(name, fitting.length + " of " + count, "places in one day") + stayLine(span) + list([["One day", "about " + halves(seconds) + " for " + fitting.length + " places, " + rule], ["Stay the night", night(tooFar)]]), last };
  }
  const latestLeaving = ({ trips }) => Math.max(0, ...pairs(trips).filter(([leaves]) => leaves < DAY).map(([leaves]) => leaves));
  function drawEnd(now, last) {
    const mark = [now.tile, now.isHourly && now.hours.join(), state.direction, state.kindOfDay].join("/"), usual = !now.isHourly || !last ? 14 : Math.min(23, Math.max(17, Math.ceil(last / HOUR)));
    if (heading.mark !== mark) heading = { mark, hour: usual, isOwn: false }; else if (!heading.isOwn) heading.hour = usual;
    const people = now.people.filter((one) => !one.isHere).map((one) => ({ one, back: now.map.spotTrips.tripsOf(one.key, "back") })), text = clock(heading.hour); if (endHour.textContent !== text) endHour.textContent = text;
    let said = COMING; if (now.map.spotTrips.stateOf("back") === "failed") said = NOT_LOADED;
    if (people.length && people.every(({ back }) => back)) {
      const best = bestEnd(people.map(({ one, back }) => ({ name: one.name, weight: one.weight, trips: pairs(back.trips), walk: back.directWalk < DAY ? back.directWalk : Infinity })), heading.hour * HOUR - now.here * HOUR);
      said = !best ? "After that not everyone gets back that day." : best.saved < WORTH_SECONDS ? "A good time: nothing within half an hour is much better." : clockText(best.end, now.here) + " is better: the way back is " + time(best.saved) + " shorter" + (people.length > 1 ? " on average" : "") + ".";
    }
    said = firm(said); if (endText.textContent !== said) endText.textContent = said; ask.hidden = !people.length;
  }

  // ---- 3. The way back
  function wayBack(now) {
    const { people, count, isFrom, map, isHourly } = now, found = people.map((one) => (one.isHere ? { trips: [], directWalk: 0 } : map.spotTrips.tripsOf(one.key, "back"))), isReady = found.every(Boolean), each = isReady ? people.map((one, at) => (one.isHere ? new Float64Array(HOURS) : map.spotTrips.hoursOf(one.key, "back") || hoursOfTrips(found[at]))) : null;
    const own = each && now.acrossHours(each), average = each ? now.across(each.map((hours) => now.meanOf(hours, now.dayShares))) : null, last = lastOf(now, "back"), rows = [], difference = average === null ? NaN : Math.round(average) - Math.round(now.value);
    const isEqual = Math.abs(difference) <= (now.value < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes), fewest = isReady ? Math.min(...people.map((one, at) => (one.isHere ? Infinity : countTrips(one, found[at]).length))) : NaN;
    const hint = isHourly || now.isArriving ? (last && last.trip ? "last one leaves " + clockText(last.trip[0], last.start) : "") : difference !== difference ? "" : isEqual ? "about the same" : minutesText(Math.abs(difference)) + (difference > 0 ? " longer" : " shorter");
    let shifted = null; if (own) shifted = Array.from(own, (_, hour) => own[(hour - startShift(now, true) + HOURS) % HOURS]);
    const isUsual = DAY_SHARES.map(Boolean), run = shifted && goodHours(shifted, isUsual), isClear = shifted && hoursAreClear(shifted, isUsual, run, fewest); if (!isReady || isClear) rows.push(["Good hours", cell(now, "back", isClear ? "to leave: " + clock(run.from) + " to " + clock(run.from + run.length) : null)]);
    let table = ""; const many = count > MOST_ROWS || count === 1;
    if (many || last === null || last && last.isOpen && !last.each.some(({ found: its }) => its && its.last)) rows.push(["Last trip", cell(now, "back", lastText(now, last, true))]);
    else if (!last) table = "<p class=\"nd-small2\">Last trips</p><div class=\"eachTime isClock isComing\">" + "<span class=\"eachName\">&nbsp;</span> <span class=\"eachBar\"></span> <span class=\"eachMinutes\">&nbsp;</span>".repeat(count) + "</div>";
    else { const lasts = last.each.map(({ one, found: its, start, stop, latest }) => { const trip = its ? its.only || its.last : latest; return { one, trip, start, stop, text: trip ? tripText(trip, [start, stop]) : its && its.isLate ? "after midnight too" : "all night" }; }), most = Math.max(1, ...lasts.map(({ trip }) => (trip ? lengthOf(trip) : 0)));
      table = "<p class=\"nd-small2\">Last trips</p><div class=\"eachTime isClock\">" + lasts.map(({ one, trip, text }) => "<span class=\"eachName\" translate=\"no\">" + escapeText(one.name) + "</span> " + (trip ? bar(lengthOf(trip) / most, colourOf(lengthOf(trip) / 60)) : "<span></span>") + " <span class=\"eachMinutes\">" + firm(text) + "</span>").join(" ") + "</div>"; }
    return head(isFrom ? "The way back" : "The way back here", cell(now, "back", average === null ? null : minutesText(average)), hint) + bars(own, [], startShift(now, true), "Travel time of the way back by the hour of leaving.") + list(rows) + table;
  }

  // ---- 4. Other days
  function otherDays(now) {
    const { map, people } = now, shares = now.isArriving ? DAY_SHARES : now.shares, shift = startShift(now), rows = KINDS_OF_DAY.map(({ key: kind }) => {
      let each; if (kind !== state.kindOfDay) { const found = map.listWeek.hoursOf(kind); each = found ? people.map((one) => found.get(one.key) || null) : null; } else each = people.map((one) => { if (!now.isArriving) return one.hours; const trips = one.isHere ? { trips: [], directWalk: 0 } : map.spotTrips.tripsOf(one.key, "there"); return trips && hoursOfTrips(trips); });
      if (!each || each.some((one) => !one)) return { kind, text: map.listWeek.stateOf(kind) === "failed" ? "not loaded" : COMING };
      return { kind, hours: now.acrossHours(each), text: minutesText(kind === state.kindOfDay && !now.isArriving ? now.value : now.across(each.map((hours) => now.meanOf(hours, shares)))) };
    });
    const told = rows.find(({ kind }) => kind === (state.kindOfDay === "sunday" ? "weekday" : "sunday"));
    return head("Other days", SHORT_DAY[told.kind] + " " + told.text, now.isArriving ? "leaving from 6:00 to 21:00" : null) + "<div class=\"nd-week\">" + rows.map(({ kind, hours, text }) => "<span" + (kind === state.kindOfDay ? " class=\"isNow\"" : "") + ">" + SHORT_DAY[kind] + "</span><u aria-hidden=\"true\"" + (hours ? "" : " class=\"isComing\"") + ">" + Array.from({ length: HOURS }, (_, hour) => { const value = hours ? hours[(hour - shift + HOURS) % HOURS] : NaN; return "<i" + (hours ? " title=\"" + SHORT_DAY[kind] + ", " + clock(hour) + ": " + minutesText(value) + "\" style=\"background:" + (value === value ? colourOf(value) : NO_CONNECTION_COLOUR) + "\"" : "") + "></i>"; }).join("") + "</u><b" + (kind === state.kindOfDay ? " class=\"isNow\"" : "") + ">" + firm(text) + "</b>").join("") + "</div>";
  }

  // ---- What is asked for, and when it is drawn anew
  // Clock times first, then the way back, then what the trips are made of and beside it the other days, the trips with longer changes last. Without "More" only a long list with a chosen hour needs anything.
  const careful = (now) => (now.count > MOST_ROWS ? [] : [...(now.isFrom || !now.isArriving ? ["carefulThere"] : []), ...(now.count === 1 ? ["carefulBack"] : [])]);
  let wantedAt = -1, hasRest = false;
  function want(isOpen) {
    const map = page.regionMap(), tile = page.tile(), isShown = tile >= 0 && page.canTell(tile), now = isShown ? look() : null, isMany = now && now.count > page.mostNamed();
    const isHeld = map.isMetered() && isAllowed !== tile, days = KINDS_OF_DAY.filter(({ key }) => key !== state.kindOfDay), settled = (need) => map.spotTrips.stateOf(need) === "here" || map.spotTrips.stateOf(need) === "failed";
    const needs = !now || !now.count ? [] : isOpen ? ["there", "back", "followed"] : isMany && now.isHourly ? ["there"] : [];
    if (tile !== wantedAt) { wantedAt = tile; hasRest = false; }
    map.spotTrips.want(needs.length ? { tile, needs: hasRest && isOpen ? [...needs, ...careful(now)] : needs } : null);
    const wantsDays = isOpen && needs.length > 0 && !isHeld && needs.every((need) => need === "followed" || settled(need)), places = now && now.people.map(({ key, weight }) => ({ key, weight }));
    if (wantsDays) map.listWeek.want({ tile, jobs: days.map(({ key }) => ({ ...now.jobs[0], kindOfDay: key })), places }); else if (!isOpen || !needs.length) map.listWeek.want(null);
    if (wantsDays && !hasRest && days.every(({ key }) => map.listWeek.stateOf(key) !== "coming")) { hasRest = true; map.spotTrips.want({ tile, needs: [...needs, ...careful(now)] }); }
    load.hidden = !(isOpen && isHeld);
  }
  // Everything the four parts are made of, in one text: while nothing of it changes, nothing is worked out again.
  function markOf(now) {
    const trips = now.map.spotTrips; return JSON.stringify([now.tile, now.value, state.direction, state.kindOfDay, state.ticketMode, state.changeTime, now.isArriving, now.isLongest, [...now.shares], now.people.map(({ key, name, weight, minutes }) => [key, name, weight, minutes]), ["there", "back", "followed", "carefulThere", "carefulBack"].map((need) => trips.stateOf(need)), KINDS_OF_DAY.map(({ key }) => [Boolean(now.map.listWeek.hoursOf(key)), now.map.listWeek.stateOf(key)]), [...stops.values()].filter(Boolean).length, page.waitAt(now.tile), heading.hour, heading.mark]);
  }
  function draw() {
    const now = look(); if (!now.count) return; const mark = markOf(now); if (mark === drawnFor) return; drawnFor = mark;
    writeHtml(parts.go, wayHere(now)); const found = stay(now); writeHtml(stayText, found.html); drawEnd(now, found.last); writeHtml(parts.back, wayBack(now)); writeHtml(parts.days, otherDays(now));
  }
  return {
    foot, want, short,
    // The card has been written: the four parts below it, and the one line for a phone while a setting is open.
    draw(isOpen, name) {
      const tile = page.tile(), value = tile >= 0 ? page.valueAt(tile) : null; box.hidden = foot.hidden = !isOpen; if (isOpen) draw(); else drawnFor = "";
      const html = "<i style=\"background:" + (value === null ? "transparent" : value === value ? colourOf(value) : NO_CONNECTION_COLOUR) + "\"></i><b>" + (value === null ? COMING : firm(minutesText(value))) + "</b><span translate=\"no\">" + escapeText(name) + "</span>"; if (html !== shortHtml) mini.innerHTML = shortHtml = html;
    },
  };
}
