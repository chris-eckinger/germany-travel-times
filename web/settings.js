// Everything that might be changed without touching the rest of the code.
export const settings = {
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
  resultTimesPause: 800, resultTimesAsked: 3,             // trial "times": so long after the last change of the list, times the map does not have yet are asked for, for so many of the first results
  searchWaitForStationsMilliseconds: 1000,           // the site's own station names are waited for so long when the address search has answered
  searchOwnStationsAfterMilliseconds: 500, searchOwnStationsFirst: 4,   // address search slower than this: so many of the site's own train stations are shown meanwhile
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
  tappedRoom: 58,                                    // ON TRIAL: pixels between the card and the tapped spot on a phone: room for its name and time
  tappedRoomAside: 40,                               // ON TRIAL: the same beside the card on a laptop (trial card=map)
  unusualPart: 0.15, unusualMinutes: 10,             // ON TRIAL (shortcard): a part of the day stands out when it is this part of the time and this many minutes away from it
  mostUnusualLines: 2,                               // ON TRIAL (shortcard): so many unusual lines at once, the rest behind "More"
  tappedPause: 180,                                  // ON TRIAL: milliseconds the card must keep its height before the map moves
  equalMinutes: 5, shortAverage: 30, equalMinutesWhenShort: 2, // ON TRIAL (changes): two averages this close count as equal; closer still below half an hour
  tappedPatience: 1500,                              // ON TRIAL: milliseconds after which the map moves although the time is not there yet
  placeDotZoom: 10,                                  // ON TRIAL: from this zoom outwards a dot marks each place, its traced tile being too small to see there
  countriesInViewZoom: 7,                                            // ON TRIAL (legendwords): below this zoom whole countries are in view, and the legend says what no colour means
  farGroundColour: "#e9e8e4",                        // ON TRIAL (ground): land without tiles below that zoom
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
  oldColourShare: 0.4,                               // how much of its colour a tile keeps while another direction or day is calculated; the rest is grey
  notCalculatedYetColour: "#d3d2cc",                 // the tiles while the first result is still being calculated
  largestCanvasSide: 2048,                           // pixels of the picture the hexagons are painted on
  firstView: { centre: [10.4, 51.2], zoom: 5.3 },
  germanyBounds: [[5.5, 47.0], [15.5, 55.3]],
  // All countries in view at the start (west, south, east, north), and the farthest the map zooms out.
  boundsOfAllCountries: [[-24.6, 34.5], [34.7, 71.2]], leastZoom: 1,
  resultsNumber: 2,                                  // raised by hand when a repair changes results while the data stay: what browsers have kept is then calculated anew
  nearMissPixels: 16,                                // how far beside the tiles a tap by finger still counts: about a quarter of a centimetre
  zoomToChoose: 7, zoomPerTap: 3,                    // trial "firsttap": from which zoom a tap chooses a tile; 3 steps closer keep the area under a fingertip in view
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
  examplePlace: { name: "Berlin", latitude: 52.525, longitude: 13.369, zoom: 8 },      // trial "example": the main station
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
  hardlyAnyTiles: 0.005,           // up to this part of the ground in view within the time of "Show tiles", the page says so beside the slider
  widestAreaForColours: 150,       // kilometres: "Colours for this area" is offered up to this width of the view (trial window=area)
  roomAroundPlacesForBest: { degrees: 0.5, share: 0.15 },
  // How often an open page looks whether the last day of a country has passed (countries.json: shown_until).
  millisecondsBetweenExpiryLooks: 600000,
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
  { key: "fairness", label: "Fairness", options: [{ key: "off", label: "As now" }, { key: "on", label: "Show it" }], default: "off", look: "Tap a town: the card says how evenly the trip is shared. “Short and fair” colours the map by it." },
  { key: "now", label: "Now", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button before Mon–Thu" }], default: "off", look: "Press “Now”: the map shows the trips that leave in the coming hour." },
  { key: "night", label: "Night", options: [{ key: "off", label: "Off" }, { key: "auto", label: "Like the device" }, { key: "on", label: "Always dark" }], default: "off", look: "Dark panels and a dimmed map, for the evening." },
  { key: "where", label: "Whereabouts", options: [{ key: "off", label: "Off" }, { key: "on", label: "Known town on the card" }], default: "off", look: "Tap a spot in a country you know little: the line under the name says which town is near." },
  { key: "picture", label: "Save as picture", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }], look: "Press “Save as picture” to keep the map with its colours, as an image to send." },
  { key: "spread", label: "Play the map", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a play button" }], look: "Press ▶ beside “Show tiles”: the map fills up as time passes." },
  { key: "changes", label: "What changes from the spot before", options: [{ key: "off", label: "Not said" }, { key: "on", label: "Who travels less, who more" }], default: "off", look: "Tap one town, then another: the card says who travels less there, and who more." },
  { key: "copy", label: "Copy as text", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button on the card" }], default: "off", look: "Tap a town and press “Copy as text” to get a message for your friends." },
  { key: "slide", label: "Minutes under the finger", options: [{ key: "off", label: "Tap only" }, { key: "on", label: "Hold, then slide" }, { key: "buzz", label: "The same, with a tick at a new colour" }], default: "off", look: "Rest a finger on the map until the time appears, then slide it around." },
  { key: "firsttap", label: "First tap, far out", options: [{ key: "choose", label: "Chooses a tile" }, { key: "closer", label: "Comes closer" }], default: "choose", look: "Choose your town only by tapping the map: the first tap comes closer." },
  { key: "wait", label: "Waiting for the departure", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Time without it on the card" }], default: "off", look: "Tap a spot: the card also says how long the trip is if you know the timetable and do not wait." },
  { key: "look", label: "Show a spot to others", options: [{ key: "off", label: "Not offered" }, { key: "on", label: "A link on the card" }], default: "off", look: "Tap a spot and copy its link: whoever opens it sees their own time to it." },
  { key: "tapped", label: "The tapped spot on the phone", options: [{ key: "covered", label: "As now" }, { key: "visible", label: "Stays in view" }], default: "covered", look: "Tap a spot in the upper half of the map: it stays in view beside its card." },
  { key: "summits", label: "Minutes on the map", options: [{ key: "off", label: "Off" }, { key: "on", label: "At places that stand out" }], default: "off", look: "Places that are quicker to reach than the land around them carry their minutes. Zoom in for more." },
  { key: "waiting", label: "While another direction or day is calculated", options: [{ key: "grey", label: "Grey" }, { key: "faded", label: "Old colours, faded" }], default: "grey", look: "Switch the day or the direction: the old colours stay, faded, until the new ones are there." },
  { key: "dots", label: "Your places when zoomed out", options: [{ key: "off", label: "No mark" }, { key: "on", label: "A dot" }], default: "off", look: "Zoom far out: a dot shows where your places are." },
  { key: "legendwords", label: "Words of the legend", options: [{ key: "now", label: "As now" }, { key: "clearer", label: "Clearer" }], default: "now", look: "Read the legend: it says whose time the colours show." },
  { key: "legendcolours", label: "Colours of the legend", options: [{ key: "full", label: "Full strength" }, { key: "map", label: "As on the map" }], default: "full", look: "Compare a colour on the map with the legend: both look the same." },
  { key: "undo", label: "After a place is removed", options: [{ key: "off", label: "As today" }, { key: "on", label: "Offer Undo" }], default: "off", look: "Remove a place with its cross: “Undo” brings it back." },
  { key: "ground", label: "Land when zoomed out", options: [{ key: "green", label: "As now" }, { key: "grey", label: "Grey" }], default: "green", look: "Zoom out: land without travel times is grey instead of green." },
  { key: "window", label: "Colours from the shortest time", options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }, { key: "area", label: "On, also for one area" }], default: "off", look: "Choose the second view under “Show”: the colours start at the shortest time around." },
  { key: "before", label: "When the day or the direction changes", options: [{ key: "off", label: "As now" }, { key: "on", label: "A line shows the reach before" }], default: "off", look: "Set “Show tiles” to 1 hour and change the day: a line shows how far you got before." },
  { key: "level", label: "Panel before the first place", options: [{ key: "all", label: "Everything, as now" }, { key: "first", label: "Only what already works" }], default: "all", look: "Open the panel without any place: it only holds what already works." },
  { key: "shortcard", label: "What the card says", options: [{ key: "off", label: "Everything, as now" }, { key: "on", label: "Only what is unusual" }], default: "off", look: "Tap a few spots: the card only says what is unusual, the rest is behind “More”." },
  { key: "cardnow", label: "Card at once", options: [{ key: "off", label: "calculating…" }, { key: "on", label: "about, then exact" }], default: "off", look: "Zoom out and tap: a rough time stands there at once, the exact one follows." },
  { key: "tidy", label: "Less at once", options: [{ key: "off", label: "As now" }, { key: "on", label: "Only what the step needs" }], default: "off", look: "Start without places, add one, tap a spot, add a second: only what the step needs is there." },
  { key: "gaps", label: "Missing town buses", options: [{ key: "off", label: "On every card of the country" }, { key: "near", label: "Only where they are missing" }], default: "off", look: "Tap a spot in Delmenhorst: the card says that its town buses are missing, and only there." },
  { key: "card", label: "The card on a laptop", options: [{ key: "panel", label: "In the panel, as now" }, { key: "map", label: "On the map" }], default: "panel", look: "Tap a few spots: the card lies on the map, and the controls in the panel stay where they are." },
  { key: "legendmark", label: "The tapped tile on the colour scale", options: [{ key: "off", label: "As now" }, { key: "on", label: "Its field is framed" }], default: "off", look: "Tap a few spots: the legend frames the colour of each." },
  { key: "times", label: "Search results", options: [{ key: "off", label: "As now" }, { key: "results", label: "With their travel time" }], default: "off", look: "Search for a town: its travel time stands beside its name." },
  { key: "resultmaps", label: "Search results with a small map", options: [{ key: "off", label: "As now" }, { key: "on", label: "Outline and dot" }], default: "off", look: "Search for “Neustadt”: small maps tell places of one name apart." },
  { key: "cardtime", label: "The time on the card", options: [{ key: "same", label: "As now" }, { key: "large", label: "Large, with its colour" }], default: "same", look: "Tap a few spots: the time stands there large, with its colour." },
  // Third list, by theme (trials/interface/third-list.md).
  { key: "marks", label: "Marking spots", options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }], default: "off", look: "Tap a spot and mark it, then change the day: the mark shows the new time." },
  { key: "alone", label: "One place alone", options: [{ key: "off", label: "Off" }, { key: "on", label: "Buttons above the colours" }], default: "off", look: "Press a name above the colours to see the map of that place alone, then “All”." },
  { key: "front", label: "Who travels longer?", options: [{ key: "off", label: "Off" }, { key: "on", label: "A line where both travel equally long" }], default: "off", look: "Look for the line on the map: on each side it says who has the longer trip." },
  { key: "between", label: "Towns between two places", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }], look: "Press “Towns between your two places”: all towns, sorted by their time to both." },
  { key: "scale", label: "Places at the same scale", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }], look: "Press “Your places at the same scale”: how far each one gets, side by side." },
  { key: "around", label: "The area around a spot", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "button in the card" }], look: "Tap a spot and press “The area around it”: what lies within a few kilometres." },
  { key: "opening", label: "Map after the first place", options: [{ key: "now", label: "As now" }, { key: "closer", label: "Closer" }], default: "now", look: "Add your first place: the map stays closer to it." },
  { key: "legendunits", label: "Numbers in the legend", options: [{ key: "off", label: "As now" }, { key: "one", label: "Same unit as above them" }], default: "off", look: "Read the numbers under the colours: they have the same unit as the words above them." },
  { key: "backcloses", label: "Back key of the phone", options: [{ key: "off", label: "Leaves the map" }, { key: "on", label: "Closes the card first" }], default: "off", look: "Tap a spot, then press the phone’s back key: the card closes, the map stays." },
  { key: "slow", label: "What makes it slow", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Waiting, walking and the rest" }], default: "off", look: "Tap a spot: the card says how much is waiting and walking. \"Where does the time go?\" follows the trips of the whole day." },
  { key: "usual", label: "Quicker than usual", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a spot: the card says when a trip is much quicker or slower than usual for its distance in that country." },
  { key: "goodfor", label: "What a trip is good for", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a spot: the card says whether it is near enough for an evening or a day out, or calls for a night there." },
  { key: "daylight", label: "There before dark", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a spot over an hour away: the card says until when to leave to be there before sunset." },
  { key: "overnight", label: "Until when the same day", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a far spot: the card says until when you have to leave to arrive the same day." },
  { key: "longwalk", label: "Long walks", options: [{ key: "off", label: "Not named" }, { key: "on", label: "Named on the card" }], default: "off", look: "Tap a remote spot at night: the card says when most of the trip is a long walk." },
  { key: "sights", label: "Worth seeing", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "World Heritage sites with their time" }], look: "World Heritage sites carry their travel time. Zoom in to see more." },
  { key: "example", label: "Example before the first place", options: [{ key: "off", label: "None, as now" }, { key: "on", label: "One button" }], default: "off", look: "Without any place, one button shows an example." },
  { key: "limits", label: "“At most … h” for each place", options: [{ key: "off", label: "Off" }, { key: "on", label: "Beside every place" }], default: "off", look: "Give each place the longest trip it accepts, then tap a town: the card says who would travel too long." },
  { key: "without", label: "What if a line didn’t run", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button on the card" }], default: "off", look: "Tap a spot and press the button on the card: how much longer it takes without the line used most there, and the way out." },
  { key: "openup", label: "How quickly a place opens up", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button under “Show tiles”" }], default: "off", look: "With one place, press the button under “Show tiles”: how many people you reach after 1, 2 or 6 hours, and what is usual there." },
  { key: "townlist", label: "Town names to copy", options: [{ key: "off", label: "Off" }, { key: "on", label: "A button under “Show tiles”" }], default: "off", look: "Set “Show tiles” to a time and press the button: the names of all towns within it, to send to your friends." },
];
export const ACROSS_PLACES = [{ key: "average", label: "On average" }, { key: "longest", label: "Longest trip" }];
export const DIRECTIONS = [{ key: "from", label: "← from the places" }, { key: "to", label: "→ to the places" }];

