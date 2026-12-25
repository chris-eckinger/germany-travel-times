// The line "Where from?": the places with the name of their list on top, all lists behind it, and saving one, everything inside the panel (drawing: part 2 of the design page).
// page.lists: what main.js lends (designLists). A tap on a place's name shows it alone; its weight opens name, weight and "Show on the map".
const make = (tag, className = "", text = "") => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, act, className = "") => { const one = make("button", className, text); one.type = "button"; one.onclick = act; return one; };
const write = (one, text) => { if (one.textContent !== text) one.textContent = text; };
const placesText = (count) => count + (count === 1 ? " place" : " places"), named = (one) => { one.translate = false; return one; };
const LONGEST_NAME = 60;
// What the weight of a place means, with an example.
const weightWords = (name, weight) => name + " counts " + (weight === 1 ? "like the others" : weight === 0.5 ? "half" : weight === 2 ? "twice as much" : weight ? weight + " times as much" : "not at all") + ". For example " + (weight < 1 ? "someone who may not come, or a place you rarely go to." : "more people, or a place you go to more often.");

// parts: { head, hint: the heading of the tool and the line beside it, inside: what stands above the places, placesList, removeAll, copyLink, close: closes the tool, addPlace }
export function createListPanel(page, { head, hint, above, placesList, removeAll, copyLink, close, addPlace, measure }) {
  const { state, lists } = page, box = make("div", "nd-who"), main = make("div", "nd-view"), all = make("div", "nd-view"), naming = make("div", "nd-view"), hinted = hint.textContent, places = () => (page.isExample() ? [] : state.places);
  let view = "", menuAt = -1, renameAt = -1, openPlace = null, scrolled = 0, taken = "";
  const foot = (...inside) => { const row = make("div", "nd-end"); row.append(...inside); return row; }, back = () => button("‹ Back", () => { if (places().length) go(""); else close(); }, "nd-back"), done = () => button("Done", close, "nd-done nd-close");

  // ---- The places of the list
  const listName = named(make("b")), listCount = make("small"), listWords = make("span"), listButton = button("", () => go("lists"), "nd-list"); listWords.append(listName, listCount); listButton.append(listWords, make("em", "", "Lists ›"));
  const bar = make("div", "nd-only"), chips = make("div", "nd-chips"), said = make("span"); bar.setAttribute("role", "status"); chips.append(button("+ Add a place", addPlace, "nd-addPlace"), removeAll, copyLink);
  main.append(...above, listButton, bar, placesList, chips, foot(said, done()));
  placesList.addEventListener("scroll", () => { if (placesList.childElementCount) scrolled = placesList.scrollTop; }, { passive: true });
  function drawBar() {
    const alone = lists.alone(), { inUse, isChanged } = lists.now(), mark = JSON.stringify([alone && alone.name, places().length, inUse, isChanged]); if (bar.dataset.mark === mark) return; bar.dataset.mark = mark; bar.replaceChildren(); bar.hidden = !alone && !isChanged; bar.classList.toggle("isAlone", Boolean(alone));
    if (alone) { const words = make("span", "", "Only "); words.append(named(make("b", "", String(alone.name))), " is on the map"); bar.append(words, button(places().length === 2 ? "Both again" : "All " + places().length + " again", () => lists.showAlone(null))); }
    else if (isChanged) bar.append(...(inUse.own ? [button("Save changes", () => lists.saveChanges())] : []), button("Save as a new list", () => go("save")), button("Back to " + lists.short(inUse.name), () => lists.goBack()));
  }
  function drawRows() {
    const alone = lists.alone(); for (const row of placesList.querySelectorAll(".placeRow:not(.nd-away)")) { const isIt = Boolean(alone) && row.place === alone; row.classList.toggle("isSole", isIt); const name = row.querySelector(".nd-name"); if (name) { if (places().length > 1) name.setAttribute("aria-pressed", String(isIt)); else name.removeAttribute("aria-pressed"); } }
  }
  // After main.js has written the rows anew: a name to tap, the weight, the cross. The fields of the row wait below it.
  function placesDrawn() {
    const own = places(), isSeveral = own.length > 1; if (!own.includes(openPlace)) openPlace = null;
    [...placesList.querySelectorAll(".placeRow:not(.nd-away)")].forEach((row, at) => {
      const place = own[at], name = row.querySelector('input[type="text"]'), weight = row.querySelector('input[type="number"]'), onMap = row.querySelector('[title="Show on the map"]'), remove = row.querySelector('[title="Remove"]'); if (!place || !name || !remove) return;
      const tap = named(button(place.name, () => { if (own.length > 1) lists.showAlone(lists.alone() === place ? null : place); else onMap.click(); }, "nd-name")), more = make("div", "nd-placeMore"), edit = button("", () => { openPlace = openPlace === place ? null : place; showMore(); }, "nd-weight"); row.place = place; tap.title = isSeveral ? "Show this place alone" : "Show on the map";
      const stepper = make("span", "nd-steps"), meaning = make("p"), step = (by) => { const now = place.weight; weight.value = String(by > 0 ? now < 0.5 ? 0.5 : now < 1 ? 1 : Math.floor(now) + 1 : now > 1 ? Math.ceil(now) - 1 : now > 0.5 ? 0.5 : 0); weight.dispatchEvent(new Event("input", { bubbles: true })); };
      const words = () => { write(tap, place.name); write(meaning, weightWords(place.name, place.weight)); write(edit, place === openPlace ? "▲" : isSeveral && weight ? "× " + place.weight : "Edit"); edit.setAttribute("aria-label", (place === openPlace ? "Close: " : "") + (isSeveral ? "Name and weight of " : "Name of ") + place.name); };
      const showMore = () => { for (const other of placesList.querySelectorAll(".placeRow:not(.nd-away)")) { const isIt = other.place === openPlace; other.nextElementSibling.hidden = !isIt; other.querySelector(".nd-weight").setAttribute("aria-expanded", String(isIt)); const steps = other.querySelector(".nd-steps"); if (steps) steps.hidden = !isIt; other.wordsAnew(); } if (openPlace === place) more.scrollIntoView({ block: "nearest" }); };
      const nameField = make("label", "", "Name"); nameField.append(name); more.append(nameField); name.addEventListener("input", words);
      if (weight && isSeveral) { const less = button("−", () => step(-1)), plus = button("+", () => step(1)); less.setAttribute("aria-label", "Less weight for " + place.name); plus.setAttribute("aria-label", "More weight for " + place.name); stepper.append(less, weight, plus); stepper.hidden = place !== openPlace; weight.addEventListener("input", words); more.prepend(meaning); }
      onMap.textContent = "Show on the map"; onMap.removeAttribute("aria-label"); more.append(onMap);
      more.hidden = place !== openPlace; edit.setAttribute("aria-expanded", String(place === openPlace)); row.wordsAnew = words; words(); row.replaceChildren(tap, ...(weight && isSeveral ? [stepper] : []), edit, remove); row.after(more);
    });
    if (own.length) for (const place of page.away()) { const row = make("div", "placeRow nd-away"), words = make("span", "nd-name"), remove = button("✕", () => page.removeAway(place)); words.append(named(make("b", "", place.name)), make("small", "", "Not counted: outside the countries on this map")); remove.setAttribute("aria-label", "Remove " + place.name); row.append(words, remove); placesList.append(row); }
    placesList.scrollTop = scrolled; drawRows();
  }

  // ---- All lists
  const rows = make("div", "nd-lists"), saveThese = button("", () => go("save")), saveRow = make("div", "nd-chips"); rows.tabIndex = 0; rows.setAttribute("aria-label", "Lists"); saveRow.append(saveThese); const lastFoot = foot(back(), make("span"), done()); all.append(rows, saveRow, lastFoot);
  function drawLists() {
    const { own, made, current } = lists.now(), stood = rows.scrollTop, isOpen = (isOwn, index) => Boolean(current) && current.own === isOwn && current.index === index;
    const row = (isOwn) => ({ name, count }, index) => {
      const line = make("div", "nd-listRow" + (isOpen(isOwn, index) ? " on" : ""));
      if (isOwn && renameAt === index) { const field = nameField(name, "New name of the list", (text) => { if (text === name || !lists.rename(index, text)) { renameAt = menuAt = -1; drawLists(); rows.querySelectorAll(".nd-dots")[index].focus({ preventScroll: true }); return ""; } return "There is already a list with this name."; }, "Rename"); line.classList.add("isRenamed"); line.append(field.box); return line; }
      const open = button("", () => { scrolled = 0; if (!isOpen(isOwn, index)) lists.open(isOwn, index); if (places().length) go(""); }, "nd-openList"); if (isOpen(isOwn, index)) open.setAttribute("aria-current", "true"); open.append(named(make("b", "", name)), ...(isOwn && menuAt === index ? [] : [make("small", "", placesText(count))])); line.append(open);
      if (isOwn) {
        if (menuAt === index) line.append(button("Rename", () => { renameAt = index; drawLists(); rows.querySelector("input").select(); }, "nd-link"), button("Delete", () => { menuAt = -1; lists.remove(index); drawLists(); }, "nd-link"));
        const dots = button("⋯", () => { menuAt = menuAt === index ? -1 : index; drawLists(); rows.querySelectorAll(".nd-dots")[index].focus({ preventScroll: true }); }, "nd-dots"); dots.setAttribute("aria-label", "Rename or delete " + name); dots.setAttribute("aria-expanded", String(menuAt === index)); line.append(dots);
      }
      return line;
    };
    rows.replaceChildren(make("h3", "", "Yours, in this browser only"), ...(own.length ? own.map(row(true)) : [make("p", "", "None yet.")]), make("h3", "", "Ready-made"), ...made.map(row(false))); rows.scrollTop = stood;
    saveRow.hidden = !places().length; write(saveThese, places().length === 1 ? "Save this place as a list" : "Save these " + places().length + " places as a list");
  }
  // A field for a name with its button. act(name) says what is wrong, or "".
  function nameField(value, label, act, word) {
    const one = make("form", "nd-naming"), field = make("label", "", label), input = make("input"), note = make("div", "nd-wrong"), send = make("button", "nd-done", word); note.setAttribute("role", "alert"); note.hidden = true; send.type = "submit"; Object.assign(input, { type: "text", value, maxLength: LONGEST_NAME, autocomplete: "off", enterKeyHint: "done" }); input.translate = false; field.append(input); one.append(field, note, send);
    const say = (text) => { note.hidden = !text; write(note, text); }; input.oninput = () => { say(""); taken = ""; }; one.onsubmit = (event) => { event.preventDefault(); const text = input.value.trim(); say(text ? act(text, say) : "The list needs a name."); };
    return { box: one, input, note };
  }

  // ---- Saving
  function drawNaming() {
    const field = nameField(lists.proposedName(), "Name of the list", (name) => {
      if (!lists.save(name, taken === name)) { taken = ""; go("lists"); lists.say("Saved “" + name + "”."); return ""; }
      taken = name; send.textContent = "Replace it"; return "You already have a list with this name. Replace it, or choose another name.";
    }, "Save"), send = field.box.querySelector("button"); taken = ""; field.input.addEventListener("input", () => { send.textContent = "Save"; });
    const row = foot(back(), make("span", "", "It stays in this browser."), send); field.box.append(row); naming.replaceChildren(field.box); return field.input;
  }

  function go(next) {
    view = box.dataset.view = next; menuAt = renameAt = -1; main.hidden = view !== ""; all.hidden = view !== "lists"; naming.hidden = view !== "save"; write(head, view === "lists" ? "Lists" : view === "save" ? "Save as a list" : "Where from?"); write(hint, view === "lists" ? "Tap one to open it." : view === "save" ? "" : hinted);
    if (view === "lists") { drawLists(); const on = rows.querySelector(".on"); rows.scrollTop = 0; if (on) on.scrollIntoView({ block: "nearest" }); (on ? on.querySelector(".nd-openList") : rows).focus({ preventScroll: true }); } else if (view === "save") { const input = drawNaming(); input.focus({ preventScroll: true }); input.select(); } else { placesList.scrollTop = scrolled; listButton.focus({ preventScroll: true }); }
    draw(); measure();
  }
  box.addEventListener("keydown", (event) => { if (event.key !== "Escape" || !view) return; event.preventDefault(); event.stopPropagation(); if (renameAt >= 0) { renameAt = -1; drawLists(); rows.focus({ preventScroll: true }); } else go(view === "save" ? "lists" : ""); });
  box.dataset.view = ""; box.append(main, all, naming); all.hidden = naming.hidden = true;
  function draw() {
    const { inUse, isChanged } = lists.now(), count = places().length; write(listName, inUse ? inUse.name : "Your places"); write(listCount, placesText(count) + (isChanged ? " · changed" : "")); drawBar(); drawRows();
    write(said, count > 1 ? "Tap a name to see that place alone." : "Your places stay in this browser only."); if (view === "lists" && renameAt < 0) { const mark = JSON.stringify(lists.now()) + menuAt + count; if (rows.dataset.mark !== mark) { rows.dataset.mark = mark; const isInside = rows.contains(document.activeElement); drawLists(); if (isInside && !rows.contains(document.activeElement)) rows.focus({ preventScroll: true }); } }
  }
  return { box, draw, placesDrawn, go, close: () => { if (view) { main.hidden = false; all.hidden = naming.hidden = true; view = box.dataset.view = ""; menuAt = renameAt = -1; write(head, "Where from?"); write(hint, hinted); } openPlace = null; for (const more of placesList.querySelectorAll(".nd-placeMore")) more.hidden = true; } };
}
