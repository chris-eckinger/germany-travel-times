// Texts on a page that the visitor's browser may be translating. Such a browser takes the texts out of the page and puts its own in, a moment after they appear.
// So a text that has not changed is not written again (it would fall back to English until the translator has come round), what stands on the page is never read
// back as if it were still what was written, and the names of places inside a sentence are marked, or "Nice" and "Reading" would become words.
const written = new WeakMap();
let namesNow = () => [], known = "", pattern = null;
// names: gives the names a sentence may contain at the moment.
export function useNames(names) { namesNow = names; }
export const escapeText = (text) => text.replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[character]));
// A name in HTML.
export const nameText = (name) => "<span translate=\"no\">" + escapeText(name) + "</span>";
// Marks the names in a sentence that is HTML already. Only whole words count, and nothing inside a tag.
export function markNames(html) {
  const names = [...new Set(namesNow().filter((name) => name && name.length > 1))].map(escapeText).sort((one, other) => other.length - one.length), key = names.join("\n");
  if (key !== known) {
    // Before the names: what is marked already, and tags. No looking back in the pattern: Safari before 16.4 cannot do that.
    known = key; pattern = names.length ? new RegExp("(<span[^>]*translate=\"no\"[^>]*>[^<]*</span>|<[^>]*>)|(^|[^\\p{L}\\p{N}])(" + names.map((name) => name.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&")).join("|") + ")(?![\\p{L}\\p{N}])", "gu") : null;
  }
  return pattern ? html.replace(pattern, (found, marked, before, name) => marked || before + "<span translate=\"no\">" + name + "</span>") : html;
}
// Returns whether anything was written.
export function writeHtml(box, html) {
  if (written.get(box) === html && (!html || box.hasChildNodes())) return false;
  written.set(box, html); box.innerHTML = html; return true;
}
export const writeText = (box, text) => writeHtml(box, markNames(escapeText(text)));
