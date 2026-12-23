// Everything that might be changed without touching the rest of the code.
export const settings = {
  // Background map. A MapLibre style address; the spare sources of TECHNICAL-NOTES 6.1 would go here.
  mapStyleAddress: "https://tiles.openfreemap.org/styles/liberty",
  mapStyleWaitMilliseconds: 8000,
  // Address search (Photon by komoot).
  searchAddress: "https://photon.komoot.io/api/",
  searchLanguage: "en",                              // as the page and the names on the map; a place is found by its own name too
  searchBoundingBox: "5.8,47.2,15.1,55.1",          // west, south, east, north: Germany
  // Names in Latin letters that stand on road signs but that Photon does not know: asked for by the name it knows.
  searchOtherNames: { lefkosia: "Nicosia", lemesos: "Limassol", athina: "Athens" },
  // For the site's own station names, which carry each town's own name: the English (and for some towns the German) one, simplified.
  searchTownNames: { munich: "München", cologne: "Köln", nuremberg: "Nürnberg", hanover: "Hannover", brunswick: "Braunschweig", vienna: "Wien", brussels: "Bruxelles", antwerp: "Antwerpen", ghent: "Gent", bruges: "Brugge", liege: "Liège", luttich: "Liège",
    prague: "Praha", prag: "Praha", pilsen: "Plzeň", copenhagen: "København", kopenhagen: "København", gothenburg: "Göteborg", hague: "Haag", warsaw: "Warszawa", zurich: "Zürich", geneva: "Genève", basle: "Basel", milan: "Milano" },
  // Main stations whose name in the timetable leaves out the town.
  mainStationsWithoutTown: [{ town: "Stuttgart", latitude: 48.784, longitude: 9.1815 }, { town: "München", latitude: 48.14, longitude: 11.561 }],
  searchTypingPauseMilliseconds: 400,
  searchWaitForStationsMilliseconds: 4000,           // the site's own station names are waited for so long when the address search has answered
  searchSpacingMilliseconds: 1000,                   // at most one request per second
  searchWaitMilliseconds: 5000,
  searchSecondTryMilliseconds: 500,                  // a request that fails is sent once more after this pause
  searchRetryAfterFailureMilliseconds: 15000,        // after two failures the stops of the timetable answer for so long
  searchResultCount: 7, searchAskCount: 20,          // shown, and asked for: places in countries that are not on the map fall away
  // Map drawing.
  // Tiles narrower than this many pixels of the picture are stamped into it instead of drawn as hexagons one by one.
  narrowestHexagonPixels: 9,
  // While the map is being moved it is repainted when the view leaves the painted part, or the zoom has changed by this much.
  zoomChangeThatRepaintsWhileMoving: 0.4,
  paintedMarginShare: 0.2,
  // How solid the tiles are over the background map: one strength for every picture, filtered or not, and for the grey start.
  // The lines between the tiles when zoomed in, from zoom fromZoom on; cssWidth is in screen points, the same on every screen.
  tileLines: { colour: "rgba(20,20,26,0.42)", cssWidth: 1, fromZoom: 10.5 },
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
  // The step after the scale: tiles that cannot be reached within 24 hours ("no connection" in the code).
  noConnectionColour: "#8a6d5b",
  noConnectionLabel: "> 24 h",
  // The traced border of a place's tile: the line is at most this wide, and thinner when zoomed out, so that at every
  // zoom at least this share of the tile's area stays free of it.
  markerOutlineVisibleShare: 0.6,
  markerOutlineLargestPixels: 3,
  // A place shows its badge and name when the pointer is this near to its spot: the larger of a number of pixels and
  // a number of tile radii (1 is the tile itself).
  markerPointing: { pixels: 36, tileRadii: 4.5 },
  tileOuterRadiusMetres: 461,                        // centre to a corner, resolution 8
  markerColour: "#0b0b0b",
  tileInnerRadiusMetres: 400,                        // centre to the middle of an edge, resolution 8 (edge about 461 m)
  // The filter "within ...": tiles within the chosen time keep the colours of the scale, all others get this grey.
  filterRestColour: "#d9d8d3",
  // The stops of the filter slider: every "every" minutes up to "upTo" minutes.
  filterFineSteps: [{ upTo: 60, every: 1 }, { upTo: 180, every: 5 }, { upTo: 360, every: 15 }, { upTo: 1440, every: 60 }],
  notCalculatedYetColour: "#d3d2cc",                 // the tiles while the first result is still being calculated
  largestCanvasSide: 2048,                           // pixels of the picture the hexagons are painted on
  firstView: { centre: [10.4, 51.2], zoom: 5.3 },
  germanyBounds: [[5.5, 47.0], [15.5, 55.3]],
  // All countries in view at the start (west, south, east, north), and the farthest the map zooms out.
  boundsOfAllCountries: [[-24.6, 34.5], [34.7, 71.2]], leastZoom: 1,
  selectionZoom: 12.5, zoomAfterAdding: 9,           // the second: after a searched place is added
  // Travel times.
  walkingKilometresPerHour: 4.8,
  directWalkDetourFactor: 1.33,
  footpathMetres: 500, footpathDetourFactor: 1.2, footpathExtraSeconds: 30,   // walks between stops that no file holds (countries.js: walksBetween): the seconds plus the straight line times the factor, fitted to the real ones
  widestGapOnFootMetres: 500,                        // a direct walk crosses no more than this without tiles (open water); outside Germany only, see worker.js
  noConnectionMinutes: 1440,
  // View first: when the visitor has zoomed in, a calculation works out the tiles in view (and viewFirstMarginShare of
  // the view's width and height around it on every side) before all the others, and the page paints them at once. Only
  // when those are fewer than this share of all tiles; otherwise it would save nothing.
  viewFirstLargestShareOfTiles: 0.05,                // about as many as the coarse preview: a wider view is seen sooner through that
  viewFirstMarginShare: 0.2,                         // 0.2 on every side: the view times 1.4
  // Coarse first: a sharpening preview. Right after its search a calculation works out one tile of every hexagon of
  // this coarser resolution (7: one tile in seven), and the page paints the map from those: every tile takes the value
  // of its hexagon's one tile until its own is in. Zoomed in, the tiles in view come first and exact (view first) and
  // the preview covers the rest of the map. Asked of the first place of a list and of a single place added, not of
  // every place of a list. The finished values are the same with or without it. 0 switches this off.
  coarseFirstResolution: 7,
  // Devices short of memory get the coarse tiles (main.js: chooseTileSet): where the browser reports this much memory or
  // less (navigator.deviceMemory, in GB; not every browser reports it), and for so many days after the device closed
  // the page while it worked with the mixed tiles.
  coarseTilesUpToGigabytes: 2, coarseTilesKeptDays: 30,
  // Before a country is switched on, the page says so when the choice would probably take more memory than this. Measured on
  // 23 Dec 2026 in WebKit for Linux at phone size: Germany alone 1.6 to 1.7 GB at its peak, with Denmark and Sweden (0.89 million
  // large tiles) 2.2 GB; Chromium stays below. The limits are chosen, not measured;
  // the first two ask at the same size of countries as before this measurement. iPhones are said to close a page at 1.5 to
  // 2 GB; they report no memory, so a phone without that figure has a limit of its own. A computer that reports more than 8 GB is not asked.
  germanyMegabytes: 1650, megabytesPerMillionTilesAbroad: 600, countriesUpToMegabytes: 2500, countriesUpToMegabytesOnPhones: 2200, countriesUpToMegabytesOnPhonesWithoutMemoryFigure: 1900,
  // A list is calculated starting with the place nearest the weighted middle of its places (false: in list order).
  centralPlaceFirst: true,
  // Memory.
  tilesPerEvaluationStep: 16384,
  // Trial "ahead" (ahead.js): pauses in milliseconds, the most places whose other direction is prepared, the share of a battery below which nothing is.
  ahead: { pauseAfterTap: 200, pauseAfterView: 400, mostPlaces: 3, lowestBatteryShare: 1 / 3 },
  estimateTogetherMilliseconds: 400,                // the same trial: estimates of regions that arrive within this time are shown in one picture
  pictureKeptFromShare: 0.8,                        // trial "estimate": a list that shares this much of its weight with the one on the map keeps its picture instead of an estimate
  mostSearchedTogether: 3,                           // trial "together": the most places in one search. More is faster but costs memory: 12 places 15.8 s with 3, 11.2 s with 12, peak 2.5 and 4.3 GB
  placesThatTakeAWhile: 15,                          // from here on the page says that the first calculation takes a while
  resultsKeptInMemory: 12,                           // single results held in memory, 26 MB each; with more places the page keeps only their sums
  resultsKeptInMemoryOnPhones: 4,                    // phones have less memory to spare while the timetable is loaded
  // Results kept in the browser between visits (storage.js), in the compact layout (compact.js; ready-made lists stay in
  // their own, listfile.js): hourly minutes in
  // whole numbers, off by at most keptSumToleranceMinutes more (keptSumToleranceShare of the value for long times); the
  // hours without a connection are kept exactly. One place's result takes 2 to 3 MB that way (13 MB without loss), the
  // sums of a list 2 to 4 MB whatever the number of places. All 16 views of a saved list are prepared in the
  // background and kept as sums: 30 to 60 MB a list. Views prepared in the background never push out what the visitor
  // has looked at.
  resultStorageName: "germany-travel-times-results-v1",
  resultStorageMegabytes: 600,
  resultFormat: 3,                                   // raise when the stored files change their layout
  keptSumToleranceMinutes: 1,
  keptSumToleranceShare: 0.01,                       // for long times: this share of the value, when that is more
  keptSumReferenceCount: 12,                         // how many tiles back the packing looks for a similar one; more is smaller and slower
  millisecondsBeforeSumsAreKept: 1500,
  storageWorkers: 3,                                 // workers that pack and unpack kept results side by side; never more than the cores less one
  storageWorkerIdleMillisecondsBeforeRelease: 4000,
  singleResultsWaitingAtMost: 12,                    // single results wait to be packed while calculations run; beyond this many, one is packed at a time all the same
  // Up to so many places a tile names each one's time and the map can show the longest trip: 2 bytes per tile, place and part of the day.
  severalMostPlaces: 12, severalMostPlacesOnPhones: 6, severalMostMegabytes: 165, severalMostMegabytesOnPhones: 85,
  placesNamedPerTile: 6,                             // with more places, a tile names only the nearest and the farthest three
  prestoredListsFile: "lists.json",
  // Where the ready-made results of the lists lie: "" on this site, or the address of another one that holds the same
  // folder data/ and lets this page read it (with a slash at the end). Which files exist is in this site's manifest.json.
  readyMadeAddress: "",
  // Short names of ready-made lists in links (#list=esn-germany): link name -> the list's name in lists.json. A list
  // without an entry is reached by its own name in small letters with hyphens (esn-east). Keep old names: links are passed on.
  listLinkNames: { "esn-germany": "ESN Germany: all sections", "esn-south-west": "ESN South-West (SWAG)" },
  engineIdleMillisecondsBeforeRelease: 90000,
  engineIdleMillisecondsBeforeReleaseOnPhones: 1000, // iPhones close a page at about 1.5 to 2 GB; the next place loads the timetable again from the browser's store
  // Calculations side by side, each in an engine of its own with its own timetable (about 0.4 GB each). The device
  // decides how many (engineLimitOf in calculations.js); these are the ceilings.
  // Which kinds of day stand before and after each: trips run past midnight.
  daysAround: { weekday: {}, friday: { yesterday: "weekday", tomorrow: "saturday" }, saturday: { yesterday: "friday", tomorrow: "sunday" }, sunday: { yesterday: "saturday", tomorrow: "weekday" } },
  enginesSideBySide: 3,                              // at most, on a device that reports 8 GB of memory or more; a fourth gained nothing on 4 cores and was not tried on more
  enginesSideBySideWithoutMemoryFigure: 2,           // browsers that do not report the device's memory
  // With other countries an engine takes more, so fewer run side by side: as many as stay within this together. Measured
  // on Fridays, the largest day: 0.47 GB for Germany (three engines), 0.57 with three small countries (two), 0.87 with about seven (one).
  enginesMegabytes: 1500, engineBytesPerHop: 30,
  enginesSideBySideInBackground: 2,                  // the other views of a saved list are prepared with at most this many
  // Other countries: one without a place of the visitor has the large tiles only (about 800 m apart), until one of its tiles
  // is this wide in view and the map has rested this long; then it gets the small ones for the rest of the visit.
  largeTilePixelsThatAskForSmall: 12, millisecondsBeforeSmallTiles: 500,
  extraEngineIdleMillisecondsBeforeRelease: 15000,   // the engines beyond the first give their memory back soon
  storageKey: "germany-travel-times-v1",
  // Downloads: when no bytes arrive for this long, the one file is asked for again, after these pauses.
  downloadMillisecondsWithoutBytes: 9000,
  downloadPauses: [1000, 2000, 4000],                // so four tries; a ready-made list, which can be calculated instead, gets one fewer
  slowLineBytesPerSecond: 1500000,                   // region map: below this, what a new place needs goes first and the rest one file at a time
  downloadsSideBySide: 4,                            // files loaded at the same time by the page, and by each worker
  // A file that trickles: under this speed over this long while the other files of the visit came ten times as fast. A second
  // request for it then runs beside the first. When everything trickles there is no second request, but a note after a while.
  downloadSlowBytesPerSecond: 50000, downloadSlowMilliseconds: 8000, downloadBytesThatTellSpeed: 200000,
  downloadExtraRequests: 4,                          // for one file and try, one at a time
  downloadExtraRequestsAtOnce: 2,                    // for all files together, so that a connection that turns slow is not loaded twice over
  downloadTrickleMillisecondsBeforeNote: 20000,
  dataCacheName: "germany-travel-times-data-v1",
};

