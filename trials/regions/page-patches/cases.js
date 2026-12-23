// Cases of the region map, run on two states of the page and compared:  node cases.js <port> <output> <case> [phone]
//   places=3, places=14 : so many places from the start      zoomout : one place, all of Germany the moment the first view is complete
//   switches : direction, day and ticket changed while the search runs, there and back, ending on "to", Friday, D-Ticket
// Writes the values of 3,600 points in each of three views once everything is searched.  same_cases.py compares two outputs.
const { chromium, devices } = require('playwright'), fs = require('fs');
const CITIES = [['Frankfurt', 8.663, 50.107], ['Strasbourg', 7.735, 48.585], ['Paris', 2.355, 48.88], ['Berlin', 13.369, 52.525], ['Hamburg', 10.007, 53.553], ['Munich', 11.558, 48.14], ['Lyon', 4.859, 45.76], ['Basel', 7.59, 47.547], ['Prague', 14.436, 50.083], ['Cologne', 6.959, 50.943], ['Leipzig', 12.382, 51.345], ['Vienna', 16.376, 48.185], ['Copenhagen', 12.565, 55.673], ['Utrecht', 5.11, 52.089]];
const VIEWS = [[8.6, 50.1, 9], [7.75, 48.58, 9], [10, 51, 5.6]];
(async () => {
  const [port, out, kind, phone] = [process.argv[2], process.argv[3], process.argv[4], process.argv[5] === 'phone'], many = Number((/places=(\d+)/.exec(kind) || [])[1] || 1);
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--no-proxy-server'] }), c = await b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1440, height: 900 } }), p = await c.newPage(), errors = [];
 if (process.env.METERED) await c.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { type: 'cellular', saveData: false, addEventListener() {} }, configurable: true })); p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  const places = CITIES.slice(0, many).map(([name, x, y]) => ({ identifierText: '', name, weight: 1, point: [Math.round(y * 1e7), Math.round(x * 1e7)] }));
  await p.addInitScript((places) => { localStorage.setItem('travel-times-trial-v1', JSON.stringify({ places })); }, places);
  const began = Date.now(), at = () => ((Date.now() - began) / 1000).toFixed(1), until = (all) => p.waitForFunction((all) => { const g = window.germanyTravelTimes; return g && g.isReady() && g.state.places.length && g.isComplete() && (!all || !g.regionMap.searchesLeft()); }, all, { timeout: 240000, polling: 20 });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 120000 });
  const jump = (v) => p.evaluate((v) => germanyTravelTimes.map.jumpTo({ center: [v[0], v[1]], zoom: v[2] }), v), times = []; await jump(VIEWS[0]); await p.waitForTimeout(100);
  if (kind === 'switches') {
    const press = async (value, wait) => { await p.evaluate((v) => { const q = document.querySelector(`button[data-value="${v}"]`); if (!q) throw new Error('no button ' + v); q.click(); }, value); await p.waitForTimeout(wait); };
    await p.waitForFunction(() => germanyTravelTimes.regionMap.searchesLeft() > 0, null, { timeout: 60000 }); await p.waitForTimeout(900);
    for (const [value, wait] of [['to', 500], ['from', 1500], ['to', 2500], ['friday', 700], ['weekday', 1800], ['friday', 1200], ['deutschlandticket', 900], ['all', 400], ['deutschlandticket', 0]]) await press(value, wait);
  }
  await until(false); times.push('view ' + at()); if (kind === 'zoomout') { await jump(VIEWS[2]); await p.waitForTimeout(30); await until(false); times.push('zoomed out ' + at()); }
  await until(true); times.push('all searched ' + at());
  const all = [];
  for (const v of VIEWS) { await jump(v); await p.waitForTimeout(400); await until(true); all.push(await p.evaluate(() => { const g = germanyTravelTimes, b = g.mapView.box(0), v = []; for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) { const t = g.tileAtPoint(b.south + (b.north - b.south) * (y + .5) / 60, b.west + (b.east - b.west) * (x + .5) / 60); v.push(t < 0 ? null : [t, g.valueOfTile(t) ?? null]); } return v; })); }
  const now = await p.evaluate(() => { const s = germanyTravelTimes.state; return [s.direction, s.kindOfDay, s.ticketMode, s.places.length].join(' '); });
  fs.writeFileSync(out + '.json', JSON.stringify(all)); console.log(out.split('/').pop(), '|', now, '| seconds since opening:', times.join(', '), '| values', all.map((v) => v.filter((x) => x && x[1] !== null).length).join(' '), errors.length ? 'ERRORS ' + errors : ''); await b.close();
})().catch((e) => { console.error(process.argv[3], 'FAILED', e.message.slice(0, 300)); process.exit(1); });
