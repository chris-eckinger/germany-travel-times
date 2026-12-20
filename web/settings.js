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
export const DIRECTIONS = [{ key: "to", label: "→ to the places" }, { key: "from", label: "← from the places" }];
