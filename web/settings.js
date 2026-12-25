// Everything that might be changed without touching the rest of the code.
export const settings = {
  longerChangeSeconds: 900,                          // what CHANGE_TIMES "longer" adds to every change
  goodPlaceMinutes: 15,                              // a tile is a good place when its average is so close to the best
  goodPlaceLead: 10,                                 // the longest trip there must be longer than the second longest by so much: only one tile in seven is looked at
  unusualFrom: 0.8,                                  // a line of the card counts as unusual when it stands on at most one tile in five
  mostUnusualLines: 1,                               // so many of them stay on the card, the rest is behind "More"
  // Background map. A MapLibre style address; the spare sources of TECHNICAL-NOTES 6.1 would go here.
  mapStyleAddress: "https://tiles.openfreemap.org/styles/liberty",
  // Address search (Photon by komoot).
  searchAddress: "https://photon.komoot.io/api/",
  searchLanguage: "en",                              // as the page and the names on the map; a place is found by its own name too
  searchBoundingBox: "5.8,47.2,15.1,55.1",          // west, south, east, north: Germany
  // Names in Latin letters that stand on road signs but that Photon does not know: asked for by the name it knows.
  searchOtherNames: { lefkosia: "Nicosia", lemesos: "Limassol", athina: "Athens", helsingfors: "Helsinki", abo: "Turku" },
  // For the site's own station names, which carry each town's own name: the English (and for some towns the German) one, simplified.
  searchTownNames: { munich: "München", cologne: "Köln", nuremberg: "Nürnberg", hanover: "Hannover", brunswick: "Braunschweig", vienna: "Wien", brussels: "Bruxelles", antwerp: "Antwerpen", ghent: "Gent", bruges: "Brugge", liege: "Liège", luttich: "Liège",
    prague: "Praha", prag: "Praha", pilsen: "Plzeň", copenhagen: "København", kopenhagen: "København", gothenburg: "Göteborg", hague: "Den Haag", warsaw: "Warszawa", zurich: "Zürich", geneva: "Genève", basle: "Basel", milan: "Milano",
    // The other second names (Bucharest, Straßburg) come from townnames.js; these are not in it, or lead elsewhere.
    corunna: "Coruña", kaschau: "Košice", laibach: "Ljubljana", wilna: "Vilnius", louvain: "Leuven", elsinore: "Helsingør", abo: "Turku" },
  // Main stations whose name in the timetable leaves out the town.
  mainStationsWithoutTown: [{ town: "Stuttgart", latitude: 48.784, longitude: 9.1815 }, { town: "München", latitude: 48.14, longitude: 11.561 }, { town: "Dublin", latitude: 53.3531, longitude: -6.2459 }],
  searchTypingPauseMilliseconds: 400,
  resultTimesPause: 800, resultTimesAsked: 3,             // so long after the last change of the list, times the map does not have yet are asked for, for so many of the first results
  searchWaitForStationsMilliseconds: 1000,           // the site's own station names are waited for so long when the address search has answered
  searchOwnStationsAfterMilliseconds: 500, searchOwnStationsFirst: 4,   // address search slower than this: so many of the site's own train stations are shown meanwhile
  searchSpacingMilliseconds: 1000,                   // at most one request per second
  searchWaitMilliseconds: 5000,
  searchSecondTryMilliseconds: 500,                  // a request that fails is sent once more after this pause
  searchRetryAfterFailureMilliseconds: 15000,        // after two failures the stops of the timetable answer for so long
  searchResultCount: 7, searchAskCount: 20,          // shown, and asked for: places in countries that are not on the map fall away
  // The other direction worked out in advance (ahead.js): pauses in milliseconds after the map is complete and after anything the visitor does, the most
  // places, how often it is begun again for the same places, and below which battery and up to which memory not at all.
  ahead: { pauseAfterView: 1000, pauseAfterAction: 2500, mostPlaces: 3, mostPlacesOnPhones: 1, mostTries: 5, lowestBatteryShare: 1 / 3, littleMemoryGigabytes: 4 },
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
  noConnectionColour: "#886078",
  // The start map (startmap.js): the average time to everyone, while no place is chosen. Purple is the hue of "6–24 h"; the borders, in minutes, are fine near 24 h,
  // where the averages of whole countries lie within half an hour. "said": the borders that the legend names; the others stand in the field's title.
  startMap: {
    borders: [840, 960, 1080, 1200, 1320, 1380, 1410, 1422, 1428, 1434],
    said: { 840: "14", 960: "16", 1080: "18", 1200: "20", 1320: "22", 1380: "23" },
    colours: ["#f3eafe", "#e4d3fa", "#d2baef", "#b99bdc", "#a17ec9", "#8260ac", "#644291", "#462473", "#2a0955", "#1d053c", "#14022c"],
  },
  noConnectionLabel: "over 24 h",
  // The traced border of a place's tile: the line is at most this wide, and thinner when zoomed out, so that at every
  // zoom at least this share of the tile's area stays free of it.
  markerOutlineVisibleShare: 0.6,
  markerOutlineLargestPixels: 3,
  tappedRoom: 58,                                    // pixels between the card and the chosen spot under it: room for its name
  tappedRoomAside: 40,                               // the same beside the card
  unusualPart: 0.15, unusualMinutes: 10,             // a part of the day stands out when it is this part of the time and this many minutes away from it
  rareLine: 0.8,                                     // ON TRIAL: a line of a card trial comes forward when at most one town in five of the country has such a line
  tappedPause: 180,                                  // milliseconds the card must keep its height before the map moves
  equalMinutes: 5, shortAverage: 30, equalMinutesWhenShort: 2, // two averages this close count as equal; closer still below half an hour
  tappedPatience: 1500,                              // milliseconds after which the map moves although the time is not there yet
  placeDotZoom: 10,                                  // from this zoom outwards a ring marks each place, its traced tile being too small to see there
  countriesInViewZoom: 7,                                            // ON TRIAL (legendwords): below this zoom whole countries are in view, and the legend says what no colour means
  farGroundColour: "#e9e8e4",                        // ON TRIAL (ground): land without tiles below that zoom
  // A place shows its badge and name when the pointer is this near to its spot: the larger of a number of pixels and
  // a number of tile radii (1 is the tile itself).
  markerPointing: { pixels: 36, tileRadii: 4.5 },
  tileOuterRadiusMetres: 461,                        // centre to a corner, resolution 8
  markerColour: "#0b0b0b",
  tileInnerRadiusMetres: 400,                        // centre to the middle of an edge, resolution 8 (edge about 461 m)
  // The filter "Show tiles": tiles outside the chosen times turn grey. Which of these greys stands farthest from the colours at the edge of the range is chosen by restGreyFor
  // (combine.js) from "apart": per colour of the scale how far each grey stands from it. Made and explained by checks/rest_greys.mjs.
  suitColours: [["#6d65fe", "#a8a3fc", "#d5d3fb"], ["#ada21e", "#cdc77b", "#e6e3c1"], ["#a80391", "#ca6abd", "#e5badf"], ["#1d9387", "#7abeb7", "#c0dfdc"]],      // trial "suits": one row a place, strong, middle, pale
  restGreys: { colours: ["#e2e2e2", "#a0a0a0", "#767676"], favour: 10, restsAfter: 300, apart: [[195,212,256], [303,235,206], [114,128,193], [221,133,108], [397,304,217], [170,204,258], [281,242,242], [137,162,218], [213,122,95], [319,237,189], [473,386,318], [107,131,200], [182,111,122], [305,204,138], [468,377,269], [252,171,67]] },
  // The stops of the filter slider: every "every" minutes up to "upTo" minutes.
  filterFineSteps: [{ upTo: 60, every: 1 }, { upTo: 180, every: 5 }, { upTo: 360, every: 15 }, { upTo: 1440, every: 60 }],
  oldColourShare: 0.4,                               // how much of its colour a tile keeps while another direction or day is calculated; the rest is grey
  notCalculatedYetColour: "#d3d2cc",                 // the tiles while the first result is still being calculated
  notYetWithFilterColour: "#a9adb5",                 // the same while a filter is on
  largestCanvasSide: 2048,                           // pixels of the picture the hexagons are painted on
  firstView: { centre: [10.4, 51.2], zoom: 5.3 },
  germanyBounds: [[5.5, 47.0], [15.5, 55.3]],
  // All countries in view at the start (west, south, east, north), and the farthest the map zooms out.
  boundsOfAllCountries: [[-24.6, 34.5], [34.7, 71.2]], leastZoom: 1,
  resultsNumber: 2,                                  // raised by hand when a repair changes results while the data stay: what browsers have kept is then calculated anew
  nearMissPixels: 16,                                // how far beside the tiles a tap by finger still counts: about a quarter of a centimetre
  zoomToChoose: 7, zoomPerTap: 3,                    // from which zoom the first tap by finger chooses a tile; 3 steps closer keep the area under a fingertip in view
  selectionZoom: 12.5, zoomAfterAdding: 9,           // the second: after a searched place is added
  zoomOfOnePlace: 10, zoomOfOnePlaceOnPhones: 9.5,   // ON TRIAL (opening): how close a single place is shown: about 48 km from side to side on a laptop, 27 on a phone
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
  // the first asks at the same size of countries as before this measurement, the second so that France or Sweden alone (2.1 to 2.2 GB) is asked about. iPhones are said to close a page at 1.5 to
  // 2 GB; they report no memory, so a phone without that figure has a limit of its own. A computer that reports 32 GB is not asked.
  // Tiles and timetable are counted apart since Great Britain, which has few tiles and more rides than Germany.
  // allCountriesFromGigabytes: a computer that reports so much loads every country at the start, the others as they are needed. Measured on
  // 23 Dec 2026 with 20 countries and one engine, all processes of the browser: 6.2 GB with three places, 8.0 GB after zooming out.
  allCountriesFromGigabytes: 32, countriesUpToMegabytesFrom16Gigabytes: 4000,
  germanyMegabytes: 1650, megabytesPerMillionTilesAbroad: 490, countriesUpToMegabytes: 2500, countriesUpToMegabytesOnPhones: 2040, countriesUpToMegabytesOnPhonesWithoutMemoryFigure: 1900,
  // A list is calculated starting with the place nearest the weighted middle of its places (false: in list order).
  centralPlaceFirst: true,
  // Memory.
  tilesPerEvaluationStep: 16384,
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
  // The example before the first own place: a main station. box: west, south, east, north of the part its ready-made times cover (prototype/make_example.mjs); after a change make them again.
  startsWithExample: false,                          // the start map (startMap above) stands in its place
  examplePlace: { name: "Berlin", latitude: 52.525, longitude: 13.369, zoom: 8, box: [11.97, 51.87, 14.77, 53.17] },
  resultStorageName: "germany-travel-times-results-v1",
  resultStorageMegabytes: 600,
  recentPictures: 4,                                 // the colours of so many views are held in memory, one byte per tile each, to be shown at once when the visitor goes back
  millisecondsBeforePictureIsKept: 1000,             // how long a complete view must stand before its colours are kept for the next visit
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
  arrivingMostPlaces: 6, arrivingMostPlacesOnPhones: 3,       // more needs too much memory: highest measured on a laptop, Monday to Thursday, 6 places 2.0 GB, 9 places 2.6, 12 places 3.1; phone size, 3 places 1.1
  placesInTurn: 3,                                            // after a change to "Arrive by" or back: so many places at a time are worked out over the whole view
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
  daysAround: { weekday: {}, friday: { yesterday: "weekday", tomorrow: "saturday" }, saturday: { yesterday: "friday", tomorrow: "sunday" }, sunday: { yesterday: "saturday", tomorrow: "weekday" },
    thursday: { yesterday: "weekday", timetable: "weekday", tomorrow: "friday" } },      // only searched as the day before a Friday
  // "Arrive by": the day whose evening counts too, where it is not like the day itself.
  dayBefore: { friday: "thursday", saturday: "friday", sunday: "saturday" },
  enginesSideBySide: 3,                              // at most, on a device that reports 8 GB of memory or more; a fourth gained nothing on 4 cores and was not tried on more
  enginesSideBySideWithoutMemoryFigure: 2,           // browsers that do not report the device's memory
  // With other countries an engine takes more, so fewer run side by side: as many as stay within this together on a device
  // that reports 8 GB; with 16 GB twice as much, from 24 GB three times (engineLimitOf). Measured
  // on Fridays, the largest day: 0.47 GB for Germany (three engines), 0.57 with three small countries (two), 0.87 with about seven (one).
  // At most three with all countries: with four and eight places the page took 10.1 GB (23 Dec 2026, 19 countries, Chromium).
  enginesMegabytes: 1500, enginesMegabytesAtMost: 4500, engineBytesPerHop: 30,
  enginesSideBySideInBackground: 2,                  // the other views of a saved list are prepared with at most this many
  // Other countries: one without a place of the visitor has the large tiles only (about 800 m apart), until one of its tiles
  // is this wide in view and the map has rested this long; then it gets the small ones for the rest of the visit.
  largeTilePixelsThatAskForSmall: 12, millisecondsBeforeSmallTiles: 500,
  // Trial "window": in so many regions, those with the shortest coarse tiles, every tile is looked at for the best time.
  regionsLookedAtForBest: 4,
  // ... and it is looked for around the places, with this much room: so many degrees and this share of their extent.
  // How often an open page looks whether the last day of a country has passed (countries.json: shown_until).
  millisecondsBetweenExpiryLooks: 600000,
  extraEngineIdleMillisecondsBeforeRelease: 15000,   // the engines beyond the first give their memory back soon
  storageKey: "germany-travel-times-v1",
  searchedKept: 20, searchedShown: 5,                     // so many places chosen from the search are remembered in this browser, so many of them are offered
  // Downloads: when no bytes arrive for this long, the one file is asked for again, after these pauses.
  downloadMillisecondsWithoutBytes: 9000,
  downloadPauses: [1000, 2000, 4000],                // so four tries; a ready-made list, which can be calculated instead, gets one fewer
  streetMapFirstMilliseconds: 20000, fastLineBytesPerSecond: 1500000,      // on a first visit slower than this the street map comes before the tiles of all countries, for so long at most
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
// TICKET_PAGE: while the timetables of "D-Ticket only" are missing here, the address of a page that has them. Then this page does not offer
// the choice, and whoever made it before or comes with it in a link is told and gets the way there. Empty: this page has it.
export const TICKET_PAGE = "";
export const TICKET_MODES = [{ key: "all", label: "All connections" }, { key: "deutschlandticket", label: "D-Ticket only" }].filter(({ key }) => key === "all" || !TICKET_PAGE);
// "from" comes first and is where the page starts: people looking for a place to meet travel from their places.
// Trials: what the owner wants to compare before deciding (main.js: readTrials). One entry per trial:
//   { key: "strength", label: "Tile strength", options: [{ key: "68", label: "68%" }, { key: "80", label: "80%" }], default: "68" }
// key is the part of the address (&strength=80), default the option that is the page's own setting. The code the trial
// changes asks trialChoice(key). restarts: true for one that the page has to start again for.
// look: what to look for, one short sentence.
export const TRIALS = [
  { key: "newdesign", label: "New design", options: [{ key: "off", label: "Off" }, { key: "on", label: "One sentence in four lines" }], default: "off", restarts: true, look: "The page as one sentence: Where from? When? How? Which areas? Each line opens its setting." },
  { key: "night", label: "Night", options: [{ key: "off", label: "Off" }, { key: "auto", label: "Like the device" }, { key: "on", label: "Always dark" }], default: "off", look: "Dark panels and a dimmed map, for the evening." },
  { key: "summits", label: "Minutes on the map", options: [{ key: "off", label: "Off" }, { key: "on", label: "At places that stand out" }], default: "off", look: "Places that are quicker to reach than the land around them carry their minutes. Zoom in for more." },
  { key: "level", label: "Panel before the first place", options: [{ key: "all", label: "Everything, as now" }, { key: "first", label: "Only what already works" }], default: "all", look: "Open the panel without any place: it only holds what already works." },
  { key: "tidy", label: "Less at once", options: [{ key: "off", label: "As now" }, { key: "on", label: "Only what the step needs" }], default: "off", look: "Start without places, add one, tap a spot, add a second: only what the step needs is there." },
  { key: "legendmark", label: "The tapped tile on the colour scale", options: [{ key: "off", label: "As now" }, { key: "on", label: "Its field is framed" }], default: "off", look: "Tap a few spots: the legend frames the colour of each." },
  { key: "resultmaps", label: "Search results with a small map", options: [{ key: "off", label: "As now" }, { key: "on", label: "Outline and dot" }], default: "off", look: "Search for “Neustadt”: small maps tell places of one name apart." },
  // Third list, by theme (trials/interface/third-list.md).
  { key: "day", label: "Slide through the day", options: [{ key: "off", label: "Off" }, { key: "on", label: "A slider for the hour of leaving" }], default: "off", look: "Move the slider “Leaving” from morning to night: the map shows the trips that leave in that hour." },
  { key: "when", label: "Trip picker", options: [{ key: "off", label: "As now" }, { key: "on", label: "One line that opens a picker" }], default: "off", look: "Turn the hours, or press “Evening”: the map shows the trips that set off then. The shaded hours count." },
  { key: "whenplace", label: "Trip picker on a laptop", options: [{ key: "beside", label: "Beside the panel" }, { key: "inside", label: "In the panel" }], default: "beside", look: "The picker opens in the side panel, under its line, and the map stays free. Turn the hours with the mouse." },
  { key: "times", label: "Clock times on the card", options: [{ key: "off", label: "Off" }, { key: "on", label: "When to leave, when you are there" }], default: "off", look: "Choose one hour in the trip picker and tap a spot: under each place stand the times of the trip. Tap them for more." },
  { key: "goodfor", label: "What a trip is good for", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a spot: the card says whether it is near enough for an evening or a day out, or calls for a night there." },
  { key: "daylight", label: "There before dark", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a spot over an hour away: the card says until when to leave to be there before sunset." },
  { key: "overnight", label: "Until when the same day", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a far spot: if little runs late, the card says until when to leave to arrive the same day." },
  { key: "usual", label: "Quicker than usual", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a spot: the card says when a trip is much quicker or slower than usual for its distance in that country." },
  { key: "slow", label: "What makes it slow", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Waiting, walking and the rest" }], default: "off", look: "Tap a spot: the card says how much is waiting and walking. \"Where does the time go?\" follows the trips of the whole day." },
  { key: "without", label: "What if a line didn’t run", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button on the card" }], default: "off", look: "Tap a spot and press the button on the card: how much longer it takes without the line used most there, and the way out." },
  { key: "openup", label: "How quickly a place opens up", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button under “Show tiles”" }], default: "off", look: "With one place, press the button under “Show tiles”: how many people you reach after 1, 2 or 6 hours, and what is usual there." },
  { key: "weeklist", label: "Week at a glance, for lists", options: [{ key: "off", label: "Off" }, { key: "on", label: "Four days on the card" }], default: "off", look: "With seven places or more, or by the longest trip, tap a town and press “More”: all four kinds of day for the whole list." },
  { key: "leaveby", label: "All there by 22:00", options: [{ key: "off", label: "Not named" }, { key: "on", label: "On the card" }], default: "off", look: "Tap where you want to meet: the card says when the first of you has to leave to be there by 22:00." },
  { key: "share", label: "Who shares the ride?", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button on the card" }], default: "off", look: "Tap where you want to meet and press “Who shares the ride?”: who sits in the same train, and from where." },
  { key: "company", label: "How many travel together?", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button on the card, from 5 places" }], default: "off", look: "With 5 places or more, tap where you want to meet and press “How many travel together?”." },
  { key: "end", label: "When should the meeting end?", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button on the card" }], default: "off", look: "Tap where you meet and press “When should it end?”: a few minutes can save half an hour on the way home." },
  { key: "together", label: "Hours together", options: [{ key: "off", label: "Not named" }, { key: "on", label: "A line on the card" }], default: "off", look: "Tap a town: the card says how long all of you can be there together on one day. Tap the line for the reason." },
  { key: "suits", label: "Whom does it suit best?", options: [{ key: "off", label: "Not offered" }, { key: "on", label: "A button under the colours" }], default: "off", look: "With two to four places, press “Whom does it suit best?” under the colours: each place has a colour, pale where it is fair." },
  { key: "second", label: "A second meeting place", options: [{ key: "off", label: "Not offered" }, { key: "on", label: "A button on the card" }], default: "off", look: "With five or more places, tap a town and ask for a second meeting place: the map shows where it helps most." },
  { key: "hear", label: "Hear the map", options: [{ key: "off", label: "Off" }, { key: "on", label: "Quarter hours" }, { key: "halves", label: "Half hours" }, { key: "motion", label: "Fast motion" }], default: "off", look: "Press “Hear the map”, rest on a spot and count the travel time by ear." },
  { key: "ahead", label: "The other direction at once", options: [{ key: "off", label: "Worked out when asked" }, { key: "on", label: "Worked out in advance" }], default: "off", look: "Leave the finished map alone for a few seconds, then press “→ to the places”: that map is there at once." },
  // Regular for everyone already: no switch, only a link that plays an example (#trials=1&towns=on&show=1).
  { key: "sliders", label: "One slider for each place", options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }], default: "off", isShown: true, look: "Under Places, set a limit for one place: the map then keeps only tiles within it." },
  { key: "towns", label: "List of towns", options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }], default: "off", isShown: true, look: "Under Show, “List of towns” names the towns in view, the quickest first. Copy them for a spreadsheet." },
  { key: "more", label: "“More” on the card", options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }], default: "off", isShown: true, look: "Tap a spot, then “More”: good hours, how often a trip leaves, the last trip, the way back and the whole week." },
];
export const CHANGE_TIMES = [{ key: "usual", label: "" }, { key: "longer", label: "15 more minutes for each change" }];
export const ACROSS_PLACES = [{ key: "average", label: "On average" }, { key: "longest", label: "Longest trip" }];
export const DIRECTIONS = [{ key: "from", label: "← from the places" }, { key: "to", label: "→ to the places" }];

// The filter "Residents nearby": how many people live within so many kilometres of the middle of a tile, in steps. prototype/residents_around.mjs works it out for every
// tile when the page is packed; other numbers here need a new packing.
export const residentsAround = { radius: 1, steps: [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000] };
