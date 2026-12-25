// The page as one sentence in four lines, each of which opens its setting: Where from? When? How? Which areas? On tablets and laptops the bar on the left is wide
// enough to have all four open at once, one under the other (isWide): there the lines are not needed, and only "⋯" opens and closes.
// It takes the elements of the page as they are, with all they do, and puts them under the line they belong to; what it draws itself is the frame, the words of the lines, the small state
// of the phone, the "i" with the sources and the list of gaps. page: what main.js hands over (designParts). The looks are in newdesign.css.
import { tripPicker, hoursInLine, PRESETS } from "./newpicker-7afbe8271d.js?v=7afbe8271d";
import { sameHours } from "./when-7afbe8271d.js?v=7afbe8271d";
import { createListPanel } from "./listpanel-7afbe8271d.js?v=7afbe8271d";
import { KINDS_OF_DAY } from "./settings-7afbe8271d.js?v=7afbe8271d";

const SIGNS = {
  who: '<path d="M9 20s-5.500-5-5.500-9.500a5.500 5.500 0 0111 0C14.500 15 9 20 9 20z"/><circle cx="9" cy="10.300" r="1.800"/><path d="M15 4.300a5 5 0 015.500 5c0 3.700-3.500 7.700-5 9.200"/>',
  when: '<path d="M20 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v11a2 2 0 002 2h5M4 10h16M8 3v4M16 3v4"/><circle cx="17" cy="17" r="4.500"/><path d="M17 14.800V17l1.500 1"/>',
  how: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M8 21l2-4M16 21l-2-4"/>', show: '<path d="M3.500 5h17l-6.500 8v6l-4 2v-8z"/>' };
const LOCATION = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#256fc9" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="1.800" fill="#256fc9"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/></svg>';
const BLACK_I = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.500" fill="#0b0b0b"/><path d="M10 9v5M10 5.800v.1" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/></svg>';
const sign = (key) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + SIGNS[key] + "</svg>";
const LINES = ["who", "when", "how", "show"];
const HEADINGS = { who: "Where from?", when: "When?", how: "How?", show: "Which areas?", more: "More", towns: "Towns" };
const HINTS = { who: "Add a place here, or tap the map.", show: "The rest of the map turns grey.", more: "What you rarely need.", towns: "Every town in colour on the whole map, the quickest first." };
const SOURCES_STAND = 5000, BUSY_SHOWS_AFTER = 400, PULL = 24, LONGEST_NAMES = 34, LONGEST_ANSWER = 14, NARROW = 360;
// Countries where whole kinds of transport are missing, so that a sentence stands in the legend while the middle of the map lies there (coverage.js has the sentences).
const WIDE_GAPS = ["slovakia", "romania", "iceland", "spain"];

const make = (tag, className = "", text = "") => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, act, className = "") => { const one = make("button", className, text); one.type = "button"; one.onclick = act; return one; };
const write = (one, text) => { if (one.textContent !== text) one.textContent = text; };

