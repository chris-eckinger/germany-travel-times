# The live page beside the frozen yardstick

Yardstick: `docs/speed-test/reference`, Germany alone, as the page was on 23 December 2026 at 08:06 UTC. It never moves.
`SITE_FOLDER=<docs of the published version> bash checks/site/yardstick/all.sh` visits both in turn on one machine over one simulated line and writes `results.jsonl` beside the scripts. Nothing else may run meanwhile.
Times in milliseconds: `half` and `most` are when 50% and 90% of the points that change have their last colour, `done` when the page says it is finished.

## Result of 24 December 2026 (published version e9584d04)

`results.jsonl`: 64 visits, none failed. Medians with the lowest and highest value; three rounds for 1 place and for moving, two for 3 and 8 places and the list on the laptop, **one for the list on the phone**. `table.py results.jsonl` makes the tables below.

How to read it:
- Only the ratios count: this machine has no graphics card, and "phone" is the phone view on the same machine, not a phone's slower processor.
- "finished": the live page says so once the VIEW is done, the yardstick once everything is. The fair comparison is "everything calculated"; it exists for 1 place only.
- "half" and "nearly all" look at the points that still change after the first picture. The yardstick starts with more points already right, so its value can come out somewhat too late; "finished" and "everything calculated" are free of that.
- The live page colours the neighbouring countries too: 1236 points of the test picture against 541.

### Where the live page is slower

1. **8 places on a laptop, other direction: 1.3 times as long.** First visit: "finished" is about equal although only the view is meant. Cause found and tested: up to 12 places the laptop calculates one place after the other and keeps every place's times; the phone already takes the quicker way for long lists above 6 (`severalMostPlaces: 12, severalMostPlacesOnPhones: 6`). On a copy of the page with 6 on the laptop too (two rounds, `results-8-places.jsonl`): first visit finished 34 → 17 s, other direction 35 → 14 s, memory 2.9 → 2.4 GB. Price: the first colours come after 13 instead of 8 s, and between 7 and 12 places a tile no longer names each place's time.
2. **List of 49: half of the picture comes 2.8 times (laptop) and 3.5 times (phone, one round) as late.** The whole list is done in about half and a quarter of the time. Likely cause: the yardstick colours after the first few places and corrects itself, the live page paints a region only once all 49 are in it. So the first colours are later, but they are final.
3. **Jumping to a city: 1.2 to 1.9 s until the small tiles are there, the yardstick at once.** Coarser colours are there immediately. Likely cause: the yardstick has all tiles of Germany in memory, the live page works out the small ones of a region when they are looked at.
4. **Back to the whole country: 1.1 to 1.5 s until the final colours, the yardstick at once.** Colours are there immediately here too. Likely cause: the view is put together again from regions, some of which had been let go.
5. **Dragging: gaps about 1.1 to 1.4 times as long; zooming in on the phone 1.7 times (usual gap), on the laptop 1.3 times (slow gaps only).** On the laptop the usual gaps overlap between the rounds. A profile (`drag.js`) shows about 90% of the time in the browser's own drawing without a graphics card and about as much work in our code as in the yardstick. Likely cause: more coloured area to draw. Whether a real device shows it is open.
6. **Phone at 10 Mbit/s, other direction:** half of the view 1.26 times as long, nearly all 1.06; the rounds overlap for "nearly all". D-Ticket "nearly all" 1.11, overlapping too. No cause looked for.
7. **Second visit at 10 Mbit/s:** the live page loads 2.6 MB again, the yardstick nothing. It is still finished in 0.37 of the time. No cause looked for.

### Tables

