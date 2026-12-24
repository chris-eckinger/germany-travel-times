// Two links for each test person: a random half of the trial switches on, then exactly the others. Every switch is named, because the browser keeps earlier choices.
//   node links.mjs <settings.js of the page> <address of the trial page> <people>
import path from "node:path"; import { pathToFileURL } from "node:url";
const [file, address, people] = process.argv.slice(2), { TRIALS } = await import(pathToFileURL(path.resolve(file)).href);
const link = (on) => address + "#trials=1" + TRIALS.map((entry, i) => "&" + entry.key + "=" + (on[i] ? entry.options.find((option) => option.key !== entry.default).key : entry.default)).join("");
for (let person = 1; person <= Number(people); person++) { const on = TRIALS.map(() => Math.random() < 0.5); console.log(person + " first: " + link(on) + "\n" + person + " then: " + link(on.map((is) => !is))); }
