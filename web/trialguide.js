// Trials that explain themselves: opened by a trial link, or by "Show me" in the list of trials, the page shows a small strip with the name of the trial, one sentence
// what to do, and "Show me". That takes example places for as long as the strip is open; the visitor's own are set aside and come back (main.js: startExample, endExample).
// To add a trial: a sentence in settings.js (look) and an entry here (GUIDES). checks/site/trial_guide_check.js fails while one of the two is missing.

// Example places in several countries, none of them special: [longitude, latitude] of a main station.
const TOWNS = {
  Frankfurt: [8.6632, 50.1071], Amsterdam: [4.9003, 52.3791], Malmö: [13.0007, 55.6092],
  Freiburg: [7.8421, 47.9977],
  Stuttgart: [9.1829, 48.7838],
  Göttingen: [9.92588, 51.53672], Hamburg: [10.00792, 53.55275], Leipzig: [12.3822, 51.3453], Köln: [6.95873, 50.94303], Kassel: [9.4896, 51.3183], Hannover: [9.74107, 52.37649],
  Utrecht: [5.1097, 52.0893], Antwerpen: [4.4214, 51.2172], Praha: [14.4357, 50.0833], Aarhus: [10.2045, 56.1503], Odense: [10.3862, 55.4018], Lyon: [4.8594, 45.7606], Dijon: [5.0272, 47.3233], Tübingen: [9.0553, 48.5158],
};
// places: names from TOWNS, none for a trial about the empty page; or list: a ready-made list by its name in links; set: what is chosen, { direction, kindOfDay, daypart (its name), filterMinutes, across };
// centre and zoom: the view, else all places; tap: spots tapped one after the other, [longitude, latitude]; then: chosen when the first map is finished, like set;
// now: what the strip says once the example stands, where there are no example places;
// press: a button that is pressed at the end; slide: the step of the slider "Leaving"; leaving: first hour and number of hours of the trip picker, which opens;
// spots: only for hear, [word, name, longitude, latitude], a button each;
// point: what is outlined at the end, the panel is opened if it lies in there; needs: { least, most } places, or on: "phone" / "laptop".
const TWO = ["Kassel", "Leipzig"], THREE = ["Utrecht", "Köln", "Antwerpen"], CARD = "#selectionCard";
export const GUIDES = {
  newdesign: { places: ["Kassel", "Leipzig", "Hannover"], point: ".nd-lines" },
  night: { places: ["Praha"], tap: [[15.77, 50.03]], point: CARD },
  summits: { places: ["Göttingen"], centre: [9.9, 51.6], zoom: 8.3, needs: { least: 1 } },
  level: { places: [], now: "Your places are kept.", point: "#placesSection", needs: { most: 0 } },
  tidy: { places: [], now: "Now tap the map. Your places are kept.", needs: { most: 0 } },
  legendmark: { places: ["Odense"], tap: [[9.8, 55.5]], point: "#legendScale", needs: { least: 1 } },
  resultmaps: { places: ["Köln"], point: "#searchInput" },
  when: { places: ["Kassel"], leaving: [16, 3], point: "#whenSheet", needs: { least: 1 } },
  whenplace: { places: ["Kassel"], leaving: [16, 3], point: "#whenSheet", needs: { least: 1, on: "laptop" } },
  leaveby: { places: ["Frankfurt", "Amsterdam", "Malmö"], set: { kindOfDay: "friday" }, tap: [[10.00792, 53.55275]], point: "#tripLines", needs: { least: 1, most: 12, mostOnPhone: 6 } },
  day: { places: ["Tübingen"], slide: 20, point: "#dayRow", needs: { least: 1 } },
  times: { places: ["Kassel", "Leipzig"], leaving: [15, 1], tap: [[9.92588, 51.53672]], point: CARD, needs: { least: 1, most: 12, mostOnPhone: 6 } },
  goodfor: { places: ["Praha"], tap: [[15.5906, 49.3961]], point: ".goodforLine", needs: { least: 1 } },
  daylight: { places: ["Praha"], tap: [[15.5906, 49.3961]], point: ".daylightLine", needs: { least: 1 } },
  overnight: { places: ["Praha"], tap: [[13.7747, 49.0586]], point: ".overnightLine", needs: { least: 1 } },
  usual: { places: ["Praha"], tap: [[15.5906, 49.3961]], point: ".usualLine", needs: { least: 1 } },
  slow: { places: ["Praha"], tap: [[15.5906, 49.3961]], press: "#spentButton", point: "#selectionValues", needs: { least: 1 } },
  without: { places: ["Praha"], tap: [[14.1880, 49.9394]], press: "#withoutButton", point: "#selectionValues", needs: { least: 1 } },
  openup: { places: ["Praha"], press: "#openUpButton", point: "#openUpBox", needs: { least: 1, most: 1 } },
  share: { places: ["Köln", "Stuttgart", "Freiburg"], tap: [[13.369, 52.525]], press: "#shareButton", point: "#shareBox", needs: { least: 2, most: 6 } },
  company: { places: ["Utrecht", "Antwerpen", "Köln", "Stuttgart", "Freiburg"], tap: [[9.92588, 51.53672]], press: "#companyButton", point: "#companyBox", needs: { least: 5 } },
  end: { places: ["Hamburg", "Köln", "Leipzig"], tap: [[9.92588, 51.53672]], press: "#endButton", point: "#endBox", needs: { least: 1, most: 6 } },
  sliders: { places: THREE, press: "#placeRangesButton", point: "#placesList", needs: { least: 2 } },
  towns: { places: ["Praha"], press: "#townListButton", point: "#townListRow", needs: { least: 1 } },
  more: { places: ["Praha"], tap: [[15.5906, 49.3961]], press: "#moreButton", point: "#tripLines", needs: { least: 1 } },
  weeklist: { places: [], list: "esn-east", tap: [[10.8876, 50.6838]], press: "#moreButton", point: "#weekBox", needs: { least: 7 } },
  together: { places: THREE, tap: [[5.6909, 50.8503]], point: "#togetherBox", needs: { least: 2, most: 12, mostOnPhone: 6 } },
  suits: { places: ["Hamburg", "Köln", "Leipzig"], press: "#suitsButton", point: "#suitsScale", needs: { least: 2, most: 4 } },
  hear: { places: ["Praha"], spots: [["Near", "Kolín", 15.2137, 50.0256], ["Farther", "Brno", 16.6127, 49.1907], ["Far", "Košice", 21.2690, 48.7225]], now: "Three spots are under the button. Your places are kept.", point: "#hearRow", needs: { least: 1 } },
  ahead: { places: ["Praha"], point: "#directionSwitch", needs: { on: "laptop", least: 1, most: 3 } },
  second: { places: ["Utrecht", "Antwerpen", "Köln", "Hamburg", "Leipzig", "Praha"], tap: [[6.9587, 50.9430]], press: "#secondButton", point: "#secondRow", needs: { least: 5 } },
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
  const { entry, number, count, lacking, isExample, isBusy, isChanged } = shown, head = make("div", "trialStripHead"), say = make("div", "trialStripSay", entry.look), row = make("div", "trialStripRow"), close = button("✕", acts.close, "");
  close.id = "trialStripClose"; close.title = "Close"; close.setAttribute("aria-label", "Close this note");
  head.append(make("span", "", (entry.isShown ? "New: " : "Trial: ") + entry.label), close);
  const state = isBusy ? "Calculating the example…" : isChanged ? "Your own places are kept; these go when you go back." : isExample ? (GUIDES[entry.key] || {}).now || "Example places. Yours are kept." : lacking;
  if (state) say.append(" ", make("b", "", state));
  const show = button("Show me", acts.show, "primary"); show.id = "trialStripShow"; show.disabled = isBusy; if (!isExample || isBusy) row.append(show);
  if (isExample) { const back = button("Back to my places", acts.back); back.id = "trialStripBack"; row.append(back); }
  if (count > 1) { const next = button("Next (" + number + " of " + count + ")", acts.next); next.id = "trialStripNext"; row.append(next); }
  strip.replaceChildren(head, say, row);
}