export const KINDS_OF_DAY = [
  { key: "weekday", label: "Mon–Thu" }, { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" }, { key: "sunday", label: "Sunday" },
];
// "deutschlandticket": only trips the Deutschlandticket covers (the marker of prep/ticket_coverage.py) may be used.
export const TICKET_MODES = [{ key: "all", label: "All connections" }, { key: "deutschlandticket", label: "D-Ticket only" }];
// "from" comes first and is where the page starts: people looking for a place to meet travel from their places.
// Trials: what the owner wants to compare before deciding (main.js: readTrials). One entry per trial:
//   { key: "strength", label: "Tile strength", options: [{ key: "68", label: "68%" }, { key: "80", label: "80%" }], default: "68" }
// key is the part of the address (&strength=80), default the option that is the page's own setting. The code the trial
// changes asks trialChoice(key). restarts: true for one that the page has to start again for.
// look: what to look for, one short sentence.
export const TRIALS = [{ key: "ahead", label: "Before the click", options: [{ key: "off", label: "As now" }, { key: "on", label: "Work ahead" }], default: "off" },
  { key: "together", label: "Several places", options: [{ key: "off", label: "One after the other" }, { key: "on", label: "Searched together" }], default: "off" },
  { key: "estimate", label: "Long lists", options: [{ key: "off", label: "As now" }, { key: "on", label: "Estimate first" }], default: "off" }];
export const ACROSS_PLACES = [{ key: "average", label: "On average" }, { key: "longest", label: "Longest trip" }];
export const DIRECTIONS = [{ key: "from", label: "← from the places" }, { key: "to", label: "→ to the places" }];

