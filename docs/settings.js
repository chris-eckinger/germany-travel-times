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
  // Zoomed out, the finest level is drawn that puts at most this many hexagons into the view. The page offers the three
  // choices of DETAIL_CHOICES below; over the whole of Germany they give hexagons of resolution 5, 6 and 7.
  largestHexagonCountByDetail: { coarse: 4000, normal: 20000, fine: 100000 },
  coarsestResolution: 5,
  hexagonOpacity: 0.68,
  // Colours: five ranges of travel minutes, the same everywhere and at every zoom. Each range has one hue and is cut at
  // its borders into fields of one colour each, from pale (the shortest times of the range) to strong (the longest).
  // There is no blending, neither inside a range nor across a border. The last range ends at the cap of 24 hours.
  colourRanges: [
    { name: "short", label: "\u2264 30 min", upTo: 30, borders: [15], palest: "#7fdcc8", strongest: "#00524a" },
    { name: "easy", label: "\u00bd\u20131 h", upTo: 60, borders: [40, 50], palest: "#9ccdf7", strongest: "#0a2f6e" },
    { name: "medium", label: "1\u20132 h", upTo: 120, borders: [90], palest: "#ffe58f", strongest: "#d47800" },
    { name: "far", label: "2\u20136 h", upTo: 360, borders: [180, 240, 300], palest: "#ffbdb3", strongest: "#42000b" },
    { name: "veryFar", label: "6\u201324 h", upTo: 1440, borders: [480, 720, 1080], palest: "#dcc6f7", strongest: "#2c0a58" },
  ],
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
export const TICKET_MODES = [{ key: "all", label: "All connections" }, { key: "deutschlandticket", label: "D-Ticket only" }];
export const DIRECTIONS = [{ key: "to", label: "→ to the places" }, { key: "from", label: "← from the places" }];
// How fine the hexagons are when zoomed out (see largestHexagonCountByDetail).
export const DETAIL_CHOICES = [{ key: "coarse", label: "Detail: coarse" }, { key: "normal", label: "normal" }, { key: "fine", label: "fine" }];
// Trial: what a hexagon that stands for several tiles shows: the mean of its tiles, or the shortest time among them.
// Remove the switch and the loser once the owner has chosen.
export const SUMMARY_TRIALS = [{ key: "mean", label: "Zoomed out: average" }, { key: "shortest", label: "shortest" }];
