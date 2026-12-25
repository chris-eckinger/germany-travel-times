// The list of towns in the new design: every town whose tile is in colour on the whole map, the quickest first. This file is what one sees of it; the rows and their times come from web/townlist.js,
// the words from towntext.js. Loaded when somebody opens the list for the first time.
// page: { box, towns (townlist.js: open, close, state, rows, want, ready, places), copyBoth, view(isShared): as in towntext.js, with the names as on the page or as they are given to others, done: the button that closes, markedTiles(): a Set, mark(town), goTo(town): true when the list stays open beside the card, isPhone }
import { chatText, MOST_NAMED, placesText, sizeText, tableCells, timeText } from "./towntext-76e1e2b537.js?v=76e1e2b537";

const AT_ONCE = 40, NEAR = 600, CHOICES = [10, 50, Infinity], SAYS_COPIED = 2500, SAYS_WAITING = 700;
const make = (tag, className = "", text = "") => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, act, className = "") => { const one = make("button", className, text); one.type = "button"; one.onclick = act; return one; };
const write = (one, text) => { if (one.textContent !== text) one.textContent = text; };
const many = (number) => number.toLocaleString("en");

export function createTownPanel(page) {
  const { towns } = page, list = make("ol", "nt-list"), note = make("div", "nt-note"), foot = make("div", "nt-foot"), choice = make("div", "nt-choice"), segments = make("div", "segments");
  let isOpen = false, rows = [], drawn = [], number = CHOICES[0], back = null, copied = 0, ask = 0, isReady = false, cameBackTo = null, readyFor = "", turn = 0, waitsSince = 0, seen = [], here = null;
  list.tabIndex = -1; list.setAttribute("aria-label", "Towns, the quickest first"); note.setAttribute("role", "status"); segments.setAttribute("role", "group"); segments.setAttribute("aria-label", "How many towns to copy");
  choice.append(make("span", "", "Copy"), segments); for (const one of CHOICES) { const text = one < Infinity ? String(one) : "all", part = button(text, () => { number = one; draw(); }); part.dataset.number = text; segments.append(part); }
  const copy = button("", copyNow, "nt-copy"); foot.append(choice); page.done.prepend(copy); page.box.append(list, note, foot);      // the message below the list: above it, it would move the rows

  // ---- The rows. An element stays with its town; only words that change are written.
  function rowElement() {
    const item = make("li"), go = button("", () => leaveFor(item.row), "nt-go"), top = make("span", "nt-top"), name = make("b"), region = make("small"), time = make("b", "nt-time"), own = make("span", "nt-own"), size = make("span", "nt-size"), star = button("", () => page.mark(item.row.town), "nt-star");
    name.translate = false; own.translate = false; const title = make("span", "nt-name"); title.append(name, region); top.append(title, time); go.append(top, own, size); item.append(go, star);
    item.fill = (row, view, marked) => {
      // Until the times of a row are there its line only keeps their room.
      item.row = row; const { town } = row, isMarked = marked.has(town.tile), isExact = row.isExact && (view.names.length < 2 || row.times);
      write(name, town.name); write(region, town.region ? " " + town.region : ""); write(time, timeText(row.time)); time.classList.toggle("isSoon", !row.isExact); own.hidden = view.names.length < 2; const isKnown = Boolean(placesText(row, view)); own.classList.toggle("isSoon", !isKnown); write(own, placesText(isKnown ? row : { times: view.names.map(() => row.time) }, view)); write(size, sizeText(town));
      write(star, isMarked ? "★" : "☆"); star.setAttribute("aria-pressed", String(isMarked)); const says = "Mark " + town.name; if (star.getAttribute("aria-label") !== says) star.setAttribute("aria-label", says); item.classList.toggle("isMarked", isMarked); showHere(item); go.setAttribute("aria-busy", String(!isExact));
    };
    return item;
  }
  // The town whose card is open beside the list.
  const showHere = (item) => { const isHere = item.row.town === here; item.classList.toggle("isHere", isHere); if (isHere) item.querySelector(".nt-go").setAttribute("aria-current", "true"); else item.querySelector(".nt-go").removeAttribute("aria-current"); };
  const more = () => { if (drawn.length < rows.length && list.scrollTop + list.clientHeight > list.scrollHeight - NEAR) drawRows(drawn.length + AT_ONCE); };
  // The row at the upper edge stays where it is when others come in above it; after the way back it is the row one came back to, until the visitor scrolls.
  function drawRows(wanted) {
    const view = page.view(), marked = page.markedTiles(), edge = list.scrollTop, held = cameBackTo && drawn.find((item) => item.row.town === cameBackTo) || edge > 4 && drawn.find((item) => item.offsetTop + item.offsetHeight > edge), heldAt = held ? held.offsetTop - edge : 0, before = new Map(drawn.map((item) => [item.row.town, item]));
    if (held) wanted = Math.max(wanted, rows.findIndex((row) => row.town === held.row.town) + AT_ONCE);
    const next = rows.slice(0, Math.max(AT_ONCE, wanted)).map((row) => { const item = before.get(row.town) || rowElement(); before.delete(row.town); item.fill(row, view, marked); return item; });
    for (const item of before.values()) item.remove();
    next.forEach((item, at) => { if (list.children[at] !== item) list.insertBefore(item, list.children[at] || null); }); drawn = next;
    if (held && held.isConnected && held.offsetTop - list.scrollTop !== heldAt) list.scrollTop = held.offsetTop - heldAt;
    wantSeen();
  }
  // On a phone the times of every place in every town would take too much memory with a long list: "all" then has them only for the rows in view.
  const isShort = (view) => page.isPhone && number === Infinity && view.names.length > MOST_NAMED && !markedRows().length;
  const wantSeen = () => { cancelAnimationFrame(ask); ask = requestAnimationFrame(() => { if (!isSeen() || !drawn.length) return; const from = list.scrollTop - 200, to = list.scrollTop + list.clientHeight + 400; seen = drawn.filter((item) => item.offsetTop + item.offsetHeight > from && item.offsetTop < to).map((item) => item.row); if (seen.length) towns.want(seen); }); };
  for (const name of ["wheel", "touchstart", "pointerdown", "keydown"]) list.addEventListener(name, () => { cameBackTo = null; }, { passive: true });
  list.addEventListener("scroll", () => { more(); wantSeen(); }, { passive: true });

  // ---- Copying: the marked towns of the list, or the first so many
  const markedRows = () => { const marked = page.markedTiles(); return marked.size ? rows.filter((row) => marked.has(row.town.tile)) : []; };
  const toCopy = () => { const marked = markedRows(); return { isMarked: marked.length > 0, rows: marked.length ? marked : rows.slice(0, number) }; };
  // Asked for once; again only after something has changed (heard).
  const heard = () => { readyFor = ""; draw(); };
  function drawFoot() {
    const { isMarked, rows: wanted } = toCopy(), count = wanted.length; foot.hidden = copy.hidden = !rows.length; choice.hidden = isMarked;
    for (const part of segments.children) { const isOn = part.dataset.number === (number < Infinity ? String(number) : "all"); part.classList.toggle("on", isOn); part.setAttribute("aria-pressed", String(isOn)); }
    const said = isMarked ? (count === 1 ? "Copy the marked town" : "Copy the " + many(count) + " marked") : count === rows.length ? (count === 1 ? "Copy the town" : "Copy all " + many(count)) : "Copy the first " + many(count); if (!copied) write(copy, isMarked ? said : "Copy"); if (copied || isMarked) copy.removeAttribute("aria-label"); else copy.setAttribute("aria-label", said);      // the choice beside it says how many
    // What is copied has exact times, and they have to be there before the button is pressed: a browser only lets a page copy during the press itself.
    const { isDone } = towns.state(), view = page.view(), isLess = isShort(view), isExact = (row) => row.isExact && (view.names.length < 2 || row.times || isLess && !seen.includes(row)); isReady = count > 0 && isDone && wanted.every(isExact); copy.disabled = !isReady; if (isReady || !isDone) waitsSince = 0; else if (!waitsSince) { waitsSince = performance.now(); setTimeout(() => { if (isSeen()) drawFoot(); }, SAYS_WAITING); }
    if (!copied && waitsSince && performance.now() - waitsSince >= SAYS_WAITING - 5) copy.removeAttribute("aria-label"), write(copy, count === 1 ? "Getting its times…" : isLess ? "Getting the times…" : "Getting the times of " + many(count) + "…");
    const key = wanted.length + (wanted.length ? wanted[0].town.name + wanted[count - 1].town.name : "") + isMarked + isDone; if (count && isDone && !isReady && key !== readyFor) { readyFor = key; const now = ++turn; Promise.resolve(towns.ready(isLess ? seen : wanted)).then(() => { if (now === turn) draw(); }, () => {}); }
  }
  async function copyNow() {
    const { isMarked, rows: wanted } = toCopy(), view = page.view(true); if (!isReady) return;
    const isThere = await page.copyBoth({ text: chatText(wanted, view, { listed: rows.length, isMarked }), cells: tableCells(wanted, view) }).catch(() => false);
    clearTimeout(copied); copy.removeAttribute("aria-label"); write(copy, isThere ? "Copied" : "Copying did not work here"); copied = setTimeout(() => { copied = 0; drawFoot(); }, SAYS_COPIED);
  }

  // While a town's card is open the list is out of sight but goes on: the way back finds it as it was.
  const isSeen = () => isOpen && list.checkVisibility();
  function draw() {
    if (!isSeen()) return; const { isLoaded, isDone, failure } = towns.state(); rows = towns.rows(); if (!isDone) rows = rows.filter((row) => row.time < Infinity);      // they would stand on top while the quick ones are still being worked out
    drawRows(drawn.length);
    write(note, failure || (!isLoaded ? "Loading the towns…" : !isDone ? "Still calculating: more towns are coming, and the order can change." : !rows.length ? "No town is in colour. The filters leave them all out." : isShort(page.view()) ? "In the copy: each place’s times only for the rows in view." : ""));
    drawFoot();
  }
  // ---- To a town and back to its row
  function leaveFor(row) { const item = drawn.find((one) => one.row === row); back = { town: row.town, below: item ? item.offsetTop - list.scrollTop : 0 }; if (page.goTo(row.town)) back = null; }
  return {
    isAway: () => Boolean(back),
    open() { if (!isOpen) { isOpen = true; readyFor = ""; towns.open(heard); } draw(); if (back) return; cameBackTo = null; list.scrollTop = 0; wantSeen(); list.focus({ preventScroll: true }); },
    // The same row at the same height, also when others have come in above it meanwhile.
    comeBack() {
      if (!back) return; const { town, below } = back; back = null; const at = rows.findIndex((row) => row.town === town); if (at < 0) return; if (at >= drawn.length - 8) drawRows(at + AT_ONCE);
      const item = drawn[at]; list.scrollTop = item.offsetTop - below; cameBackTo = town; item.querySelector(".nt-go").focus({ preventScroll: true });
    },
    close() { if (isOpen) { isOpen = false; towns.close(); } }, forget() { back = null; }, opened(town) { if (here === town) return; here = town; drawn.forEach(showHere); }, draw,
  };
}
