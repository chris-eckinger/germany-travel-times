# What today's browsers can do that the page does not use yet

State: 23 December 2026. Prototypes, and two parts that are in the page's code on this branch: the picture of the last visit (`web/main.js`, `web/storage.js`) and the drawing by the graphics processor (`web/hexagonlayer.js`). Measured in headless Chromium 159 on a computer with 4 cores **and without a graphics card**; the figures of two real phones stand under "Two real phones". "Phone size" means a small screen and a processor slowed four times. The machine's timings moved by about a third from run to run, so ranges are given.

## In short

| Idea | Gain measured here | Browsers | Advice |
|---|---|---|---|
| 1. Hexagons drawn by the graphics processor (WebGL 2) | The page's own work per step of a moving map, 14 countries, phone size: 101-862 ms become 2-16 ms | all current ones | Built (`web/hexagonlayer.js`), with the canvas as the way back. A recent Android phone drew the prototype without a missed frame, an iPhone nearly so. Weak phones are open |
| 2. Stations to tiles on three helpers, without shared memory | Old step: 2.6 s become 0.9 s. **Block step: 0.40-0.58 s become 0.26-0.43 s with two helpers** | all | Not worth it any more: the block step alone brings most of the gain, two helpers cost 150 MB (section 2) |
| 3. The last picture kept, one byte per tile | Colours on a return visit: Germany 5.4-5.9 s become 1.7-1.8 s, 14 countries 11.0-12.2 s become 3.8-5.1 s | all | Built; measured in the page itself: Germany 5.0-5.9 s become 2.3-2.6 s, with 14 more countries at phone size 9.2-9.7 s become 3.9-4.2 s |
| 4. New colours from a small calculation core (SIMD) | Calculation alone, 4.5 million tiles: 252-475 ms become 61-150 ms (middle values) | Chrome 91, Firefox 89, Safari 16.4 | Good, but the hourly sums have to move into the core's memory |
| 5. Stations to tiles on the graphics processor (WebGPU) | Values identical; 0.8-0.9 s on a recent Android phone | see below | Leave it for now: four helpers are nearly as fast |

In folders of their own: [memory on phones](memory/README.md), [drawing the page by regions](regions/README.md), [the picture of the last visit there](picture/README.md).

Dropped after reading: shared memory (on this host only by a detour), more than 4 GB, the timetable search on the graphics processor. Reasons below.

## 1. Drawing with WebGL 2

