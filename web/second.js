// ON TRIAL (second): "What if there were a second meeting place?" The spot tapped first is one meeting place; then each tile shows the average if it were the other one,
// everybody going to the one that is quicker for them. From ideas/fair-division.md, section 9. For long lists the workers do the same (listwork.js).
export const FEWEST_FOR_SECOND = 5;

// known: Map key -> minutes to the first place, Infinity without a connection. A time that is NaN (no connection here) leaves the first place.
export const averageWithFirst = (known) => (times, weights, count, keys) => {
  let sum = 0, all = 0; for (let one = 0; one < count; one++) { const first = known.get(keys[one]), own = times[one], least = own < first ? own : first; if (least === Infinity) return NaN; sum += weights[one] * least; all += weights[one]; }
  return sum / all;
};
// Who would come here: names while they are few, else how many. people: [{ name, here, first }] in minutes.
export function whoComes(people, firstName) {
  const coming = people.filter(({ here, first }) => here < first), rest = people.length - coming.length, names = coming.map(({ name }) => name);
  if (!coming.length) return "Nobody would come here: " + firstName + " is quicker for all.";
  if (!rest) return "All would come here, nobody would go to " + firstName + ".";
  const who = names.length <= 3 && new Set(names).size === names.length ? (names.length > 1 ? names.slice(0, -1).join(", ") + " and " : "") + names[names.length - 1] : coming.length + " of " + people.length;
  return who + " would come here, the other" + (rest > 1 ? " " + rest : "") + " would go to " + firstName + ".";
}
