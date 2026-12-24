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
// limits: the longest trip of each place in minutes (trial "limits"); press: a button that is pressed at the end;
// point: what is outlined at the end, the panel is opened if it lies in there; needs: { least, most } places, or on: "phone" / "laptop".
const TWO = ["Kassel", "Leipzig"], THREE = ["Utrecht", "Köln", "Antwerpen"], CARD = "#selectionCard";
export const GUIDES = {
  fairness: { places: THREE, set: { across: "fair" }, tap: [[5.6909, 50.8503]], point: "#acrossSwitch", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  now: { places: ["Aarhus"], point: "#kindOfDaySwitch" },
  night: { places: ["Praha"], tap: [[15.77, 50.03]], point: CARD },
  where: { places: ["Lyon"], tap: [[4.05, 46.35]], point: "#selectionValues" },
  picture: { places: TWO, point: "#pictureRow", needs: { least: 1 } },
  spread: { places: ["Göttingen"], point: "#playSpread", needs: { least: 1 } },
  changes: { places: THREE, centre: [5.59, 51.15], zoom: 8.4, tap: [[5.4814, 51.4433], [5.6909, 50.8503]], point: "#selectionValues", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  copy: { places: THREE, tap: [[5.6909, 50.8503]], point: "#textButton", needs: { least: 2 } },
  slide: { places: ["Odense"], needs: { least: 1, on: "phone" } },
  firsttap: { places: [], needs: { most: 0 } },
  wait: { places: ["Göttingen"], tap: [[10.36, 51.72]], point: "#selectionValues", needs: { least: 1 } },
  look: { places: ["Göttingen"], tap: [[9.4896, 51.3183]], point: "#spotButton" },
  tapped: { places: ["Leipzig"], tap: [[12.3, 51.95]], point: CARD, needs: { on: "phone" } },
  summits: { places: ["Göttingen"], centre: [9.9, 51.6], zoom: 8.3, needs: { least: 1 } },
  waiting: { places: ["Dijon"], then: { kindOfDay: "sunday" }, needs: { least: 1 } },
  dots: { places: TWO, centre: [10.5, 51.3], zoom: 5, needs: { least: 1 } },
  legendwords: { places: THREE, point: "#legend", needs: { least: 1 } },
  legendcolours: { places: ["Praha"], point: "#legendScale" },
  undo: { places: THREE, point: "#placesList", needs: { least: 1 } },
  ground: { places: ["Dijon"], centre: [7.5, 47.2], zoom: 6 },
  window: { places: THREE, point: "#windowSwitch", needs: { least: 2 } },
  before: { places: ["Göttingen"], set: { filterMinutes: 60, kindOfDay: "weekday" }, centre: [9.93, 51.54], zoom: 8.4, then: { kindOfDay: "sunday" }, point: "#legendBefore", needs: { least: 1 } },
  level: { places: [], point: "#placesSection", needs: { most: 0 } },
  shortcard: { places: ["Tübingen"], tap: [[9.21, 48.49]], point: CARD, needs: { least: 1 } },
  cardnow: { places: ["Lyon"], centre: [3.5, 46.8], zoom: 6, tap: [[3.08, 45.78]], point: CARD, needs: { least: 1 } },
  tidy: { places: [], needs: { most: 0 } },
  gaps: { places: ["Hannover"], tap: [[8.62, 53.072]], point: "#selectionValues", needs: { least: 1 } },
  card: { places: ["Aarhus"], tap: [[9.4, 56.45]], point: CARD, needs: { on: "laptop" } },
  legendmark: { places: ["Odense"], tap: [[9.8, 55.5]], point: "#legendScale", needs: { least: 1 } },
  times: { places: ["Köln"], point: "#searchInput", needs: { least: 1 } },
  resultmaps: { places: ["Köln"], point: "#searchInput" },
  cardtime: { places: ["Praha"], tap: [[15.77, 50.03]], point: "#selectionValues", needs: { least: 1 } },
  marks: { places: ["Leipzig"], tap: [[12.98, 51.3]], point: "#markButton", needs: { least: 1 } },
  alone: { places: THREE, point: "#aloneSwitch", needs: { least: 2, most: 6 } },
  front: { places: TWO, point: "#legendFront", needs: { least: 2, most: 6 } },
  between: { places: TWO, point: "#betweenRow", needs: { least: 2, most: 2 } },
  scale: { places: THREE, point: "#scaleRow", needs: { least: 2, most: 6 } },
  around: { places: ["Göttingen"], tap: [[10.36, 51.72]], point: "#aroundButton", needs: { least: 1 } },
  opening: { places: ["Tübingen"], isAdded: true },
  legendunits: { places: ["Dijon"], point: "#legendScale" },
  backcloses: { places: ["Leipzig"], tap: [[12.98, 51.3]], point: CARD, needs: { on: "phone" } },
  longwalk: { places: ["Göttingen"], set: { daypart: "Night" }, tap: [[10.62, 51.8]], point: "#selectionValues", needs: { least: 1 } },
  without: { places: ["Praha"], tap: [[15.3593, 49.5415]], press: "#withoutButton", point: "#selectionValues", needs: { least: 1 } },
  openup: { places: ["Praha"], press: "#openUpButton", point: "#openUpBox", needs: { least: 1, most: 1 } },
  goodfor: { places: ["Praha"], tap: [[15.5906, 49.3961]], point: ".goodforLine", needs: { least: 1 } },
  daylight: { places: ["Praha"], tap: [[15.5906, 49.3961]], point: ".daylightLine", needs: { least: 1 } },
  overnight: { places: ["Praha"], tap: [[17.5747, 50.1575]], point: ".overnightLine", needs: { least: 1 } },
  usual: { places: ["Praha"], tap: [[15.5906, 49.3961]], point: ".usualLine", needs: { least: 1 } },
  slow: { places: ["Praha"], tap: [[15.5906, 49.3961]], press: "#spentButton", point: "#selectionValues", needs: { least: 1 } },
  sights: { places: ["Lyon"], centre: [4.6, 45.6], zoom: 6.2, needs: { least: 1 } },
  example: { places: [], point: "#exampleButton", needs: { most: 0 } },
  limits: { places: THREE, limits: [180, 90, 180], tap: [[5.6909, 50.8503]], point: "#selectionValues", needs: { least: 1 } },
  townlist: { places: THREE, set: { filterMinutes: 180 }, press: "#townListButton", point: "#townListText", needs: { least: 1 } },
};
export const placesOfGuide = (guide) => guide.places.map((name) => ({ name, longitude: TOWNS[name][0], latitude: TOWNS[name][1] }));

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six"], inWords = (count) => NUMBERS[count] || String(count), placesOf = (count) => (count === 0 ? "no places" : count === 1 ? "one place" : inWords(count) + " places");
// What is missing for a trial with the places there are now: "" or a sentence.
export function lackingFor(key, count, isPhone) {
  const { least = 0, on, ...needs } = (GUIDES[key] || {}).needs || {}, most = (isPhone ? needs.mostOnPhone : undefined) ?? needs.most ?? Infinity;
  if (on && (on === "phone") !== isPhone) return on === "phone" ? "Only on a phone." : "Only on a wide screen.";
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
  const state = isBusy ? "Calculating the example…" : isExample ? "Example places. Yours are kept." : lacking;
  if (state) say.append(" ", make("b", "", state));
  const show = button("Show me", acts.show, "primary"); show.id = "trialStripShow"; show.disabled = isBusy; if (!isExample || isBusy) row.append(show);
  if (isExample) { const back = button("Back to my places", acts.back); back.id = "trialStripBack"; row.append(back); }
  if (count > 1) { const next = button("Next (" + number + " of " + count + ")", acts.next); next.id = "trialStripNext"; row.append(next); }
  strip.replaceChildren(head, say, row);
}
