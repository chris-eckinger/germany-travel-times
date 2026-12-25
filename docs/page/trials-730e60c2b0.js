// Trials: ideas that visitors of the trial page can switch on before it is decided whether they stay. Loaded only on the trial page and only while ON_TRIAL (settings.js) names at
// least one; the page for everyone never asks for this file. How to add one and how to take it out again: trials/HOW-TO-ADD-A-TRIAL.md.
// What is seen: one quiet line at the end of the panel, and the part "Trials" behind "⋯". Nothing of it lies on the map, the card or the legend.
//
// The rules: "off" is the page as it is. #trials=names.large,route.on switches on exactly these and all others off, whatever was on before; an example shows one trial and nothing
// else; two trials that change the same thing name each other (notWith), then switching on one switches off the other, and the page says so.
// Every choice also stands on <html> as data-trial-<key>, so an idea about looks needs only a few lines of CSS.
import { ON_TRIAL } from "./settings-730e60c2b0.js?v=730e60c2b0";

const make = (tag, className = "", text = "") => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, act, className = "") => { const one = make("button", className, text); one.type = "button"; one.onclick = act; return one; };
const LOOKS = `
.nd-trials { display: grid; gap: 6px; padding: 6px 10px 2px; border-top: 1px solid var(--nd-line); font-size: 13px; line-height: 1.35; color: var(--nd-soft); }
.nd-trials .nd-quiet { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 32px; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; } .nd-quiet span { flex: 1; min-width: 0; } .nd-quiet i { font-style: normal; color: var(--accent); }
.nd-trials b, .nd-trial b { color: var(--ink); font-weight: 650; } .nd-trialRow { display: flex; align-items: center; gap: 8px; } .nd-trialRow > button { flex: none; min-height: 40px; border: 1px solid var(--nd-edge); border-radius: 11px; background: var(--nd-card); padding: 0 12px; font-size: 13px; }
.nd-twoWays { flex: 1; min-width: 0; display: flex; padding: 3px; border-radius: 11px; background: var(--nd-tab); } .nd-twoWays button { flex: 1; min-width: 0; min-height: 36px; padding: 2px 4px; border: 0; border-radius: 8px; background: none; color: var(--ink); font-size: 13px; } .nd-twoWays button.on { background: var(--surface); font-weight: 650; box-shadow: 0 1px 3px #0003; }
.nd-allTrials { display: grid; gap: 14px; font-size: 13px; line-height: 1.4; color: var(--nd-soft); } .nd-trial { display: grid; gap: 7px; } .nd-trial > b { font-size: 14px; } .nd-trial .nd-chips button { flex: 0 1 auto; }
@media (max-width: 700px) { .nd-open .nd-trials, .nd-small .nd-trials:not(.isExample) { display: none; } }`;