**Laptop, 50 Mbit/s: opening the page (s)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| 1 place, first visit: half | 18.0 (16.9–18.4) | 8.3 (7.6–8.7) | 0.46 |
| 1 place, first visit: nearly all | 19.9 (18.3–19.9) | 9.1 (8.6–9.5) | 0.46 |
| 1 place, first visit: finished | 24.7 (22.8–25.6) | 10.1 (9.9–10.6) | 0.41 |
| 1 place, second visit: nearly all | 8.4 (7.5–9.4) | 2.5 (2.0–2.5) | 0.29 |
| 3 places, first visit: half | 31.2 (30.2–32.3) | 8.9 (8.0–9.8) | 0.29 |
| 3 places, first visit: nearly all | 31.2 (30.2–32.3) | 17.8 (16.5–19.0) | 0.57 |
| 3 places, first visit: finished | 32.0 (31.0–33.0) | 18.7 (17.2–20.1) | 0.58 |
| 3 places, second visit: nearly all | 27.4 (25.7–29.1) | 1.9 (1.8–1.9) | 0.07 |
| 8 places, first visit: half | 22.0 (22.0–22.1) | 12.2 (9.3–15.2) | 0.56 |
| 8 places, first visit: nearly all | 37.2 (36.8–37.5) | 30.5 (28.2–32.8) | 0.82 |
| 8 places, first visit: finished | 38.1 (37.3–38.8) | 38.4 (35.7–41.2) | 1.01 |
| 8 places, second visit: nearly all | 32.4 (31.9–33.0) | 2.2 (2.1–2.3) | 0.07 |
| list of 49, first visit: half | 18.8 (18.6–18.9) | 52.9 (52.0–53.9) | 2.82 |
| list of 49, first visit: nearly all | 113.7 (113.1–114.3) | 61.4 (59.9–62.9) | 0.54 |
| list of 49, first visit: finished | 120.7 (119.8–121.6) | 67.8 (66.5–69.0) | 0.56 |
| list of 49, second visit: nearly all | 106.7 (101.4–112.1) | 1.0 (0.0–2.0) | 0.01 |
| 1 place, everything calculated, far regions too | 24.0 (23.3–27.9) | 12.0 (10.9–12.4) | 0.50 |

**Laptop: changing something (s)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| 1 place, other direction: half | 3.6 (3.2–3.8) | 3.8 (3.0–4.4) | 1.04 |
| 1 place, other direction: nearly all | 5.4 (4.8–5.5) | 4.9 (3.9–5.1) | 0.91 |
| 1 place, other direction: finished | 9.8 (8.9–11.0) | 5.1 (4.1–5.8) | 0.52 |
| 3 places, other direction: half | 13.5 (11.3–15.7) | 10.2 (7.7–12.7) | 0.76 |
| 3 places, other direction: nearly all | 21.4 (19.8–23.1) | 14.4 (13.2–15.6) | 0.67 |
| 3 places, other direction: finished | 22.4 (20.6–24.2) | 15.1 (13.2–17.1) | 0.67 |
| 8 places, other direction: half | 20.2 (20.1–20.4) | 15.9 (15.0–16.8) | 0.79 |
| 8 places, other direction: nearly all | 27.0 (26.4–27.6) | 35.6 (34.5–36.8) | 1.32 |
| 8 places, other direction: finished | 27.7 (27.2–28.2) | 36.5 (35.3–37.7) | 1.32 |
| 1 place, friday: half | 7.0 (6.9–8.4) | 4.8 (4.2–5.5) | 0.68 |
| 1 place, friday: nearly all | 14.0 (12.1–14.4) | 5.8 (4.7–5.9) | 0.41 |
| 1 place, friday: finished | 14.9 (12.9–15.4) | 6.3 (5.5–6.9) | 0.43 |
| 1 place, back to Mon-Thu: half | 0.0 (0.0–0.0) | 0.0 (0.0–0.0) | – |
| 1 place, back to Mon-Thu: nearly all | 0.0 (0.0–0.0) | 0.0 (0.0–0.0) | – |
| 1 place, back to Mon-Thu: finished | 0.7 (0.6–0.7) | 0.3 (0.3–0.3) | 0.40 |
| 1 place, D-Ticket: half | 4.8 (4.4–5.4) | 4.3 (3.5–4.9) | 0.90 |
| 1 place, D-Ticket: nearly all | 4.8 (4.4–5.4) | 4.9 (4.3–5.0) | 1.02 |
| 1 place, D-Ticket: finished | 10.4 (9.2–11.5) | 5.0 (4.5–5.2) | 0.48 |
| city view: half | 0.0 (0.0–0.0) | 0.0 (0.0–0.2) | – |
| city view: nearly all | 0.0 (0.0–0.0) | 1.5 (1.2–1.6) | – |
| city view: finished | 0.0 (0.0–0.0) | 1.2 (0.2–1.5) | – |
| back far out: half | 0.0 (0.0–0.0) | 1.4 (1.2–1.5) | – |
| back far out: nearly all | 0.0 (0.0–0.0) | 1.4 (1.2–1.5) | – |
| back far out: finished | 1.4 (1.2–1.5) | 1.4 (1.2–1.5) | 0.99 |

