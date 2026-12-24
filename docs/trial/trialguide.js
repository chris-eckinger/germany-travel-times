// Trials that explain themselves: opened by a trial link, or by "Show me" in the list of trials, the page shows a small strip with the name of the trial, one sentence
// what to do, and "Show me". That takes example places for as long as the strip is open; the visitor's own are set aside and come back (main.js: startExample, endExample).
// To add a trial: a sentence in settings.js (look) and an entry here (GUIDES). checks/site/trial_guide_check.js fails while one of the two is missing.

// Example places in several countries, none of them special: [longitude, latitude] of a main station.
const TOWNS = {
  Göttingen: [9.92588, 51.53672], Hamburg: [10.00792, 53.55275], Leipzig: [12.3822, 51.3453], Köln: [6.95873, 50.94303], Kassel: [9.4896, 51.3183], Hannover: [9.74107, 52.37649],
  Utrecht: [5.1097, 52.0893], Antwerpen: [4.4214, 51.2172], Praha: [14.4357, 50.0833], Aarhus: [10.2045, 56.1503], Odense: [10.3862, 55.4018], Lyon: [4.8594, 45.7606], Dijon: [5.0272, 47.3233], Tübingen: [9.0553, 48.5158],
};
// places: names from TOWNS, none for a trial about the empty page; set: what is chosen, { direction, kindOfDay, daypart (its name), filterMinutes, across };
// centre and zoom: the view, else all places; tap: spots tapped one after the other, [longitude, latitude]; then: chosen when the first map is finished, like set;
// now: what the strip says once the example stands, where there are no example places;
// limits: the longest trip of each place in minutes (trial "limits"); press: a button that is pressed at the end; slide: the step of the slider "Leaving"; leaving: first hour and number of hours of the trip picker, which opens;
// point: what is outlined at the end, the panel is opened if it lies in there; needs: { least, most } places, or on: "phone" / "laptop".
const TWO = ["Kassel", "Leipzig"], THREE = ["Utrecht", "Köln", "Antwerpen"], CARD = "#selectionCard";
export const GUIDES = {
  fairness: { places: THREE, set: { across: "fair" }, tap: [[5.6909, 50.8503]], point: "#acrossSwitch", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  now: { places: ["Aarhus"], point: "#kindOfDaySwitch" },
  night: { places: ["Praha"], tap: [[15.77, 50.03]], point: CARD },
  where: { places: ["Lyon"], tap: [[4.05, 46.35]], point: "#selectionValues" },
  changes: { places: THREE, centre: [5.59, 51.15], zoom: 8.4, tap: [[5.4814, 51.4433], [5.6909, 50.8503]], point: "#selectionValues", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  slide: { places: ["Odense"], needs: { least: 1, on: "phone" } },
  firsttap: { places: [], now: "Now tap the map. Your places are kept.", needs: { most: 0 } },
  tapped: { places: ["Leipzig"], tap: [[12.3, 51.95]], point: CARD, needs: { on: "phone" } },
  summits: { places: ["Göttingen"], centre: [9.9, 51.6], zoom: 8.3, needs: { least: 1 } },
  before: { places: ["Göttingen"], set: { filterMinutes: 60, kindOfDay: "weekday" }, centre: [9.93, 51.54], zoom: 8.4, then: { kindOfDay: "sunday" }, point: "#legendBefore", needs: { least: 1 } },
  level: { places: [], now: "Your places are kept.", point: "#placesSection", needs: { most: 0 } },
  shortcard: { places: ["Tübingen"], tap: [[9.21, 48.49]], point: CARD, needs: { least: 1 } },
  cardnow: { places: ["Lyon"], centre: [3.5, 46.8], zoom: 6, tap: [[3.08, 45.78]], point: CARD, needs: { least: 1 } },
  tidy: { places: [], now: "Now tap the map. Your places are kept.", needs: { most: 0 } },
  card: { places: ["Aarhus"], tap: [[9.4, 56.45]], point: CARD, needs: { on: "laptop" } },
  legendmark: { places: ["Odense"], tap: [[9.8, 55.5]], point: "#legendScale", needs: { least: 1 } },
  resultmaps: { places: ["Köln"], point: "#searchInput" },
  alone: { places: THREE, point: "#aloneSwitch", needs: { least: 2, most: 6 } },
  between: { places: TWO, point: "#betweenRow", needs: { least: 2, most: 2 } },
  scale: { places: THREE, point: "#scaleRow", needs: { least: 2, most: 6 } },
  opening: { places: ["Tübingen"], isAdded: true },
  legendunits: { places: ["Dijon"], point: "#legendScale" },
  longwalk: { places: ["Göttingen"], set: { daypart: "Night" }, tap: [[10.62, 51.8]], point: "#selectionValues", needs: { least: 1 } },
  limits: { places: THREE, limits: [180, 90, 180], tap: [[5.6909, 50.8503]], point: "#selectionValues", needs: { least: 1 } },
  townlist: { places: THREE, set: { filterMinutes: 180 }, press: "#townListButton", point: "#townListText", needs: { least: 1 } },
  lasttrip: { places: ["Göttingen"], tap: [[10.36, 51.72]], point: "#tripLines", needs: { least: 1 } },
  meet: { places: THREE, tap: [[5.6909, 50.8503]], press: "#meetButton", point: "#meetLine", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  hours: { places: ["Lyon"], tap: [[3.08, 45.78]], point: ".hoursChart", needs: { least: 1 } },
  rhythm: { places: ["Lyon"], tap: [[5.72, 45.19]], point: "#tripLines", needs: { least: 1, most: 1 } },
  nearest: { places: THREE, set: { across: "quickest" }, point: "#acrossSwitch", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  whom: { places: ["Kassel", "Leipzig"], tap: [[10.3249, 51.2098]], press: "#compareButton", point: "#compareLoses", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  when: { places: ["Kassel"], leaving: [16, 3], point: "#whenLine", needs: { least: 1 } },
  whenplace: { places: ["Kassel"], leaving: [16, 3], point: "#whenLine", needs: { least: 1, on: "laptop" } },
  day: { places: ["Tübingen"], slide: 20, point: "#dayRow", needs: { least: 1 } },
  overview: { places: TWO, centre: [9.4896, 51.3183], zoom: 10.5, point: "#overviewButton", needs: { least: 1 } },
  week: { places: ["Leipzig"], tap: [[12.397, 52.944]], point: "#weekBox", needs: { least: 1 } },
  back: { places: ["Hannover"], tap: [[9.783, 52.16]], press: "#backButton", point: "#backBox", needs: { least: 1 } },
  ticket: { places: ["Leipzig"], tap: [[11.033, 50.977]], point: "#ticketLine", needs: { least: 1 } },
};
export const placesOfGuide = (guide) => guide.places.map((name) => ({ name, longitude: TOWNS[name][0], latitude: TOWNS[name][1] }));

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six"], inWords = (count) => NUMBERS[count] || String(count), placesOf = (count) => (count === 0 ? "no places" : count === 1 ? "one place" : inWords(count) + " places");
// What is missing for a trial with the places there are now: "" or a sentence.
export function lackingFor(key, count, isPhone) {
  const { least = 0, on, ...needs } = (GUIDES[key] || {}).needs || {}, most = (isPhone ? needs.mostOnPhone : undefined) ?? needs.most ?? Infinity;
  if (on && (on === "phone") !== isPhone) return on === "phone" ? "Only on a phone: open this link there." : "Only on a wide screen: open this link on a laptop.";
  if (count >= least && count <= most) return "";
  if (most === 0) return "Works without places. You have " + count + ".";
  const wanted = least === most ? placesOf(least) : most === Infinity ? (least === 1 ? "a place" : placesOf(least) + " or more") : inWords(least) + " to " + placesOf(most);
  return "Needs " + wanted + ". You have " + (count === 0 ? "none" : count === 1 ? "one" : count) + ".";
}

// The strip. shown: { entry, number, count, lacking, isExample, isBusy } or null; acts: { show, next, close, back }.
export function drawStrip(strip, shown, acts) {
  strip.hidden = !shown; if (!shown) { strip.replaceChildren(); return; }
  const make = (tag, className, text) => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
  const button = (text, run, className = "quiet") => { const one = make("button", className, text); one.type = "button"; one.onclick = run; return one; };
  const { entry, number, count, lacking, isExample, isBusy } = shown, head = make("div", "trialStripHead"), say = make("div", "trialStripSay", entry.look), row = make("div", "trialStripRow"), close = button("✕", acts.close, "");
  close.id = "trialStripClose"; close.title = "Close"; close.setAttribute("aria-label", "Close this note");
  head.append(make("span", "", "Trial: " + entry.label), close);
  const state = isBusy ? "Calculating the example…" : isExample ? (GUIDES[entry.key] || {}).now || "Example places. Yours are kept." : lacking;
  if (state) say.append(" ", make("b", "", state));
  const show = button("Show me", acts.show, "primary"); show.id = "trialStripShow"; show.disabled = isBusy; if (!isExample || isBusy) row.append(show);
  if (isExample) { const back = button("Back to my places", acts.back); back.id = "trialStripBack"; row.append(back); }
  if (count > 1) { const next = button("Next (" + number + " of " + count + ")", acts.next); next.id = "trialStripNext"; row.append(next); }
  strip.replaceChildren(head, say, row);
}
