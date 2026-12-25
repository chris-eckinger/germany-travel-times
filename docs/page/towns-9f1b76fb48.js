// The towns the page knows (listtowns.json, made by prototype/list_towns.py: one rule for all countries), loaded once and only when something first asks for them.
// The file's steps are thousandths of a degree from one town to the next. isCity: from 50,000 people; isSmall: below 20,000 or unknown.
import { downloadJson } from "./data-9f1b76fb48.js?v=9f1b76fb48";

let loading = null;
export function allTowns() {
  if (!loading) loading = downloadJson("listtowns.json").then((found) => {
    const list = [];
    for (const kind of ["cities", "towns", "small"]) {
      let north = 0, east = 0;
      found[kind].names.forEach((name, number) => { north += found[kind].steps[2 * number]; east += found[kind].steps[2 * number + 1]; list.push({ name, latitude: north / 1000, longitude: east / 1000, isCity: kind === "cities", isSmall: kind === "small" }); });
    }
    return list;
  }).catch((error) => { loading = null; throw error; });
  return loading;
}
// For the card, the pictures and the diagrams: from 20,000 people, so that a picture says only roughly where somebody is.
export const largerTowns = async () => (await allTowns()).filter((town) => !town.isSmall);
