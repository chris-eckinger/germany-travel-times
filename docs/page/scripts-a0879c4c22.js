// Questions in Greek or Cyrillic letters: the names of our stations are in Latin ones. "Λονδίνο" is asked as "London", "Прага вокзал" as "Prague", whose main station comes first. The table of
// the towns (townscripts.js) comes only with the first such letter; without it, or for any other word, the question stays as it is, and the address search knows many.
const OTHER_LETTERS = /[\u0370-\u03ff\u1f00-\u1fff\u0400-\u04ff]/, STATION = /^(главный |центральный |жд |ж д |головний |центральна |κεντρικοσ |σιδηροδρομικοσ )*(вокзал|гара|σταθμοσ)$/;
export const scriptKey = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
let names = null, coming = null;
const bringNames = () => (coming = coming || import(new URL("townscripts-a0879c4c22.js?v=a0879c4c22", import.meta.url).href).then(({ TOWN_SCRIPTS }) => { names = new Map(); for (const town of TOWN_SCRIPTS.split(";")) { const [own, ...others] = town.split(","); for (const name of others) names.set(name, own); } }).catch(() => { coming = null; }));
export async function inLatinLetters(question) {
  if (!OTHER_LETTERS.test(question)) return question;
  await bringNames(); if (!names) return question;
  const asked = scriptKey(question);
  for (let end = asked.length; end > 0; end = asked.lastIndexOf(" ", end - 1)) { const own = names.get(asked.slice(0, end)), rest = asked.slice(end).trim(); if (own) return own + (!rest || STATION.test(rest) ? "" : " " + rest); }
  if (asked.length > 3) for (const [name, own] of names) if (name.startsWith(asked)) return own;      // the first letters: the largest town that begins so
  return question;
}
