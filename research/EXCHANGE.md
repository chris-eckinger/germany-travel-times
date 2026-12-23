# Exchange with the other sessions

Kept by the session "what browsers can do". Newest last.

| Date | With | What was exchanged | What came of it |
|---|---|---|---|
| 23 Dec 2026 | Tiles, memory, drawing | iPhones close pages at about 1.5 to 2 GB; layout of the WebGL 2 drawing, first figures, questions about their tile layout | answer open |
| 23 Dec 2026 | Timetables; storage format | the iPhone limit | answer open |
| 23 Dec 2026 | Walks and tiles | Sent: "timelines" format, helper and SIMD figures, two ideas: neighbouring tiles calculated on the union of their stations, and leaving out walks that can never win | The first idea is built there: natively about four times as fast, identical values (their figure). They sent a draft of a block format, about 23 instead of 60 bytes per tile |
| 23 Dec 2026 | Walks and tiles | To test together: their blocks on my helpers; their rows (minimum over row + walk, no branches) on the graphics processor | open |
| 23 Dec 2026 | Faster search | They sent: their tile step works on eight tiles at once, 1.7 to 3.8 times as fast on one thread (their figure); shares for helpers must be multiples of 8 | Helpers will be measured against that version |
| 23 Dec 2026 | Reader for all research sessions | They sent: phone figures for a timetable engine in WebAssembly (one author, single runs). Asked for: memory limits on iPhones, point drawing on weak Android phones, unpacking speed on phones | open |
| 23 Dec 2026 | Lead | First real phone | WebGL 2 drawing and helpers are to be built; WebGPU is left out |
| 23 Dec 2026 | Reader for all research sessions | They sent: no published measurement of millions of hexagons on a real phone; advice of deck.gl on numbers of items; an idea for tiles without stored places | Our own phone test stays the evidence |
| 23 Dec 2026 | Lead | A failed step of the full site check, back to "All connections" at phone size | Not caused by the last picture: already in the recorded run of 22 December, and the published page does the same. A phone holds one result in memory since the small tiles came |
| 23 Dec 2026 | Tiles, memory and drawing | They leave the drawing and the kept last picture to this session, and take the loading of the tiles; a piece of the region design is one cell with a few hundred to 85,000 tiles | Still to measure for them: putting in a piece of 20,000 tiles while the map moves |
| 23 Dec 2026 | Walks and tiles | Their block step shared out to 0 to 4 helpers | Every value agrees. Two helpers save 0.14-0.2 s and cost 152 MB: advice not to build them |
| 23 Dec 2026 | Lead | iPhone figures; what the loading of the tiles consists of | On the computer about one second without the download. The phone test now reports the parts |
| 23 Dec 2026 | Reader for all research sessions | iPhones: a reply in WebKit's bug tracker names a soft limit of about 1.5 GB per page (https://bugs.webkit.org/show_bug.cgi?id=277848); no phone figures for unpacking or for millions of points | Fits our one iPhone, which allowed somewhat more |