**Laptop: gaps between two pictures (ms)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| dragging: usual | 200 (183–217) | 217 (183–283) | 1.08 |
| dragging: slow (95%) | 300 (300–333) | 367 (333–417) | 1.22 |
| dragging: worst | 300 (300–333) | 367 (333–417) | 1.22 |
| zooming in: usual | 100 (83–100) | 67 (67–83) | 0.67 |
| zooming in: slow (95%) | 183 (183–217) | 233 (183–250) | 1.27 |
| zooming in: worst | 233 (217–283) | 250 (200–317) | 1.07 |
| time slider: usual | 300 (250–333) | 250 (233–250) | 0.83 |
| time slider: slow (95%) | 350 (317–383) | 300 (267–400) | 0.86 |
| time slider: worst | 350 (317–383) | 300 (267–400) | 0.86 |

**Laptop: downloads (MB) and peak memory (MB, all browser processes, only the ratio counts)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| 1 place: downloads | 69 (69–69) | 41 (41–42) | 0.59 |
| 1 place: peak memory | 2583 (2582–2658) | 1953 (1926–1997) | 0.76 |
| 3 places: downloads | 69 (69–69) | 38 (38–40) | 0.56 |
| 3 places: peak memory | 3573 (3539–3607) | 2220 (2211–2229) | 0.62 |
| 8 places: downloads | 69 (69–69) | 41 (40–41) | 0.59 |
| 8 places: peak memory | 3666 (3647–3686) | 2878 (2869–2888) | 0.79 |
| list of 49: downloads | 69 (69–69) | 56 (56–56) | 0.81 |
| list of 49: peak memory | 3460 (3413–3508) | 2727 (2721–2733) | 0.79 |

**Phone, 50 Mbit/s: opening the page (s)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| 1 place, first visit: half | 18.8 (17.2–19.2) | 9.7 (8.9–10.6) | 0.51 |
| 1 place, first visit: nearly all | 20.5 (18.6–20.9) | 10.5 (9.5–12.3) | 0.51 |
| 1 place, first visit: finished | 25.8 (23.3–26.2) | 10.9 (10.1–12.3) | 0.42 |
| 1 place, second visit: nearly all | 10.4 (8.2–11.1) | 3.4 (3.3–3.4) | 0.32 |
| 3 places, first visit: half | 32.4 (32.3–32.6) | 17.3 (16.6–18.0) | 0.53 |
| 3 places, first visit: nearly all | 34.8 (34.7–34.8) | 23.9 (22.8–25.0) | 0.69 |
| 3 places, first visit: finished | 41.0 (40.7–41.3) | 24.5 (23.2–25.8) | 0.60 |
| 3 places, second visit: nearly all | 29.9 (29.1–30.7) | 2.4 (2.4–2.5) | 0.08 |
| 8 places, first visit: half | 41.1 (40.1–42.0) | 15.6 (15.6–15.7) | 0.38 |
| 8 places, first visit: nearly all | 72.5 (71.5–73.5) | 18.0 (17.5–18.6) | 0.25 |
| 8 places, first visit: finished | 78.5 (78.3–78.7) | 18.5 (17.8–19.2) | 0.24 |
| 8 places, second visit: nearly all | 66.5 (59.4–73.5) | 1.9 (1.8–2.0) | 0.03 |
| list of 49, first visit: half | 17.9 (17.9–17.9) | 62.4 (62.4–62.4) | 3.49 |
| list of 49, first visit: nearly all | 283.5 (283.5–283.5) | 72.4 (72.4–72.4) | 0.26 |
| list of 49, first visit: finished | 305.7 (305.7–305.7) | 75.4 (75.4–75.4) | 0.25 |
| list of 49, second visit: nearly all | 294.8 (294.8–294.8) | 2.3 (2.3–2.3) | 0.01 |
| 1 place, everything calculated, far regions too | 24.8 (24.1–26.4) | 13.9 (12.8–14.1) | 0.56 |

