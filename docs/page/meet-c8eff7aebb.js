// Trial "meet": a short film of everybody on the way, all towards one spot (cross-cutting in films: several people under way at once). They arrive together, so whoever has the
// longest way sets off first; on the way home all start together and arrive one after the other. The dots move straight and evenly: they show when, not where along.
const HOUR_IN_FILM = 900, SHORTEST_FILM = 1500, LONGEST_FILM = 9000, PAUSE_BEFORE = 700, PAUSE_AFTER = 900;          // milliseconds

// people: [{ name, home: [latitude, longitude], minutes }], the longest way first. map: MapLibre's; tell(text): the clock's line; minutesText: how the page writes a time.
// Returns stop(), which takes the dots away.
export function playFilm({ map, people, spot, isHome, tell, minutesText, padding, bounds, maxZoom }) {
  const dots = people.map(({ home }) => {
    const box = document.createElement("div"); box.className = "meetDot"; box.setAttribute("aria-hidden", "true"); box.append(document.createElement("span"));
    return new maplibregl.Marker({ element: box, anchor: "left", subpixelPositioning: true }).setLngLat([home[1], home[0]]).addTo(map);
  });
  map.fitBounds(bounds, { padding, maxZoom, duration: 0 });
  const first = people[0], last = people[people.length - 1], longest = first.minutes, length = Math.max(SHORTEST_FILM, Math.min(LONGEST_FILM, longest / 60 * HOUR_IN_FILM));
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches, start = performance.now() + PAUSE_BEFORE; let frame = 0, said = "";
  const step = (now) => {
    const passed = isStill ? longest : Math.max(0, Math.min(1, (now - start) / length)) * longest, left = longest - passed, isOver = isStill || now > start + length + PAUSE_AFTER;
    people.forEach(({ name, home, minutes }, number) => {
      const share = !minutes ? 1 : isHome ? Math.min(1, passed / minutes) : Math.max(0, 1 - left / minutes), [from, to] = isHome ? [spot, home] : [home, spot], waits = isHome ? share >= 1 : share <= 0;
      const at = isOver ? home : [0, 1].map((part) => from[part] + (to[part] - from[part]) * share), box = dots[number].setLngLat([at[1], at[0]]).getElement(), text = (isOver || (isHome && waits) ? minutesText(minutes) + " " : "") + name;
      box.classList.toggle("waits", waits && !isOver); if (box.firstChild.textContent !== text) box.firstChild.textContent = text;
    });
    const gone = people.filter(({ minutes }) => minutes >= left).pop() || first, arrived = people.filter(({ minutes }) => minutes <= passed);
    const isEqual = Math.round(longest) === Math.round(last.minutes);
    const text = isOver ? (isEqual ? "Everybody travels about " + minutesText(longest) + "." : isHome ? last.name + " is home after about " + minutesText(last.minutes) + ", " + first.name + " after " + minutesText(longest) + "." : "To arrive together, " + first.name + " sets off about " + minutesText(longest - last.minutes) + " before " + last.name + ".")
      : isHome ? minutesText(Math.floor(passed)) + " under way" + (arrived.length ? ". Home: " + arrived.map(({ name }) => name).join(", ") : "") : passed >= longest ? "Everybody is there" : minutesText(Math.ceil(left)) + " before: " + gone.name + (gone === first ? "" : " too") + " is under way";
    if (said !== text) tell(said = text);
    if (!isOver) frame = requestAnimationFrame(step);
  };
  step(performance.now());
  return () => { cancelAnimationFrame(frame); dots.forEach((dot) => dot.remove()); };
}
