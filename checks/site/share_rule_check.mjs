// The rule of the trial "share" (web/share.js) on made-up trips: node checks/site/share_rule_check.mjs <served folder with share.js>
import { pathToFileURL } from "node:url"; import path from "node:path"; import { readFileSync } from "node:fs";
const source = readFileSync(path.resolve(process.argv[2], "share.js"), "utf8").replace(/^import .*data\.js";$/m, "const downloadJson = null;");
const { commonWay, shareText } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
let failures = 0; const check = (name, isRight, detail) => { if (!isRight) failures++; console.log((isRight ? "ok      " : "FAILED  ") + name + "  (" + detail + ")"); };
const clock = (text) => { const [hours, minutes] = text.split(":").map(Number); return hours * 3600 + minutes * 60; }, HALF = 4, hub = { station: 1, name: "Mitte, Hauptbahnhof" };       // four steps of 15 seconds: each half of a change is a minute
const pack = (at, end) => [at, end * 128 + 123 - HALF];
// To the hub: [leaves home, at the hub]; from the hub: [leaves the hub, at the spot]; direct: door to door. The way back is the same day seen in a mirror.
const mirror = (time) => clock("24:00") - time, table = (pairs) => new Map([[1, Int32Array.from(pairs.flat())]]);
function run(people, onward, limit, isTowards) {
  const turn = (time) => (isTowards ? time : mirror(time)), toHub = ([leaves, there]) => (isTowards ? pack(-(clock(there) + 60), -clock(leaves)) : pack(mirror(clock(there)) - 60, mirror(clock(leaves)))), onwards = ([leaves, there]) => (isTowards ? pack(clock(leaves) - 60, clock(there)) : pack(-(mirror(clock(leaves)) + 60), -mirror(clock(there))));
  return commonWay({ people: people.map(({ name, direct }) => ({ name, trips: direct.map((trip) => trip.map((time) => turn(clock(time)))).map((trip) => (isTowards ? trip : trip.reverse())) })), tables: people.map(({ legs }) => table(legs.map(toHub))), spotTable: table(onward.map(onwards)), hubs: [hub], limit: turn(clock(limit)), isTowards });
}
const onward = [["11:00", "13:00"], ["12:00", "13:50"]], anna = { name: "Anna", legs: [["9:00", "11:50"]], direct: [["9:00", "13:50"]] }, ben = { name: "Ben", legs: [["10:00", "11:57"]], direct: [["10:00", "13:50"]] };
const sits = { name: "Cem", legs: [["10:30", "11:59"]], direct: [["10:30", "13:50"]] }, misses = { name: "Dora", legs: [["10:30", "11:59"]], direct: [["9:20", "13:50"]] }, early = { name: "Emil", legs: [["9:40", "11:40"]], direct: [["10:00", "13:55"]] }, never = { name: "Finn", legs: [["7:00", "11:00"]], direct: [["9:55", "13:55"]] };
for (const isTowards of [true, false]) {
  const way = isTowards ? "there" : "back", tell = (people) => { const found = run(people, onward, "14:00", isTowards); return [found, shareText(found, isTowards).replace(/\u00a0/g, " ")]; };
  let [found, text] = tell([anna, ben]); check(way + ": both catch the 12:00", found.shared.count === 2 && found.shared.seconds === 110 * 60 && /^Both of you share the (last|first) 1 h 50, (from|to) Mitte Hbf\.$/.test(text), text);
  [found, text] = tell([anna, sits]); check(way + ": whoever sits in the train needs no time to change", found.shared && found.shared.count === 2 && found.shared.seconds === 110 * 60, text);
  [found, text] = tell([anna, misses]); check(way + ": one minute is too short for a change", !found.shared && !found.join && /^Nobody/.test(text), text);
  [found, text] = tell([anna, ben, early]); check(way + ": the third loses 20 minutes", found.shared.count === 2 && found.join.lost === 20 * 60 && /^Two of you .* Or all 3 of you .*, if Emil (leaves 20 min earlier|is home 20 min later)\.$/.test(text), text);
  [found, text] = tell([anna, ben, never]); check(way + ": nearly three hours lost is no offer", found.shared.count === 2 && !found.join && /^Two of you \(Anna and Ben\) share/.test(text), text);
  check(way + ": nobody has a trip by 9:00", run([anna, ben], onward, "9:00", isTowards) === null, "null");
}
console.log(failures ? failures + " FAILED" : "all passed"); process.exit(failures ? 1 : 0);