// page: what main.js hands over (trialParts). design: the frame of the page (newdesign.js).
export function createTrials(page, design) {
  document.head.append(make("style", "", LOOKS));
  const root = document.documentElement, line = make("div", "nd-trials"), list = make("div", "nd-allTrials"), said = make("div"), known = new Map(ON_TRIAL.map((entry) => [entry.key, entry]));
  line.setAttribute("role", "group"); line.setAttribute("aria-label", "Trials"); said.setAttribute("role", "status");
  const isOption = (key, option) => known.has(key) && known.get(key).options.some((one) => one.key === option), rivals = (key) => ON_TRIAL.filter((other) => other.key !== key && ((other.notWith || []).includes(key) || (known.get(key).notWith || []).includes(other.key))).map((other) => other.key);
  let choices = {}, news = [], message = "", shown = null, run = null;      // news: trials of the link the page was opened with; shown: { key, option, isWith, isBusy } while an example stands
  const chosen = () => ON_TRIAL.filter(({ key }) => choices[key]);
  const choice = (key) => (shown ? (shown.key === key && shown.isWith ? shown.option : "off") : choices[key] || "off");
  const nameOf = (key) => known.get(key).label, both = (names) => (names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]);
  const linkOf = (some) => some.map(([key, option]) => key + "." + option).join(","), addressPart = () => { const on = linkOf(chosen().map(({ key }) => [key, choices[key]])); return on && "trials=" + on; };

  function keep() { try { if (chosen().length) localStorage.setItem(page.storageKey, JSON.stringify(choices)); else localStorage.removeItem(page.storageKey); } catch (error) { /* no storage: for this visit */ } }
  function mark() { for (const { key } of ON_TRIAL) { const now = choice(key); if (now === "off") root.removeAttribute("data-trial-" + key); else root.setAttribute("data-trial-" + key, now); } }
  const changed = () => { mark(); draw(); page.changed(); };

  // What a link names is on, all else is off. A trial that is over or misspelt is said, not passed over. Without a link the choices of the last visit count.
  function read(isStart) {
    const parts = new URLSearchParams(location.hash.slice(1)), asked = parts.get("trials"), before = JSON.stringify(choices); let named = [], wantsList = false; message = "";
    if (asked !== null) {
      named = asked.split(",").filter((one) => one && one !== "1").map((one) => one.split(".")); wantsList = !named.length;
      const over = named.filter(([key, option]) => !isOption(key, option)), found = named.filter(([key, option]) => isOption(key, option)); named = [];
      for (const one of found) if (!named.some(([key]) => key === one[0] || rivals(one[0]).includes(key))) named.push(one);
      if (over.length) message = over.length === 1 ? "The trial of this link is over or not known here." : over.length + " trials of this link are over or not known here.";
    }
    if (asked === null || wantsList) { if (isStart) try { const kept = JSON.parse(localStorage.getItem(page.storageKey) || "{}"); choices = Object.fromEntries(Object.entries(kept).filter(([key, option]) => isOption(key, option))); } catch (error) { choices = {}; } }
    else { choices = Object.fromEntries(named); news = named.map(([key]) => key); keep(); }
    mark(); draw(); if (!isStart && JSON.stringify(choices) !== before) page.changed();
    return { wantsList, showsExample: parts.get("show") === "1" && named.length ? named[0][0] : "" };
  }
  function choose(key, option) {
    endExample(); news = []; message = ""; const off = option === "off" ? [] : rivals(key).filter((other) => choices[other]);
    choices = { ...choices, [key]: option }; for (const one of [...off, ...(option === "off" ? [key] : [])]) delete choices[one];
    if (off.length) message = "“" + both(off.map(nameOf)) + "” is off now: it changes the same thing as “" + nameOf(key) + "”.";
    keep(); changed();
  }
  const allOff = () => { endExample(); choices = {}; news = []; message = ""; keep(); changed(); };

  // The example: places of its own, this one trial and nothing else, and the way to see the page without it. The visitor's places and trials wait and come back.
  async function showExample(key) {
    const entry = known.get(key), mine = (run = {}), isOver = () => run !== mine; news = []; message = "";
    shown = { key, option: choices[key] || entry.options[0].key, isWith: true, isBusy: true }; design.closeAll(); changed();
    try { await page.showExample(entry.example, isOver); } catch (error) { console.error(error); if (isOver()) return; endExample(); message = "The example could not be loaded. Try again."; draw(); design.openTrials(); return; }
    if (!isOver()) { shown.isBusy = false; draw(); }
  }
  function endExample() { run = null; if (!shown) return; shown = null; page.endExample(); changed(); }
  const see = (isWith) => { if (shown.isWith === isWith) return; shown.isWith = isWith; changed(); };

  const lacking = ({ least = 0, on }) => (on && (on === "phone") !== page.isPhone() ? "Only on a " + on + "." : page.countPlaces() < least ? "Needs " + (least === 1 ? "a place" : least + " places or more") + ". You have " + (page.countPlaces() || "none") + "." : "");
  const canShow = ({ on }) => !on || (on === "phone") === page.isPhone();
  const segments = (label, options, now, act) => { const row = make("div", "nd-twoWays"); row.setAttribute("role", "group"); row.setAttribute("aria-label", label); for (const { key, label: text } of options) { const one = button(text, () => act(key), key === now ? "on" : ""); one.setAttribute("aria-pressed", String(key === now)); one.dataset.id = label + key; row.append(one); } return row; };
  function draw() {
    // What had the focus gets it again after its part is drawn anew.
    const focused = document.activeElement && (line.contains(document.activeElement) || list.contains(document.activeElement)) ? document.activeElement.dataset.id : ""; drawLine(); drawList();
    if (focused) for (const one of [...line.querySelectorAll("[data-id]"), ...list.querySelectorAll("[data-id]")]) if (one.dataset.id === focused && one.checkVisibility()) { one.focus({ preventScroll: true }); break; }
  }
  function drawLine() {
    line.classList.toggle("isExample", Boolean(shown));
    if (shown) {
      const entry = known.get(shown.key), text = make("div"), row = make("div", "nd-trialRow"); text.append(make("b", "", entry.label + ": "), shown.isBusy ? "the example is being calculated…" : entry.say + " Your own places are kept.");
      const ways = segments("See the example", [{ key: "with", label: "With it" }, { key: "without", label: "Without it" }], shown.isWith ? "with" : "without", (key) => see(key === "with")), end = button("End example", endExample); end.dataset.id = "end"; row.append(ways, end); line.replaceChildren(text, row); return;
    }
    const on = chosen(), open = button("", () => design.openTrials(), "nd-quiet"), words = make("span"); open.dataset.id = "open"; open.append(words, make("i", "", "›")); open.lastChild.setAttribute("aria-hidden", "true");
    if (message) words.textContent = message; else if (on.length) words.append("On trial: ", make("b", "", nameOf(on[0].key)), on.length > 1 ? " and " + (on.length - 1) + " more" : ""); else words.textContent = ON_TRIAL.length === 1 ? "Trials: one idea to try" : "Trials: " + ON_TRIAL.length + " ideas to try";
    line.replaceChildren(open);
    if (news.length === 1) { const entry = known.get(news[0]), row = make("div", "nd-trialRow"), show = button("Show me an example", () => showExample(entry.key)); show.dataset.id = "show" + entry.key; line.append(make("div", "", entry.say)); if (canShow(entry)) { row.append(show); line.append(row); } }
  }
  function drawList() {
    const on = chosen(), top = make("div"); said.textContent = message;
    top.append(on.length ? "On now: " + both(on.map(({ label }) => label)) + ". " : "Nothing is switched on. "); if (on.length) { const off = button(on.length > 1 ? "Switch all off" : "Switch it off", allOff, "nd-link"); off.dataset.id = "off"; top.append(off); }
    list.replaceChildren(top, ...(message ? [said] : []), ...ON_TRIAL.map((entry) => {
      const { key, label, say, options } = entry, one = make("div", "nd-trial"), text = make("div", "", say), missing = lacking(entry), chips = make("div", "nd-chips"); one.dataset.trial = key; if (missing) text.append(" ", make("b", "", missing));
      const show = button("Show me an example", () => showExample(key)), copy = button("Copy link", async () => { const link = location.origin + location.pathname + "#trials=" + linkOf([[key, choices[key] || options[0].key]]) + "&show=1"; try { await navigator.clipboard.writeText(link); copy.textContent = "Link copied"; } catch (error) { prompt("Copy this link:", link); } });
      show.dataset.id = "show" + key; copy.dataset.id = "copy" + key; if (canShow(entry)) chips.append(show); chips.append(copy); one.append(make("b", "", label), text, segments(label, [{ key: "off", label: "Off" }, ...options], choices[key] || "off", (option) => choose(key, option)), chips); return one;
    }));
  }

  design.takeTrials(line, list, () => draw()); const first = read(true);
  const follow = ({ wantsList, showsExample }) => { if (showsExample) showExample(showsExample); else if (wantsList) design.openTrials(); };
  return { choice, addressPart, draw, start: () => follow(first), linkChanged: () => { if (!new URLSearchParams(location.hash.slice(1)).has("trials")) return; endExample(); follow(read(false)); } };
}
