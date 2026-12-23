// Writes the long-distance buses (150 km or more between the two farthest stops served one after the other) of one kind of day, one per line:
// start, end, first and last stop. Two versions of the data can then be compared line by line.
//     node independent-tests/long_buses.mjs <countries with germany> <weekday|friday|saturday|sunday> <output file>
import fs from "node:fs";
import { load } from "./connections.mjs";
const [names, kind, output] = process.argv.slice(2), data = await load(names.split(","), kind), trips = new Map(), clock = (s) => String(Math.floor(s / 3600)).padStart(2, "0") + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0");
for (let at = 0; at < data.total; at++) { const trip = data.trip[at]; let own = trips.get(trip); if (!own) trips.set(trip, own = { from: data.from[at], leaves: data.leaves[at] }); own.to = data.to[at]; own.arrives = data.arrives[at]; }
const metres = (a, b) => 111320 * Math.hypot(data.latitude[a] - data.latitude[b], (data.longitude[a] - data.longitude[b]) * Math.cos(data.latitude[a] * Math.PI / 180)), lines = new Set();
for (const [trip, own] of trips) if (own.leaves >= 4 * 3600 && own.leaves < 28 * 3600 && metres(own.from, own.to) >= 150000 && data.tripMode[trip] === Number(process.env.MODE || 0)) lines.add([clock(own.leaves), clock(own.arrives), data.nameOf[own.from], data.nameOf[own.to]].join(" | "));
const modes = {}; for (const [trip] of trips) modes[data.tripMode[trip]] = (modes[data.tripMode[trip]] || 0) + 1;
fs.writeFileSync(output, [...lines].sort().join("\n") + "\n"); console.log(kind, lines.size, "long-distance buses; trips by mode", JSON.stringify(modes));
