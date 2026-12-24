// Trial "limits": the longest trip each place accepts, beside its weight, and what a spot makes of these limits.
// Nothing is cut off and the map stays as it is: the card says which limit a spot does not keep.

// In minutes: finer where a quarter of an hour decides (the way to work), coarser for a long trip.
export const LIMIT_CHOICES = [15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 270, 300, 330, 360, 420, 480, 540, 600, 720];
export const LIMITS_HINT = "“At most”: door to door, including the average wait for the first bus or train.";
export const limitOf = ({ limit }) => (LIMIT_CHOICES.includes(limit) ? limit : 0);

// The choice for one place. timeText(minutes) writes a time; onChange(limit): 0 is no limit.
export function limitRow(place, number, timeText, onChange) {
  const row = document.createElement("label"), choice = document.createElement("select"); row.className = "limitRow"; row.append("at most ", choice);
  choice.setAttribute("aria-label", "Longest trip for place " + number + ", " + place.name);
  for (const minutes of [0, ...LIMIT_CHOICES]) { const option = document.createElement("option"); option.value = String(minutes); option.textContent = minutes ? timeText(minutes) : "no limit"; choice.append(option); }
  choice.value = String(limitOf(place)); choice.onchange = () => onChange(Number(choice.value)); return row;
}
// trips: [{ name, limit, minutes }] of the places with a limit, minutes NaN without a connection. Returns { kept, over }: how many limits
// are kept, and the others with the minutes too many (NaN without a connection), the most first. Whole minutes, as the card shows them.
export function limitsAt(trips) {
  const over = trips.map((trip) => ({ ...trip, tooMany: Math.round(trip.minutes) - trip.limit })).filter(({ tooMany }) => !(tooMany <= 0));
  over.sort((one, other) => (Number.isNaN(other.tooMany) ? Infinity : other.tooMany) - (Number.isNaN(one.tooMany) ? Infinity : one.tooMany) || 0);
  return { kept: trips.length - over.length, over };
}
// The line of the card, as text. nameOf writes a name (the page marks it as not to be translated).
export function limitsLine(trips, timeText, nameOf = (name) => name) {
  if (!trips.length) return "";
  const { kept, over } = limitsAt(trips), isOne = trips.length === 1;
  if (!over.length) return isOne ? "Within the " + timeText(trips[0].limit) + " of " + nameOf(trips[0].name) : "Within " + (trips.length === 2 ? "both" : "all " + trips.length) + " limits";
  const said = over.map(({ name, limit, tooMany }) => (tooMany === tooMany ? timeText(tooMany) + " over the " + timeText(limit) + " of " + nameOf(name) : "no connection for " + nameOf(name))).join("; ");
  return isOne ? said[0].toUpperCase() + said.slice(1) : (kept ? kept + " of " + trips.length + " limits" : trips.length === 2 ? "Neither limit" : "None of the " + trips.length + " limits") + " kept: " + said;
}