`page/hexagon-layer.js`, a custom layer of the map library. Each tile is one point (when large, one rectangle), 6 bytes on the graphics processor, and the hexagon is cut out per pixel. Moving the map needs no work from the page; new colours are one byte per tile. `patched_site.py FOLDER` makes a copy of the real page that uses it (`#graphics=no`: today's canvas).

Time the page's script blocks, three runs of four steps each, from the smallest to the largest value:

| | today | WebGL 2 |
|---|---|---|
| Phone size, 14 countries (4.46 million tiles): map moved, zoom 5.3 | 494-862 ms | 4-16 ms |
| the same, zoom 8 / 9.5 / 11 | 130-217 / 200-333 / 101-184 ms | 3-10 / 3-10 / 2-7 ms |
| the same, other daypart (mostly calculation, see 4) | 1,296-2,310 ms | 678-1,453 ms |
| Laptop, Germany: map moved, zoom 5.3 / 11 | 80-181 / 35-51 ms | 1-2 / 1 ms |
| Laptop, Germany: other daypart | 166-285 ms | 68-109 ms |

**Not to be trusted: how smoothly it moves.** Drawing itself was done here by the processor, and with that the new way was slower in the middle: zoom flight from 5.3, laptop, 117-183 ms per picture instead of 33-50. At phone size its slowest picture was better (200-333 instead of 500-683 ms), the middle one worse (183-233 instead of 67-83). Only a device with a graphics processor can settle it.

*Is the picture right?* Share of tiles whose middle pixel has the tile's own colour (Germany, laptop; far out many tiles share a pixel, so 100% is impossible):

| Zoom | 5.3 | 8 | 9.5 | 11.3 | 13.5 |
|---|---|---|---|---|---|
| today | 86.8% | 94.2% | 99.9% | 100% | 100% |
| WebGL 2 | 88.3% | 96.0% | 100% | 100% | 100% |

*Way back, tested:* a shader that does not compile gives today's canvas by itself. After a lost graphics context (phones take it from pages in the background) the map library restores everything **except** custom layers; the first version lost its hexagons there. The copy now puts the layer back, and the picture is the same as before.

*Memory:* about the same peak as today (3.7-3.9 GB against 3.7 GB with 14 countries).

*Against it:* Arm describes for Mali processors before the G77 a fixed store of 180 MB per picture for what the vertices hand over [1]. The first version handed over some 70 bytes per tile, 4.5 million tiles would have gone beyond it; now it is about 24 (counted, not measured). The figures found for phones are for heavier things: an iPhone 13 Pro Max draws 1 million "splats" at 38 and 4 million at 20 pictures a second [2]; a phone of 2013 drew 400,000 points at 12 [3]. If weak phones struggle: a coarser level when far out, seven times fewer.

*Not tested:* the refinement that brings small tiles later (the copy is meant to use the canvas for that time), the filter, a street map underneath.

## 2. Stations to tiles on helpers that share nothing

`timelines.c`, `page/lab-helper.js`. The search result is packed into one list per station ("timelines": 40 MB for Berlin, about 60 ms). Each helper holds a share of the tiles and gets a copy of the list. All values equal those of `evaluate_tiles`.

| Germany, 1.62 million tiles | today | 1 helper | 3 helpers |
|---|---|---|---|
| from Berlin | 2,612 ms | 2,239-2,295 | 897-911 |
| to Berlin | 3,063 ms | 2,871-3,173 | 1,118-1,186 |

One search with shared-out tiles against one search per helper, six places "from":

| | first place | all six | memory of the modules |
|---|---|---|---|
| each its own place, 1 worker | 3.6-4.3 s | 21.2-21.8 s | 382 MB |
| each its own place, 3 workers | 2.9-4.0 s | 7.5-8.7 s | 1,146 MB |
| one search, 3 helpers | 1.9-2.1 s | 7.7-7.9 s | 675 MB |

So sharing out the tiles is as fast for a list, twice as fast for the first place and needs 470 MB less. The compiler's own SIMD changed nothing. In the walks session the same step on blocks of neighbouring tiles is about four times as fast natively (its figure); both together are the next test.

### The block step shared out

The block step (`engine/walks.c`, from the study of walks and tiles) does the same work on one thread several times as fast. `page/blocks.html` measures what helpers still add: the engine's worker keeps one share, each helper gets another, all shares are whole blocks with equally many walks. Packing the search result (29 to 43 MB) and handing it over is counted, the straight walks (22-26 ms) are not. Middle of five runs, Germany, all connections, six searches (Berlin, Frankfurt, Leer, from and to); every value agrees with the old step.

| Helpers besides the engine's worker | Tile step | Memory of the helpers |
|---|---|---|
| none | 398-577 ms | 0 |
| 1 | 290-482 ms | 82 MB |
| 2 | 257-434 ms | 152 MB |
| 3 | 292-444 ms | 218 MB |
| 4 | 301-490 ms | 284 MB |

The old step took 2,138-2,986 ms in the same run. More than two helpers bring nothing here: packing (43-80 ms), copying and joining do not shrink with the number, and this computer has four cores. So helpers save about 0.14 to 0.2 s at 150 MB. Not measured: phones with the block step, other countries, the lists for the Deutschlandticket abroad.

## 3. The last picture

`page/last-picture.js`. What takes long on a return visit is unpacking 24 values per tile. The picture is one byte per tile. It is kept under a name made of everything it depends on (data version, tiles, countries, places, view), and painted as soon as the tiles are there. The values follow about when they did (Germany 5.7-6.1 against 5.4-5.9 s, 14 countries 11.2-12.9 against 11.0-12.2 s: perhaps slightly later). When they arrive, 0.6% of Germany's tiles (0.3% with 14 countries) change their colour: the stored values are rounded, the picture is not. In Germany none changed by more than one step. Until the values are there, pointing at a tile gives no time.

This needs neither the private file system nor a service worker. The private file system would read stored bytes faster (100 MB in 16 instead of 119 ms on this machine), but reading is not what takes the time here.

## 4. New colours

`recolour.c`, `recolour_bench.mjs`. Values, extremes and colour numbers in one pass, every value identical to `web/combine.js` (made-up sums, middle of five runs):

| | hours counted | today | core |
|---|---|---|---|
| 1.6 million tiles | 24 / 4 / 7 | 164 / 101 / 117 ms | 51 / 24 / 31 ms |
| 4.5 million tiles | 24 / 4 / 7 | 475 / 252 / 297 ms | 150 / 61 / 70 ms |

The core has to hold the sums (430 MB for 4.5 million tiles), in place of the page, not beside it. Best done in a worker: then the page does not wait at all. Untested idea: work out the pictures of the other dayparts ahead, 4.5 MB each.

## 5. WebGPU

`page/lab-graphics.js`. Whole numbers only; on the coarse tiles all values equal `evaluate_tiles` in both directions. It ran on an imitation in software, so its 2.6-3.5 s mean nothing. Not run on the full tile set. The search itself does not suit a graphics processor: each connection depends on earlier ones, and published gains are for one departure time, not for a whole day [4].

*Against it:* a study on five mobile devices and one headset found that WebAssembly with WebGPU takes work off the processor but does not reliably give smoother pictures, because the cost moves elsewhere [11]. In speech recognition on a laptop WebGPU gave small models little or no gain over four processor threads [12]. Of both only the summary was read.

## Two real phones

### The first: a recent Android phone

With much memory, Chrome 159, 23 December 2026, one run of the test page. It says nothing about cheap or old phones.

| Step | Result |
|---|---|
| Loading and building Germany's 1,619,098 tiles, download of 48 MB included | 9.4 s |
| Tile step as today | 4.1 s |
| The same on 1 / 2 / 3 / 4 helpers | 3.3 / 1.7 / 1.3 / 1.0-1.2 s |
| The same on the graphics processor (WebGPU) | 0.8-0.9 s, identical values |
| Moving the map, 1.6 million tiles, canvas: middle / slowest frame (two runs) | 17 / 175 and 17 / 42 ms |
| The same with WebGL 2 | 17 / 17 ms, both runs |
| Moving the map, 4.9 million tiles, canvas | 17 / 225 and 17 / 58 ms |
| The same with WebGL 2 | 17 / 17 ms, both runs |
| New colours for 1.6 / 4.9 million tiles, canvas | 69-230 / 80-387 ms |
| The same with WebGL 2 | 12-27 / 22-40 ms |
| Memory | 3,000 MB more were given without trouble |

### The second: an iPhone with Safari 27

23 December 2026, one run of the test page.

| Step | Result |
|---|---|
| Loading and building the 1,619,098 tiles, download of 48 MB included | 12 s |
| Timetable, then one search | 3.8 s, then 0.36-0.38 s |
| Tile step as today | 1.87 s |
| The same on 1 / 2 / 3 / 4 helpers | 1.82-1.85 / 0.96-0.98 / 0.86-0.89 / 0.76-0.77 s |
| The same on the graphics processor (WebGPU) | 0.27-0.32 s, identical values |
| Moving the map, 1.6 million tiles, canvas: middle / slowest frame (two views) | 17 / 221 and 17 / 35 ms |
| The same with WebGL 2 | 17 / 24 and 17 / 52 ms |
| Moving the map, 4.9 million tiles, canvas | 17 / 100 and 17 / 48 ms |
| The same with WebGL 2 | 17 / 25 and 17 / 18 ms |
| New colours for 1.6 / 4.9 million tiles, canvas | 29-119 / 35-105 ms |
| The same with WebGL 2 | 8-12 / 18-21 ms |
| Memory | page closed after 1,800 MB more |

In Chromium the test page itself held about 280 MB when the filling began, and about 580 MB at most before that. If Safari needs about as much, this iPhone closed the page at about 2.1 GB. Safari's own figure is not measured.

What follows from both: the WebGL 2 drawing goes into the page, with the canvas as the way back. WebGPU is left out for now, since it runs on fewer devices. Helpers were planned as well, until the block step took most of their gain (section 2).

### Why loading the tiles takes so long

`page/loading.html`, on the computer, with the server on the same machine, three runs: 14 files, 48.9 MB; download 0.19-0.21 s, storing 0.20-0.21 s, reading 0.05-0.06 s, unpacking 123 streams one after another 0.46-0.52 s, side by side 0.40-0.42 s, putting the tiles together about 0.26-0.29 s. So all work apart from the download is about one second here. In the tile step the phones took about 0.7 and 1.6 times as long as this computer. If that holds for loading too, most of their 9.4 and 12 s was the download. That is a conclusion, not a measurement: the test page now reports the parts one by one, and the next run on a phone decides. If it holds, fewer bytes help far more than faster unpacking.

## The test for a real phone

`page/index.html`: one tap, one line to copy. It measures loading, search, the tile step (today, 1 to 4 helpers, WebGPU, with a check that all values are equal), drawing in both ways for Germany and for Germany three times side by side (4.9 million tiles, about as many as all countries), and how much memory can be filled before the page is closed. If the phone closes the page, the line says at which step; both cases were tried here. It loads 62 MB and asks no outside server.

To publish: copy `index.html`, `phone.js`, `lab.js`, `lab-engine.js`, `lab-helper.js`, `lab-graphics.js`, `hexagon-layer.js`, `engine-timelines.wasm` and `tilestep.wasm` from `page/` into `docs/speed-test/` (100 kB). On a computer: `node trials/browser/run_lab.js "index.html?auto&tiles=coarse&memory=300"`.

## Which browser has what

Versions from Mozilla's compatibility data [5].

| | Chrome | Safari, iPhone | Firefox | Where missing |
|---|---|---|---|---|
| WebGL 2 | yes | yes | yes | canvas of today |
| WebGPU | 113; Android 121 | 26 | Windows 141, Mac 145/147; not Android, not Linux | helpers |
| WebAssembly SIMD | 91 | 16.4 | 89 | second module without it |
| Relaxed SIMD, more than 4 GB | yes | iPhone only from 27.3 (14 December 2026) | yes | not needed; addresses of 64 bits also cost speed |
| Private file system, direct access in workers | 102; Android 109 | 15.2 | 111 | Cache storage |
| `scheduler.yield` | yes | no | yes | a message to oneself |
| Unpacking Brotli in the page | no | 18.4 | 147 | own decoder |

**Shared memory** needs two headers that GitHub Pages does not send [6]. A service worker can add them [7], but reloads the first visit, and Safari has open faults around it [8]. Since helpers without it already make the step 2.6 to 2.9 times as fast with three workers, it is left aside; not measured.

**iPhone memory.** Reports speak of pages closed at about 1.5 to 2 GB [9]. Our page peaks at 1.6 to 2.2 GB for Germany in Chromium. This may be the hardest limit of "all countries always on"; only the phone test can tell.

**Phones in general.** Of the devices counted by one survey, 75% on Android and 86% on iPhones had working WebGPU, 98 to 99% WebGL 2 [10] (its visitors may lean towards 3D pages).

## Sources

1. Arm, Mali best practices, issue 10, January 2025: <https://documentation-service.arm.com/static/67a62b17091bfc3e0a947695>
2. PlayCanvas, June 2026: <https://blog.playcanvas.com/new-in-supersplat-webgpu-and-streaming-bring-huge-performance-wins>
3. Schütz, 2015: <https://www.old.cescg.org/CESCG-2015/papers/Schutz-Rendering_Large_Point_Clouds_in_Web_Browsers.pdf>
4. <https://arxiv.org/abs/1912.00966>
5. <https://github.com/mdn/browser-compat-data>, release 8.1.14
6. <https://github.com/orgs/community/discussions/13309>
7. coi-serviceworker (MIT): <https://github.com/gzuidhof/coi-serviceworker>
8. <https://bugs.webkit.org/show_bug.cgi?id=322883>, <https://bugs.webkit.org/show_bug.cgi?id=255103>
9. <https://bugs.webkit.org/show_bug.cgi?id=277848> (2024), <https://bugs.webkit.org/show_bug.cgi?id=291677> (2025), <https://bugs.webkit.org/show_bug.cgi?id=324370> (2026)
10. <https://web3dsurvey.com/webgpu>, <https://web3dsurvey.com/webgl2>
11. ACM VRST, November 2026: <https://doi.org/10.1145/3822517.3848678>
12. Report on Zenodo, November 2026, not peer reviewed: <https://doi.org/10.5281/zenodo.24587798>

More on single points: discard and late depth tests, see 1; slow uploads into buffers in use on phones, <https://bugzilla.mozilla.org/show_bug.cgi?id=1826134>; private file system faults on iPhones, <https://bugs.webkit.org/show_bug.cgi?id=301520>; WebGPU against WebGL on phones, <https://arxiv.org/html/2602.03207v1>.

## What was searched

General web search, December 2026. Most pages were read through a summarising tool, not word by word.

| Subject | Languages | Yield |
|---|---|---|
| Points on tile-based graphics processors, vertex store, `discard`, point budgets | English | good, but no figure for hexagon maps on cheap phones |
| 百万级 点 渲染, 海量点 蜂窝图, 低端安卓 WebGL discard TBDR, 高德 海量点, L7 蜂窝 | Chinese | principles and tutorials, no phone figures |
| iOS Safari 内存 上限 白屏, iOS Safari メモリ 上限 クラッシュ | Chinese, Japanese | limits by device |
| WebAssembly 多线程 拷贝, WebGPU 计算着色器 移动端, 大量 ポイント 描画 | Chinese, Japanese | nothing usable |
| WebGL Karte Millionen Punkte Hexagone | German | nothing usable |
| Copies between workers, number of workers on phones, heat | English | little |
| Private file system: faults, speed against Cache storage | English | faults yes, phone speeds no |
| OpenAlex (scholarly works, four searches): WebGL/WebGPU on phones with large data; WebGPU with WebAssembly; hexagon grids on graphics processors; WebAssembly memory and threads on phones | English | two useful, [11] and [12]; nothing on drawing hexagon grids like ours |

Not found: engineering reports with phone figures from the large map companies in China, Mapbox or Google; power use; memory limits of browsers inside apps.
