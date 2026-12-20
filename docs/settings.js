// Everything that might be changed without touching the rest of the code.
export const settings = {
  // Background map. A MapLibre style address; the spare sources of TECHNICAL-NOTES 6.1 would go here.
  mapStyleAddress: "https://tiles.openfreemap.org/styles/liberty",
  mapStyleWaitMilliseconds: 8000,
  // Address search (Photon by komoot).
  searchAddress: "https://photon.komoot.io/api/",
  searchLanguage: "de",
  searchBoundingBox: "5.8,47.2,15.1,55.1",          // west, south, east, north: Germany
  searchTypingPauseMilliseconds: 400,
  searchSpacingMilliseconds: 1000,                   // at most one request per second
  searchWaitMilliseconds: 5000,
  searchRetryAfterFailureMilliseconds: 60000,
  searchResultCount: 7,
  // Map drawing.
  largestHexagonCount: 20000,
  coarsestResolution: 5,
  hexagonOpacity: 0.68,
  // Colours: five ranges of travel minutes, the same everywhere and at every zoom. Each range has one hue that runs
  // without a pause from strong (the shortest time of the range) to pale (the longest); there is no blending across a
  // border. The last range ends at the cap of 24 hours. "even": equal minutes take equal shares of the range;
  // "ratio": each doubling of the minutes takes the same share, so that 7 h and 9 h differ as clearly as 14 h and 18 h.
  colourRanges: [
    { name: "short", label: "\u2264 30 min", upTo: 30, spread: "even", strongest: "#00594c", palest: "#8fdcc9", stepBorders: [15], stepStrongest: "#00524a", stepPalest: "#7fdcc8" },
    { name: "easy", label: "\u00bd\u20131 h", upTo: 60, spread: "ratio", strongest: "#08306b", palest: "#6baee8", stepBorders: [40, 50], stepStrongest: "#0a2f6e", stepPalest: "#9ccdf7" },
    { name: "medium", label: "1\u20132 h", upTo: 120, spread: "ratio", strongest: "#e08a00", palest: "#fff1b8", stepBorders: [90], stepStrongest: "#d47800", stepPalest: "#ffe58f" },
    { name: "far", label: "2\u20136 h", upTo: 360, spread: "ratio", strongest: "#5c0011", palest: "#d9544f", stepBorders: [180, 240, 300], stepStrongest: "#42000b", stepPalest: "#ffbdb3" },
    { name: "veryFar", label: "6\u201324 h", upTo: 1440, spread: "ratio", strongest: "#3b0f6b", palest: "#c9a8ea", stepBorders: [480, 720, 1080], stepStrongest: "#2c0a58", stepPalest: "#dcc6f7" },
  ],
  shadesPerColourRange: 32,                          // hexagons of one shade are painted together
  noConnectionColour: "#a3a29c",
  largestCanvasSide: 2048,                           // pixels of the picture the hexagons are painted on
  firstView: { centre: [10.4, 51.2], zoom: 5.3 },
  germanyBounds: [[5.5, 47.0], [15.5, 55.3]],
  selectionZoom: 12.5,
  // Travel times.
  walkingKilometresPerHour: 4.8,
  directWalkDetourFactor: 1.33,
  noConnectionMinutes: 1440,
  // Memory.
  tilesPerEvaluationStep: 16384,
  resultsKeptBeyondTheNeededOnes: 6,                 // results of other directions and kinds of day, 26 MB each
  resultsKeptBeyondTheNeededOnesOnPhones: 3,         // phones have less memory to spare while the timetable is loaded
  engineIdleMillisecondsBeforeRelease: 90000,
  storageKey: "germany-travel-times-v1",
  dataCacheName: "germany-travel-times-data-v1",
};

export const KINDS_OF_DAY = [
  { key: "weekday", label: "Mon–Thu" }, { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" }, { key: "sunday", label: "Sunday" },
];
// "deutschlandticket": only trips the Deutschlandticket covers (the marker of prep/ticket_coverage.py) may be used.
// Trial: the same five ranges, either as gradients or in clear steps (stepBorders above), for the owner to compare.
// Remove the switch and the loser once he has chosen.
export const COLOUR_SCALE_TRIALS = [{ key: "gradient", label: "Colours: gradient" }, { key: "steps", label: "Colours: steps" }];
// Trial: which end of a colour is the short one.
export const COLOUR_ORDER_TRIALS = [{ key: "darkShort", label: "Darker = shorter" }, { key: "lightShort", label: "Lighter = shorter" }];
export const TICKET_MODES = [{ key: "all", label: "All connections" }, { key: "deutschlandticket", label: "D-Ticket only" }];
export const DIRECTIONS = [{ key: "to", label: "→ to the places" }, { key: "from", label: "← from the places" }];
