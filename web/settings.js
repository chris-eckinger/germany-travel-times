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
  // Tiles narrower than this many pixels of the picture are stamped into it instead of drawn as hexagons one by one.
  narrowestHexagonPixels: 9,
  // While the map is being moved it is repainted when the view leaves the painted part, or the zoom has changed by this much.
  zoomChangeThatRepaintsWhileMoving: 0.4,
  paintedMarginShare: 0.2,
  hexagonOpacity: 0.68,
  // Colours: five ranges of travel minutes, the same everywhere and at every zoom. Each range has one hue and is cut at
  // its borders into fields of one colour each, from pale (the shortest times of the range) to strong (the longest).
  // There is no blending, neither inside a range nor across a border. The last range ends at the cap of 24 hours.
  colourRanges: [
    { name: "short", label: "\u2264 30 min", upTo: 30, borders: [15], palest: "#a5e68c", strongest: "#1f7a2c" },
    { name: "easy", label: "\u00bd\u20131 h", upTo: 60, borders: [40, 50], palest: "#9ccdf7", strongest: "#0a2f6e" },
    { name: "medium", label: "1\u20132 h", upTo: 120, borders: [90], palest: "#ffe58f", strongest: "#d47800" },
    { name: "far", label: "2\u20136 h", upTo: 360, borders: [180, 240, 300], palest: "#ffbdb3", strongest: "#42000b" },
    { name: "veryFar", label: "6\u201324 h", upTo: 1440, borders: [480, 720, 1080], palest: "#dcc6f7", strongest: "#2c0a58" },
  ],
  noConnectionColour: "#a3a29c",
  // The traced border of a place's tile: the line is at most this wide, and thinner when zoomed out, so that at every
  // zoom at least this share of the tile's area stays free of it.
  markerOutlineVisibleShare: 0.6,
  markerOutlineLargestPixels: 3,
  // Without badges, a place shows its badge and name when the pointer is on its tile or this near to its spot.
  markerPointingPixels: 10,
  markerColours: { dark: "#0b0b0b", bright: "#ff00c8" },
  tileInnerRadiusMetres: 400,                        // centre to the middle of an edge, resolution 8 (edge about 461 m)
  // The filter "only up to ...": tiles within the chosen time are painted, all others are left out entirely, so that
  // they do not draw the eye. "one colour": every tile within is painted in filterColour.
  filterColour: "#12a150",
  // What the tiles beyond the chosen time get, so that the background map does not show through: a pale grey, or a dark
  // tone that sets the tiles within the time off as strongly as possible.
  filterRestColours: { grey: "#d9d8d3", dark: "#23262d" },
  filterOpacity: 1,
  notCalculatedYetColour: "#d3d2cc",                 // the tiles while the first result is still being calculated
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
  resultsKeptInMemory: 12,                           // single results held in memory, 26 MB each; with more places the page keeps only their sums
  resultsKeptInMemoryOnPhones: 4,                    // phones have less memory to spare while the timetable is loaded
  // Results kept in the browser between visits (storage.js), compressed: a single result takes about 8 MB, the sums of a
  // long list about 14 MB. 400 MB holds about 50 single results, or a dozen long lists in both directions with room to spare.
  resultStorageName: "germany-travel-times-results-v1",
  resultStorageMegabytes: 400,
  resultFormat: 1,                                   // raise when the stored files change their layout
  millisecondsBeforeSumsAreKept: 1500,
  placesNamedPerTile: 6,                             // with more places, a tile names only the nearest and the farthest three
  prestoredListsFile: "lists.json",
  engineIdleMillisecondsBeforeRelease: 90000,
  storageKey: "germany-travel-times-v1",
  dataCacheName: "germany-travel-times-data-v1",
};

export const KINDS_OF_DAY = [
  { key: "weekday", label: "Mon–Thu" }, { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" }, { key: "sunday", label: "Sunday" },
];
// "deutschlandticket": only trips the Deutschlandticket covers (the marker of prep/ticket_coverage.py) may be used.
// Trials on how a place is marked on the map; remove the switches and the losers once the owner has chosen.
// "pin": a small badge on a stem above the spot; "ring": no badge.
export const MARKER_TRIALS = [{ key: "pin", label: "Markers: pin" }, { key: "ring", label: "no badge" }];
// What marks the spot itself: a thin open ring, or the traced border of the place's tile (see markerOutlineVisibleShare).
export const RING_TRIALS = [{ key: "thin", label: "Spot: ring" }, { key: "outline", label: "tile outline" }];
// The colour of ring, outline and badge: the dark ink, or a colour that none of the travel-time ranges uses.
export const MARKER_COLOUR_TRIALS = [{ key: "dark", label: "Marker colour: dark" }, { key: "bright", label: "bright" }];
// Trial: how the tiles that pass the filter are painted: all in one colour, or in the colours of the scale.
export const FILTER_STYLE_TRIALS = [{ key: "one", label: "Filter: one colour" }, { key: "scale", label: "scale colours" }];
// Trial: the colour of the tiles beyond the chosen time.
export const FILTER_REST_TRIALS = [{ key: "grey", label: "Beyond: grey" }, { key: "dark", label: "dark" }];
export const TICKET_MODES = [{ key: "all", label: "All connections" }, { key: "deutschlandticket", label: "D-Ticket only" }];
// "from" comes first and is where the page starts: people looking for a place to meet travel from their places.
export const DIRECTIONS = [{ key: "from", label: "← from the places" }, { key: "to", label: "→ to the places" }];