**Phone: changing something (s)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| 1 place, other direction: half | 4.4 (3.3–5.2) | 4.5 (4.4–5.7) | 1.03 |
| 1 place, other direction: nearly all | 6.1 (4.9–7.0) | 5.4 (4.7–6.1) | 0.90 |
| 1 place, other direction: finished | 10.7 (9.1–11.4) | 5.2 (4.7–6.5) | 0.48 |
| 3 places, other direction: half | 22.4 (21.1–23.8) | 12.3 (11.4–13.3) | 0.55 |
| 3 places, other direction: nearly all | 24.1 (22.7–25.5) | 19.7 (18.5–20.9) | 0.82 |
| 3 places, other direction: finished | 28.5 (27.2–29.9) | 20.1 (19.0–21.2) | 0.70 |
| 8 places, other direction: half | 29.2 (28.8–29.5) | 11.7 (11.2–12.1) | 0.40 |
| 8 places, other direction: nearly all | 64.8 (63.6–66.1) | 15.1 (14.3–15.9) | 0.23 |
| 8 places, other direction: finished | 70.9 (68.8–73.0) | 16.3 (15.7–16.9) | 0.23 |
| 1 place, friday: half | 8.3 (7.2–9.0) | 6.7 (5.7–8.3) | 0.81 |
| 1 place, friday: nearly all | 13.9 (12.4–14.9) | 6.7 (5.7–9.1) | 0.48 |
| 1 place, friday: finished | 14.6 (13.1–15.9) | 7.0 (6.1–8.8) | 0.48 |
| 1 place, back to Mon-Thu: half | 13.5 (13.4–20.0) | 0.0 (0.0–0.0) | 0.00 |
| 1 place, back to Mon-Thu: nearly all | 13.5 (13.4–20.0) | 0.0 (0.0–0.0) | 0.00 |
| 1 place, back to Mon-Thu: finished | 14.2 (14.0–20.8) | 0.3 (0.3–0.4) | 0.02 |
| 1 place, D-Ticket: half | 5.3 (4.5–5.4) | 4.7 (4.3–5.8) | 0.90 |
| 1 place, D-Ticket: nearly all | 5.3 (4.5–5.4) | 4.7 (4.3–5.8) | 0.90 |
| 1 place, D-Ticket: finished | 10.1 (9.2–10.5) | 4.8 (4.7–6.1) | 0.47 |
| city view: half | 0.0 (0.0–0.2) | 0.2 (0.0–0.2) | – |
| city view: nearly all | 0.0 (0.0–0.2) | 1.8 (1.3–1.9) | – |
| city view: finished | 0.0 (0.0–0.2) | 1.8 (1.3–1.9) | – |
| back far out: half | 0.0 (0.0–0.0) | 1.3 (1.1–1.5) | – |
| back far out: nearly all | 0.0 (0.0–0.0) | 1.3 (1.1–1.5) | – |
| back far out: finished | 1.5 (1.4–1.9) | 0.2 (0.0–1.1) | 0.16 |

