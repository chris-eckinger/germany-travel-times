"""Trial "now": python3 -I planisphere.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
A planisphere is first turned to today's date and the hour. "Now" stands before the kinds of day and shows trips that set out in the hour that runs
(from a quarter to on, the next one), on today's kind of day. It is a part of the day for the moment only: it is not kept and changes nothing the
visitor has set. Every hour is in the results already, so on the same kind of day nothing is calculated anew."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "now", label: "Now", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button before Mon–Thu" }], default: "off", look: "Press Now: is it clear which trips the map then shows?" },'
code = '''// Trial "now": a part of the day for the moment, always the last one, and what was chosen before it. Clock and day are those of the timetables.
let beforeNow = null;
const nowPart = () => state.dayparts.find((daypart) => daypart.isNow) || null;
function momentNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone: "Europe/Berlin", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(Date.now() + 15 * 60000)).map((part) => [part.type, part.value]));
  return { hour: Number(parts.hour), kindOfDay: { Fri: "friday", Sat: "saturday", Sun: "sunday" }[parts.weekday] || "weekday" };
}
// Takes the moment away again. What was set before comes back, except what the visitor chooses instead.
function endNow(isKindKept) {
  if (!nowPart()) return;
  state.dayparts = state.dayparts.filter((daypart) => !daypart.isNow); state.activeDaypart = beforeNow.activeDaypart;
  if (!isKindKept) state.kindOfDay = beforeNow.kindOfDay;
  beforeNow = null;
}
function startNow() {
  endNow();
  const { hour, kindOfDay } = momentNow();
  beforeNow = { kindOfDay: state.kindOfDay, activeDaypart: state.activeDaypart };
  state.dayparts = [...state.dayparts, { name: "leaving " + hour + ":00\\u2013" + (hour + 1) + ":00", hours: [hour], weight: 1, isNow: true }];
  state.activeDaypart = state.dayparts.length - 1; state.kindOfDay = kindOfDay;
}
// Whoever comes back to the page later gets the hour that runs then.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !nowPart()) return;
  const { hour, kindOfDay } = momentNow();
  if (nowPart().hours[0] !== hour || state.kindOfDay !== kindOfDay) { startNow(); renderDayparts(); switchesChanged(); }
});
'''
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ('(the others have weight 0)" : "") + ", " + kindLabel(state.kindOfDay)', '(the others have weight 0)" : "") + ", " + (nowPart() ? "now, " : "") + kindLabel(state.kindOfDay)'),
  ("function persist() {", code + "function persist() {"),
  ("kindOfDay: setAside.kindOfDay || state.kindOfDay, ticketMode: setAside.ticketMode || state.ticketMode, filterMinutes", "kindOfDay: setAside.kindOfDay || (beforeNow || state).kindOfDay, ticketMode: setAside.ticketMode || state.ticketMode, filterMinutes"),
  ("dayparts: state.dayparts, nightApart: true, activeDaypart: state.activeDaypart,", "dayparts: state.dayparts.filter((daypart) => !daypart.isNow), nightApart: true, activeDaypart: (beforeNow || state).activeDaypart,"),
  ("const kindOfDay = setAside.kindOfDay || state.kindOfDay, ticketMode", "const kindOfDay = setAside.kindOfDay || (beforeNow || state).kindOfDay, ticketMode"),
  ("standardDaypartName(state.dayparts[state.activeDaypart]);", "standardDaypartName(state.dayparts[(beforeNow || state).activeDaypart]);"),
  ("  state.direction = chosen(DIRECTIONS, linked.get(\"direction\"));", "  endNow(); state.direction = chosen(DIRECTIONS, linked.get(\"direction\"));"),
  ('(nightCounts() ? ", nights included"', '(nowPart() ? ", " + nowPart().name : nightCounts() ? ", nights included"'),
  ('renderSwitch(element("kindOfDaySwitch"), KINDS_OF_DAY, state.kindOfDay, (key) => { delete setAside.kindOfDay; state.kindOfDay = key; switchesChanged(); });',
   '''const isNowOffered = trialChoice("now") === "on";
  if (!isNowOffered && nowPart()) { endNow(); renderDayparts(); }
  renderSwitch(element("kindOfDaySwitch"), isNowOffered ? [{ key: "now", label: "Now" }, ...KINDS_OF_DAY] : KINDS_OF_DAY, nowPart() ? "now" : state.kindOfDay, (key) => {
    if (key === "now") startNow(); else { endNow(); delete setAside.kindOfDay; state.kindOfDay = key; }
    renderDayparts(); switchesChanged();
  });
  let note = document.getElementById("nowNote");
  if (!note) { note = document.createElement("div"); note.id = "nowNote"; note.className = "note"; element("kindOfDaySwitch").after(note); }
  note.hidden = !nowPart();
  note.textContent = nowPart() ? "Trips that set out between " + nowPart().hours[0] + ":00 and " + (nowPart().hours[0] + 1) + ":00 on an ordinary day (" + kindLabel(state.kindOfDay) + "). Delays, closures and holidays are not in it." : "";'''),
  ("button.onclick = () => { state.activeDaypart = index; persist(); renderDayparts(); refreshValues(); focusAgain(bar, \".on\"); };",
   "button.onclick = () => { if (nowPart() && !(state.dayparts[index] || {}).isNow) { endNow(true); renderSwitches(); } state.activeDaypart = index; persist(); renderDayparts(); refreshValues(); focusAgain(bar, \".on\"); };"),
  ("add.onclick = () => { state.dayparts.push(", "add.onclick = () => { endNow(true); renderSwitches(); state.dayparts.push("),
  ("  editor.hidden = state.activeDaypart < 0; hint.hidden = state.activeDaypart >= 0;\n  if (state.activeDaypart < 0) return;",
   '''  editor.hidden = state.activeDaypart < 0 || Boolean(nowPart()); hint.hidden = state.activeDaypart >= 0;
  if (editor.hidden) return;'''),
 ]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as file: file.write('\n#kindOfDaySwitch button { padding-left: 2px; padding-right: 2px; }\n')