export function createDesign(page) {
  const { state, element, narrowScreen } = page, root = document.documentElement, panel = element("panel"), legend = element("legend");

  let open = "", isSmall = false, sourcesStand = true, whenView = null, picker = null, hadPlaces = false, busyTimer = 0, part = "", closer = null;
  const lowScreen = matchMedia("(max-height: 500px) and (min-width: 701px)"), smallField = matchMedia("(max-width: 359.9px), (max-height: 500px)");      // low: a phone held sideways, with the bar on the left
  const isPhone = () => narrowScreen.matches, isWide = () => !isPhone() && !lowScreen.matches, places = () => (page.isExample() ? [] : state.places), one = () => places().length === 1;

  // ---- The frame: search with "My location" in the field and "⋯", then the lines, each followed by its setting
  const field = make("div", "nd-field"), more = button("⋯", () => show(open === "more" ? "" : "more"), "nd-more"); more.setAttribute("aria-label", "More"); more.setAttribute("aria-expanded", "false"); more.setAttribute("aria-controls", "nd-more");
  element("locateButton").innerHTML = LOCATION; element("searchInput").before(field); field.append(element("searchInput"), element("locateButton")); field.after(more);
  // The box stands in the page from the start: what lies outside it is not found by its id.
  const tools = {}, lines = {}, small = {}, box = make("div", "nd-lines"), foot = (text = "") => { const row = make("div", "nd-end"), said = make("span", "", text); row.append(said, button("Done", () => show(""), "nd-done nd-close")); return { row, said }; };
  element("panelHeader").after(box);
  const tool = (key, ...inside) => { const one = make("section", "nd-tool"), head = make("div", "nd-head"), title = make("h2", "", HEADINGS[key]), hint = make("span", "", HINTS[key] || ""); one.dataset.tool = key; one.id = "nd-" + key; title.id = "nd-title-" + key; one.setAttribute("aria-labelledby", title.id); one.hidden = true; if (SIGNS[key]) head.innerHTML = sign(key); head.append(title, hint); box.append(one); one.append(head, ...inside); tools[key] = one; return one; };
  const lineOf = (key) => { const one = button("", () => show(open === key ? "" : key), "nd-line"), text = make("span"), arrow = make("i", "", "▼"); one.innerHTML = sign(key); arrow.setAttribute("aria-hidden", "true"); one.append(text, arrow); one.setAttribute("aria-controls", "nd-" + key); lines[key] = { one, text, arrow }; return one; };

  const howFoot = foot(), showFoot = foot();
  const removeAll = element("placesClear"), who = tool("who"), whoTitle = who.querySelector("h2"), whoHint = who.querySelector(".nd-head span"), turnAround = element("directionSwitch"); removeAll.textContent = "Remove all";
  const lists = createListPanel(page, { head: whoTitle, hint: whoHint, above: ["directionSwitch", "heldBackNote", "awayNote"].map(element), placesList: element("placesList"), removeAll, copyLink: element("listLink"), close: () => show(""), addPlace: () => { if (isPhone()) show(""); element("searchInput").focus(); }, measure: () => measure() }); who.append(lists.box);
  // The box to tick, as a button.
  const longer = element("longerChanges"), changeRow = make("div", "nd-chips"), change = button("Count each change as 15 min extra", () => longer.click()); changeRow.append(change);
  const when = tool("when", element("holidayNote"), element("whenBox")), how = tool("how", element("acrossSwitch"), element("ticketSwitch"), element("ticketNote"), changeRow, howFoot.row);
  const travel = document.querySelector(".filterRow"), each = make("div", "nd-each"), areas = make("div", "nd-many"); element("filterName").textContent = "Travel time"; element("residentsName").textContent = "People within 1 km";
  areas.append(travel, element("residentsSection"), element("townSection"), element("placeRangesButton"), each, element("filterGuide")); const showing = tool("show", areas, showFoot.row), showHint = showing.querySelector(".nd-head span");

  // Behind "⋯": what is rarely needed, as rows with a line of explanation. Each opens in the same place, with the way back at the foot. A row is there only while its part has something to show.
  // The countries, the calculations with their seconds and the list of towns are not moved here: they stay out of sight in the panel of index.html.
  const legal = [...element("aboutSection").querySelectorAll(".note")].pop(), saved = make("div", "nd-saved"), savedText = make("p"), savedDelete = element("storedDelete"), gaps = make("div", "nd-gaps"), posterNote = make("p", "nd-partNote"), pictureHome = make("div"), about = make("div");
  saved.append(savedText, savedDelete); gaps.tabIndex = 0; gaps.setAttribute("aria-label", "How good are the times, country by country"); posterNote.setAttribute("role", "status"); about.append(legal, element("aboutSection"));
  const parts = {
    picture: ["Save as picture", "The map with your places and the colours", pictureHome], print: ["Print", "One page: map, places, settings", null, () => { show(""); page.print(); }],
    poster: ["Poster or 3D print", "Files for a print shop or a 3D printer", null, () => page.takeAway({ note: posterNote, onOpen: () => show(""), onClose: () => more.focus({ preventScroll: true }) })],
    hear: ["Hear the map", "The travel time as notes of a harp", element("hearRow")], gaps: ["How good are the times?", "What is missing, country by country", gaps], about: ["Sources and about", "Timetables, maps, legal notice, privacy", about],
    stored: ["Saved results", "So your places open faster next time", saved], trials: ["Trials", "What is being tried out", make("div")] }, partRows = {}, partBoxes = {};
  const rest = make("div", "nd-moreRows"), partArea = make("div", "nd-parts"), moreFoot = foot(), backToMore = button("‹ More", () => openPart(""), "nd-back"), moreTool = tool("more", rest, partArea, moreFoot.row), [moreTitle, moreHint] = moreTool.firstChild.children; moreTitle.tabIndex = -1; moreFoot.said.replaceWith(backToMore);
  for (const [key, [name, line, content, act]] of Object.entries(parts)) {
    const row = partRows[key] = button("", act || (() => openPart(key)), "nd-moreRow"), words = make("span"), arrow = make("i", "", "›"); arrow.setAttribute("aria-hidden", "true"); words.append(make("b", "", name), make("small", "", line)); row.append(words, arrow); rest.append(row);
    if (content) { const inside = partBoxes[key] = make("div"); inside.hidden = true; inside.append(content); partArea.append(inside); }
  }
  rest.append(posterNote);
  let drawTrials = () => {}, hasTrials = false;      // trials.js: its list says how many places there are now
  function openPart(key) {
    const before = part; part = key; for (const name of Object.keys(partBoxes)) partBoxes[name].hidden = name !== part; rest.hidden = Boolean(part); backToMore.hidden = !part; write(moreTitle, part ? parts[part][0] : HEADINGS.more); write(moreHint, part ? part === "stored" || part === "gaps" ? "" : parts[part][1] : HINTS.more);
    if (part === "gaps") writeGaps(); if (part === "trials") drawTrials(); if (part === "stored") page.askSaved(); drawMore(); moreTool.scrollTop = 0; measure();
    if (open === "more" && before !== part) { if (!isPhone()) moreTool.scrollIntoView({ block: "nearest" }); (part ? moreTitle : partRows[before]).focus({ preventScroll: true }); }
  }
  // What is hidden inside has nothing to show: no picture without a place, no trials on the page for everyone.
  function drawMore() { const picture = element("pictureRow"); if (picture && picture.parentElement !== pictureHome) { pictureHome.append(picture); picture.style.marginTop = ""; } partRows.picture.hidden = !picture || picture.hidden; partRows.poster.hidden = !places().length; partRows.hear.hidden = element("hearRow").hidden; partRows.trials.hidden = !hasTrials; if (part && partRows[part].hidden) openPart(""); }
  function drawSaved(count, isKept) {
    savedText.textContent = !isKept ? "This browser keeps no results between visits: its storage is switched off or not available." : !count ? "No results are kept in this browser yet. They come by themselves, so your places open faster next time." : count === 1 ? "1 result is kept in this browser, so your place opens at once next time. Nobody else can see it." : count + " results are kept in this browser, so your places open at once next time. Nobody else can see them.";
    savedDelete.hidden = !count; savedDelete.textContent = count === 1 ? "Delete it" : "Delete all " + count;
  }

  // The list of towns (townpanel.js): the way in is the last line of the legend; a town opens its card, with the way back in its head.
  const townBox = make("div", "nd-towns"), townsLine = button("", () => (open === "towns" ? show("") : openTowns()), "nd-townsLine"), townBack = button("‹ Towns", backToTowns, "nd-townBack"); let townPanel = null, isAway = false, comesFromTowns = false, townTurn = 0;
  const townFoot = foot(); townFoot.said.remove(); townFoot.row.classList.add("nt-end"); tool("towns", townBox, townFoot.row); townsLine.append(make("span", "", "Towns as a list"), make("i", "", "›")); townsLine.hidden = townBack.hidden = true; townsLine.setAttribute("aria-expanded", "false"); townsLine.setAttribute("aria-controls", "nd-towns"); townBack.setAttribute("aria-label", "Back to the list of towns"); element("selectionName").before(townBack);
  async function openTowns() {
    leaveTowns(); page.towns.leaveCard(); show("towns"); if (!townPanel) { townBox.textContent = "Loading the towns…"; try { townPanel = await page.towns.panel(townBox, townFoot.row, goToTown); townBox.firstChild.remove(); } catch (error) { console.error(error); townBox.textContent = "The towns did not load. Close this and open it again."; return; } }
    if (open === "towns") townPanel.open();
  }
  const fillsBar = (key) => key === "more" || key === "towns", leavesTowns = () => { if (townPanel && !townPanel.isAway()) townPanel.close(); };      // in the wide bar these two stand in place of the settings
  // Beside the wide bar the card stands on the map: there the list stays open, with the open town marked (true: it stays).
  function goToTown(town) {
    const stays = isWide(), turn = ++townTurn; comesFromTowns = true; if (stays) townPanel.opened(town); else { isAway = true; show("", true); makeSmall(true); }
    page.towns.goTo(town).finally(() => { if (turn !== townTurn) return; comesFromTowns = false; if (element("selectionCard").hidden) { leaveTowns(); townPanel.opened(null); } }); return stays;
  }
  function leaveTowns() { if (!isAway) return; isAway = false; townBack.hidden = true; if (townPanel) { townPanel.forget(); if (open !== "towns") townPanel.close(); } }
  function backToTowns() { isAway = false; townBack.hidden = true; page.towns.leaveCard(); show("towns"); townPanel.open(); townPanel.comeBack(); }
  // The card shows another spot, or none: there is no way back any more.
  function cardDrawn(isFromTowns) { if (isFromTowns && isAway) townBack.hidden = false; else if (!comesFromTowns) leaveTowns(); if (!isFromTowns && !comesFromTowns && townPanel) townPanel.opened(null); }

  const grab = button("", () => makeSmall(!isSmall), "nd-grab"); grab.append(make("i"));
  const first = button("", () => element("searchInput").focus(), "nd-zero"); first.innerHTML = sign("who") + "<span><b>Where from?</b>Search, or tap the map, to add your first place</span>";
  const firstRow = make("div", "nd-chips nd-first"); firstRow.append(button("Open a list", () => { show("who"); lists.go("lists"); measure(); }));
  const cols = make("div", "nd-cols"); for (const key of LINES) { const one = button("", () => show(key)), answer = make("b"); one.innerHTML = sign(key); one.append(make("small", "", HEADINGS[key]), answer); cols.append(one); small[key] = answer; }
  box.append(moreTool, tools.towns, grab, first, firstRow); for (const key of LINES) box.append(lineOf(key), tools[key]); box.append(cols);

  // ---- The legend: one message under the colours, what is grey, and the "i"
  const busy = make("div", "nd-busy"), told = make("div", "nd-told"), toldText = make("span"), toldStrong = make("b"), toldMore = make("span"), toldButton = button("", () => { const now = page.message(); if (now && now.run) { toldButton.disabled = true; now.run(); setTimeout(() => { toldButton.disabled = false; }, 1500); } }, "nd-ring"), running = make("div", "nd-running"), grey = make("div", "nd-grey"), greyField = make("i"), greyText = make("span"), land = make("div", "nd-land"), credits = make("div", "nd-credits"), creditText = make("div"), info = button("", () => standSources(!sourcesStand), "nd-i");
  legend.append(grey, busy, land, townsLine, credits); credits.append(creditText, info); busy.hidden = grey.hidden = land.hidden = true; told.setAttribute("role", "status"); toldText.append(toldStrong, " ", toldMore); told.append(toldText, toldButton); told.hidden = true; busy.before(told); busy.append(element("statusLine"), element("progressBar")); running.append(make("i")); running.setAttribute("role", "progressbar"); running.setAttribute("aria-label", "Calculating"); running.hidden = true; panel.prepend(running); grey.append(greyField, greyText);
  info.innerHTML = BLACK_I; info.setAttribute("aria-label", "Sources"); creditText.append(make("div", "", "Door to door, with walking and waiting."), element("legendCredits")); element("creditsButton").textContent = "all sources";
  function standSources(isWanted) { sourcesStand = isWanted; credits.classList.toggle("isFolded", !sourcesStand); info.setAttribute("aria-expanded", String(sourcesStand)); }
  standSources(true); setTimeout(() => standSources(false), SOURCES_STAND);

  // On a phone the legend and the "i" stand on the panel, on a laptop on the map.
  // In the wide bar the choices with one row to spare stand beside the heading or beside each other.
  const direct = turnAround.nextElementSibling, pair = make("div", "nd-pair"), whenAbout = button("Timetables of January 2027", () => { const isOn = tools.when.classList.toggle("tellsMore"); whenAbout.setAttribute("aria-expanded", String(isOn)); }, "nd-link nd-aboutTimes"); whenAbout.setAttribute("aria-expanded", "false");
  how.querySelector(".nd-head").after(pair); pair.append(element("acrossSwitch"), element("ticketSwitch")); tools.when.querySelector(".nd-head").append(whenAbout);
  let wasWide = false;
  function settleBar() {
    const wide = isWide(); root.classList.toggle("nd-wide", wide); if (wide === wasWide) return; wasWide = wide;
    if (wide) { whoHint.after(turnAround); how.querySelector(".nd-head").append(changeRow); } else { direct.before(turnAround); howFoot.row.before(changeRow); }
    if (!wide && open === "towns" && !element("selectionCard").hidden) show("", true);      // a phone has no room for the list and a card
    if (!fillsBar(open)) { open = ""; root.classList.remove("nd-open"); lists.close(); } for (const key of LINES) { tools[key].hidden = !wide || fillsBar(open); lines[key].one.classList.remove("on"); lines[key].one.setAttribute("aria-expanded", "false"); write(lines[key].arrow, "▼"); }
    if (picker) { if (wide) picker.open(true); else picker.close(true); }
  }
  function settle() {
    settleBar();
    if (isPhone()) { panel.prepend(legend); legend.append(credits); } else { if (lowScreen.matches) { panel.after(legend); element("tooltip").before(credits); } else element("tooltip").before(legend, credits); isSmall = false; }
    element("searchInput").placeholder = smallField.matches ? "Search a place" : "Search address or place";
    draw(); measure();
  }
  // How much of the map the panel covers, for what stands at the lower edge.
  const freeUntil = () => Math.min(panel.getBoundingClientRect().top, legend.checkVisibility() ? legend.getBoundingClientRect().top : Infinity);
  let covered = -1, legendHeight = -1; function measure() { const height = isPhone() || lowScreen.matches || !legend.checkVisibility() ? 0 : Math.round(legend.offsetHeight); if (height !== legendHeight) { legendHeight = height; root.style.setProperty("--nd-legend", height + "px"); } const now = isPhone() ? Math.max(0, Math.round(innerHeight - freeUntil())) : 0; if (now !== covered) { covered = now; root.style.setProperty("--nd-covered", now + "px"); } page.roomChanged(); }
  const usuallyCovered = () => (page.hasTimes() || covered > 200 ? Math.max(130, Math.min(covered, innerHeight * 0.6)) : places().length ? 390 : innerWidth < NARROW ? 300 : 245);
  const watcher = new ResizeObserver(measure); watcher.observe(panel); watcher.observe(legend); addEventListener("resize", measure);

  // ---- Opening and closing
  function show(key, keepsFocus = false) {
    if (isWide() && !fillsBar(key)) {
      const wasMore = open === "more"; if (open === "towns") leavesTowns(); open = ""; tools.towns.hidden = true; root.classList.remove("nd-listsTowns"); townsLine.setAttribute("aria-expanded", "false"); if (wasMore) openPart(""); tools.more.hidden = true; for (const name of LINES) tools[name].hidden = false; more.setAttribute("aria-expanded", "false"); root.classList.remove("nd-open");
      if (key) tools[key].scrollIntoView({ block: "nearest" }); else { lists.close(); if (wasMore && !keepsFocus) more.focus({ preventScroll: true }); } draw(); measure(); return;
    }
    if (key === open) { if (key === "when" && picker && !picker.isOpen()) picker.open(true); return; }
    const before = open; open = key; if (before === "who") lists.close(); if (before === "towns") leavesTowns(); if (key === "more" || before === "more") openPart(""); 
    for (const [name, one] of Object.entries(tools)) one.hidden = name !== open;
    for (const [name, { one, arrow }] of Object.entries(lines)) { one.classList.toggle("on", name === open); one.setAttribute("aria-expanded", String(name === open)); write(arrow, name === open ? "▲" : "▼"); }
    more.setAttribute("aria-expanded", String(open === "more")); root.classList.toggle("nd-open", Boolean(open)); root.classList.toggle("nd-listsTowns", open === "towns"); townsLine.setAttribute("aria-expanded", String(open === "towns"));
    if (picker && !isWide()) { if (open === "when") picker.open(true); else picker.close(true); }
    if (!open && !keepsFocus) { const back = isPhone() && isSmall && before !== "more" ? cols.children[LINES.indexOf(before)] : (lines[before] || { one: more }).one; if (back && back.checkVisibility()) back.focus({ preventScroll: true }); }
    if (open) { const here = tools[open]; if (isPhone()) here.scrollTop = 0; else here.scrollIntoView({ block: "nearest" }); }
    watchBack(); draw(); measure();
  }
  // Back on a phone and Escape close what is open, one thing at a time.
  const stepBack = () => { if (open === "more" && part) { openPart(""); watchBack(); } else show(""); };
  function watchBack() { if (!("CloseWatcher" in window) || !isPhone()) return; if (!open) { if (closer) { closer.destroy(); closer = null; } return; } if (closer) return; try { closer = new CloseWatcher(); closer.onclose = () => { closer = null; stepBack(); }; } catch (error) { closer = null; } }
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && open && !("CloseWatcher" in window && open === "towns" && !element("selectionCard").hidden) && !closer && !event.defaultPrevented && (box.contains(document.activeElement) || document.activeElement === more)) stepBack(); });
  function makeSmall(isWanted) { if (!isPhone() || isSmall === isWanted || !places().length) return; isSmall = isWanted; draw(); measure(); }

  // Pulling the panel down or up does the same as its handle; it follows the finger a little.
  let pull = null, pulledAt = 0; const canPull = (target) => isPhone() && !open && places().length && !legend.contains(target);
  panel.addEventListener("pointerdown", (event) => { if (!event.button && canPull(event.target)) pull = { id: event.pointerId, y: event.clientY }; });
  addEventListener("pointermove", (event) => { if (pull && event.pointerId === pull.id) { const by = event.clientY - pull.y; panel.style.transform = Math.abs(by) < 5 ? "" : "translateY(" + Math.max(-14, Math.min(isSmall ? 14 : 110, by)) + "px)"; } }, { passive: true });
  for (const name of ["pointerup", "pointercancel"]) addEventListener(name, (event) => { if (!pull || event.pointerId !== pull.id) return; const by = event.clientY - pull.y; pull = null; panel.style.transform = ""; if (name === "pointerup" && Math.abs(by) > PULL) { pulledAt = performance.now(); makeSmall(by > 0); } });
  panel.addEventListener("click", (event) => { if (performance.now() - pulledAt < 300) { event.preventDefault(); event.stopPropagation(); } }, true);
  element("map").addEventListener("pointerdown", () => standSources(false), { passive: true });
  // A card of a spot, from the map or the search, needs the room.
  new MutationObserver(() => { if (element("selectionCard").hidden) return; if (isPhone()) standSources(false); if (!open) makeSmall(true); }).observe(element("selectionCard"), { attributes: true, attributeFilter: ["hidden"] });
  let watchedMap = null; const watchMap = () => { const map = page.map(); if (!map || map === watchedMap) return; watchedMap = map; map.on("dragstart", () => mapTouched(false)); map.on("moveend", drawLand); };
    // On a very small phone the lines give way, so that places have room between search and legend.
  function makeRoom() { if (isPhone() && !open && freeUntil() - element("finder").getBoundingClientRect().bottom < 200) makeSmall(true); }
  function mapTouched() { standSources(false); if (!open) makeSmall(true); }

  // ---- Words
  const dayNow = () => KINDS_OF_DAY.find(({ key }) => key === state.kindOfDay).label, preset = () => (whenView && !whenView.isOwn && !whenView.isArriving ? PRESETS.find(({ hours }) => sameHours(hours, whenView.hours)) : null);
  const partWords = (part) => (part.name === "Except night" ? "except nights" : part.name.toLowerCase()), whenWords = () => (page.hoursAreOwn() ? "your own hours" : !whenView ? "" : preset() ? partWords(preset()) : hoursInLine(whenView.hours, whenView.isArriving).replace(/^arrive /, "arrive by "));
  const away = () => (page.away().length ? page.away().length + " not counted" : "");
  function whoWords() {
    const all = places(), way = state.direction === "to" ? "To " : "From ", list = page.openList(), alone = page.lists.alone(); if (alone) return way + page.shortNameOf(String(alone.name)) + " alone"; if (list) return way + list + (page.lists.now().isChanged ? " (" + all.length + ")" : "").replace(/\)$/, away() ? ", " + away() + ")" : ")") + (away() && !/\)$/.test(list) && !page.lists.now().isChanged ? " (" + away() + ")" : "");
    const names = all.map(({ name }) => page.shortNameOf(String(name)) || String(name)), text = names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    return way + (names.length === 1 || names.length < 5 && text.length <= LONGEST_NAMES ? text : names.length + " places") + (away() ? " (" + away() + ")" : "");
  }
  const isTicket = () => state.ticketMode === "deutschlandticket", measureWords = () => { const count = page.counted(); return count < 2 ? "" : page.isLongest() ? count === 2 ? "longer trip of the two" : "longest of the " + count : count === 2 ? "average of both" : "average of all " + count; };
  const words = {
    who: whoWords, when: () => dayNow() + ", " + whenWords(),
    how: () => [measureWords(), isTicket() ? "D-Ticket only" : "public transport", longer.checked && "longer changes"].filter(Boolean).join(", "), show: () => (page.filterWords() ? "showing only " + page.filterWords() : "whole map shown, no filters") };
  // "Sat, 9:00". On the smallest phones the day gives way when both do not fit; the title above has it.
  const briefHours = () => { if (page.hoursAreOwn()) return "own hours"; const one = preset(); if (one) return one.brief; const text = whenView ? hoursInLine(whenView.hours, whenView.isArriving).replace(/^(leave|arrive) /, "") : ""; return text.length > 11 ? whenView.hours.length + " hours" : text; };
  const briefWhen = () => { const hours = briefHours(); if (!hours) return dayNow(); if (whenView && whenView.isArriving && !page.hoursAreOwn()) { const text = "by " + hours; return isUsualDay() || text.length + 5 > LONGEST_ANSWER ? (isUsualDay() ? text : shortDay() + ", arrive") : shortDay() + ", " + text; } const both = shortDay() + ", " + hours; return isUsualDay() || both.length > (innerWidth < NARROW ? 11 : LONGEST_ANSWER) ? hours : both; };
  const brief = { who: () => (page.lists.alone() ? page.shortNameOf(String(page.lists.alone().name)) : one() ? page.shortNameOf(String(places()[0].name)) || places()[0].name : places().length + " places"), when: briefWhen, how: () => (isTicket() ? "D-Ticket only" : page.counted() < 2 ? "all trips" : page.isLongest() ? "longest trip" : "average trip"),
    show: () => { const range = page.range(), all = page.filterWords(); return !all ? "everything" : range && all === page.rangeText(range) ? all : "filtered"; } };
  // How the title of the legend ends, in the small and the large view: the day only when it is not Mon–Thu. own: the name of an own part of the day.
  const isUsualDay = () => state.kindOfDay === KINDS_OF_DAY[0].key, shortDay = () => dayNow().slice(0, 3), titleEnding = (own) => (isUsualDay() ? "" : ", " + shortDay()) + [own || whenWords()].filter(Boolean).map((text) => ", " + text).join("");
  function greyWords() {
    const all = page.filterWords(); if (!all) return ""; const range = page.range(), time = page.timeText;
    return range && all === page.rangeText(range) ? !range.from ? "more than " + time(range.to) : range.to ? "not " + time(range.from) + " to " + time(range.to) : "less than " + time(range.from) : "everything except " + all.replace(/(^| and )(?=in a |in open |(up to|more than|\d+–)[ \d]+ min from )/, "$1areas ");
  }

  function draw() {
    watchMap(); const has = places().length > 0; if (!has) isSmall = false; write(showHint, has || !isWide() ? HINTS.show : "Travel time, people nearby, near a city: once you have a place.");
    const isSmallNow = isSmall && isPhone(); root.classList.toggle("nd-empty", !has); root.classList.toggle("nd-small", isSmallNow); root.classList.toggle("nd-times", page.hasTimes()); root.classList.toggle("nd-nothing", page.countsNothing());
    if (has) for (const key of LINES) { write(lines[key].text, words[key]()); if (isPhone()) write(small[key], brief[key]()); }
    lists.draw(); townsLine.hidden = !page.towns.canShow(); if (!has && open === "towns") show("", true);
    grab.setAttribute("aria-label", isSmall ? "Show the four lines" : "Make the four lines small");
    change.classList.toggle("on", longer.checked); change.setAttribute("aria-pressed", String(longer.checked));
    write(howFoot.said, [isTicket() && "In Germany only what the Deutschlandticket covers. Abroad all public transport counts, also where the ticket is not valid.", longer.checked && "With longer changes, far trips can come out a little too long."].filter(Boolean).join(" "));
    const text = page.hasTimes() && page.isPlain() ? greyWords() : ""; grey.hidden = !text; if (text) { write(greyText, "Grey: " + text + "."); greyField.style.background = page.restColour(); }
    // A calculation that takes no time says nothing: the legend would only jump.
    const isBusy = has && document.body.dataset.busy === "yes", message = page.message(); drawTold(message); running.hidden = !(isBusy && open && isPhone()); if (!isBusy) { clearTimeout(busyTimer); busyTimer = 0; busy.hidden = true; } else if (busy.hidden && !busyTimer) busyTimer = setTimeout(() => { busy.hidden = false; busyTimer = 0; }, BUSY_SHOWS_AFTER);
    drawMore();
    if (hadPlaces !== has) { hadPlaces = has; drawLand(); if (open === "who" || !has) show("", true); measure(); }
  }
  // What lasts, with its way out. While it stands, what is being calculated keeps only its bar.
  function drawTold(message) {
    told.hidden = !message; toldButton.id = message && message.label === "Try again" ? "tryAgain" : ""; root.classList.toggle("nd-message", Boolean(message)); if (!message) return;
    write(toldStrong, message.strong); write(toldMore, message.more); told.classList.toggle("isBad", Boolean(message.isBad)); toldButton.hidden = !message.run; if (message.run) write(toldButton, message.label);
  }
  // After the list of places is written anew: their sliders lie under "Which areas?", with the name above.
  function placesDrawn() {
    each.replaceChildren(...[...element("placesList").querySelectorAll(".placeRange")].map((row) => { const name = row.previousElementSibling && row.previousElementSibling.querySelector('input[type="text"]'), title = make("b", "", name ? name.value : ""); title.translate = false; row.prepend(title); return row; }));
    lists.placesDrawn(); removeAll.hidden = !places().length;
  }
  removeAll.addEventListener("click", (event) => { event.stopImmediatePropagation(); page.removeAll(); }, true);

  // ---- Where the times are not good
  function drawLand() {
    const map = page.map(), centre = map && map.getCenter(), key = centre && places().length ? page.countryAt(centre.lat, centre.lng) : "", isWide = WIDE_GAPS.includes(key); land.hidden = !isWide; if (!isWide || land.dataset.key === key) return;
    land.dataset.key = key; const name = page.countries().find(([, other]) => other === key), all = button("All gaps", () => { show("more"); openPart("gaps"); const row = gaps.querySelector("[data-land=" + CSS.escape(key) + "]"); if (row) gaps.scrollTop = row.offsetTop - gaps.offsetTop; }, "nd-link");
    land.replaceChildren(make("b", "", (name ? name[0] : "") + ": "), page.gaps[key] + " ", all);
  }
  function writeGaps() {
    if (gaps.childElementCount > 5) return;
    gaps.replaceChildren(make("p", "", "Averages from published timetables, door to door, with walking and waiting. Where something is missing, real trips can be quicker."), ...page.countries().sort(([a], [b]) => a.replace(/^The /, "").localeCompare(b.replace(/^The /, ""), "en")).map(([name, key]) => { const row = make("div"); row.dataset.land = key; row.append(make("b", "", name), page.gaps[key] || "No known gaps."); return row; }),
      make("div", "", "No known gaps does not mean complete. Residents are a census count in Germany and an estimate elsewhere."));
  }

  for (const one of [narrowScreen, lowScreen, smallField]) one.addEventListener("change", settle); settle();
  return {
    directions: [{ key: "from", label: "From them" }, { key: "to", label: "To them" }], acrossPlaces: [{ key: "average", label: "Average" }, { key: "longest", label: "Longest trip" }], ticketModes: [{ key: "all", label: "All public transport" }, { key: "deutschlandticket", label: "D-Ticket only" }],
    // The picker tells what it shows, so the line above it says the same, also while it turns.
    tripPicker(home, acts) {
      picker = tripPicker(home, { ...acts, stays: isWide, toggled: () => { if (isWide()) return; acts.toggled(); if (!picker.isOpen() && open === "when") show(""); } }); const { draw: drawPicker } = picker;
      tools.when.querySelector(".nd-head span").replaceWith(picker.words); const note = make("div", "", "Timetables of January 2027, without holidays, delays and closures. Central European Time."); picker.notes.append(note);
      note.className = "nd-timesNote"; if (isWide()) setTimeout(() => picker.open(true)); return Object.assign(picker, { draw(view) { whenView = view; drawPicker(view); if (places().length) { write(lines.when.text, words.when()); if (isPhone()) write(small.when, brief.when()); } } });
    },
    // trials.js: its line stands at the end of the panel, its list is a part behind "⋯".
    takeTrials(line, list, draw) { drawTrials = draw; hasTrials = true; box.after(line); partBoxes.trials.replaceChildren(list); drawMore(); }, openTrials() { show("more"); openPart("trials"); }, closeAll: () => show("", true),
    draw, whenWords, cardDrawn, backToTowns() { if (!isAway || !townPanel) return false; backToTowns(); return true; }, drawSaved, titleEnding, placesDrawn, mapTouched, makeRoom, freeUntil, partWords: (name) => (name === "Daytime" ? "noon & afternoon" : ""),      // the legend says what the button says
    // The part of the map that panel and legend cover on a phone; before they are drawn, what they usually do. padding: room around places, given as one number, so that they come to stand in the free part.
    covered: usuallyCovered, padding: (all) => (typeof all !== "number" || !isPhone() ? all : { top: all + 50, bottom: usuallyCovered() + 30, left: Math.min(all, 40), right: Math.min(all, 56) }),
    showSources() { show("more"); openPart("about"); element("aboutFold").open = true; element("creditsText").scrollIntoView({ block: "start" }); element("creditsText").focus({ preventScroll: true }); },
    reveal(target) { const inside = target.closest(".nd-tool"); if (inside) { show(inside.dataset.tool); const named = Object.keys(partBoxes).find((key) => partBoxes[key].contains(target)); if (named) openPart(named); target.scrollIntoView({ block: "center" }); } },
  };
}