**Phone: gaps between two pictures (ms)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| dragging: usual | 233 (200–250) | 300 (250–317) | 1.29 |
| dragging: slow (95%) | 317 (300–383) | 433 (433–567) | 1.37 |
| dragging: worst | 317 (300–383) | 433 (433–567) | 1.37 |
| zooming in: usual | 167 (150–217) | 283 (250–300) | 1.69 |
| zooming in: slow (95%) | 383 (267–400) | 350 (300–400) | 0.91 |
| zooming in: worst | 383 (267–400) | 350 (300–400) | 0.91 |
| time slider: usual | 333 (300–350) | 317 (300–383) | 0.95 |
| time slider: slow (95%) | 383 (350–433) | 367 (317–383) | 0.96 |
| time slider: worst | 383 (350–433) | 367 (317–383) | 0.96 |

**Phone: downloads (MB) and peak memory (MB, all browser processes, only the ratio counts)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| 1 place: downloads | 69 (69–69) | 38 (36–38) | 0.56 |
| 1 place: peak memory | 2432 (2429–2499) | 1672 (1660–1754) | 0.69 |
| 3 places: downloads | 69 (69–69) | 39 (39–39) | 0.56 |
| 3 places: peak memory | 2411 (2392–2430) | 1976 (1968–1985) | 0.82 |
| 8 places: downloads | 69 (69–69) | 31 (31–31) | 0.45 |
| 8 places: peak memory | 2395 (2365–2425) | 1894 (1890–1897) | 0.79 |
| list of 49: downloads | 69 (69–69) | 50 (50–50) | 0.72 |
| list of 49: peak memory | 2457 (2457–2457) | 2234 (2234–2234) | 0.91 |

**Phone, 10 Mbit/s, 1 place (s; downloads in MB)**

| | yardstick | live | live / yardstick |
|---|---|---|---|
| first visit: half | 65.3 (65.1–66.1) | 19.2 (19.2–20.3) | 0.29 |
| first visit: nearly all | 66.7 (66.4–67.6) | 24.1 (23.9–24.8) | 0.36 |
| first visit: finished | 71.2 (71.1–72.6) | 24.8 (24.7–25.6) | 0.35 |
| other direction: half | 3.5 (3.4–4.0) | 4.4 (4.2–5.0) | 1.26 |
| other direction: nearly all | 5.0 (4.9–5.7) | 5.3 (4.9–5.7) | 1.06 |
| other direction: finished | 9.4 (9.1–10.6) | 5.3 (5.3–5.7) | 0.56 |
| Friday: half | 13.9 (12.9–14.4) | 5.5 (4.6–6.2) | 0.40 |
| Friday: nearly all | 19.2 (18.4–19.8) | 6.2 (5.6–6.6) | 0.33 |
| Friday: finished | 20.2 (19.3–20.8) | 6.2 (5.9–7.0) | 0.31 |
| D-Ticket: half | 5.4 (4.5–6.5) | 5.6 (5.3–5.7) | 1.02 |
| D-Ticket: nearly all | 5.4 (4.5–6.5) | 6.0 (5.7–6.3) | 1.11 |
| D-Ticket: finished | 10.5 (9.5–13.2) | 6.3 (6.0–6.4) | 0.60 |
| second visit: half | 8.6 (8.3–10.5) | 3.0 (2.9–3.1) | 0.34 |
| second visit: nearly all | 8.6 (8.3–10.5) | 3.9 (3.8–4.0) | 0.45 |
| second visit: finished | 14.3 (13.7–16.3) | 5.3 (5.3–5.9) | 0.37 |
| downloads | 73 (73–73) | 30 (30–30) | 0.40 |
