// Trial "townlist": the names of the towns that lie within the time set under "Show tiles", to be copied into a message.
// Names only: no times, no order but the alphabet, no town set apart. The calculation uses nothing else of the page.

// valueOf(town): its minutes, NaN without a connection, null while they are not there yet.
// Returns { names, missing }: the names by the alphabet, two towns of one name as one line that says so; how many towns have no answer yet.
export function namesWithin(towns, limit, valueOf) {
  const counts = new Map(); let missing = 0;
  for (const town of towns) {
    const value = valueOf(town);
    if (value === null || value === undefined) missing++; else if (value < limit) counts.set(town.name, (counts.get(town.name) || 0) + 1);
  }
  // One order for all countries: a letter with an accent stands with the plain one (Ålesund under A, Łódź under L), names of several words go word by word (Ash Vale before Ashford), and "’s-Hertogenbosch" stands under H.
  const { compare: order } = new Intl.Collator("en"), bare = (name) => name.replace(/^['’]s[- ]/, ""), compare = (one, other) => order(bare(one), bare(other));
  return { names: [...counts].sort(([one], [other]) => compare(one, other)).map(([name, count]) => (count > 1 ? name + " (" + count + " towns)" : name)), missing };
}
