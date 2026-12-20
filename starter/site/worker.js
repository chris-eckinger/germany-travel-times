// Runs the test away from the page, so the page stays responsive while the calculation runs.
importScripts("bench.js");
self.onmessage = async (event) => {
  const fetchJson = async (name) => {
    const response = await fetch(new URL(name, self.location.href));
    if (!response.ok) throw new Error("Could not download " + name + " (status " + response.status + ")");
    const text = await response.text();
    return { value: JSON.parse(text), bytes: text.length };
  };
  try {
    const outcome = await self.TimetableBench.run(Object.assign({}, event.data, { fetchJson, report: (kind, payload) => self.postMessage({ kind, payload }) }));
    self.postMessage({ kind: "finished", payload: outcome });
  } catch (error) {
    self.postMessage({ kind: "failed", payload: String((error && error.message) || error) });
  }
};
