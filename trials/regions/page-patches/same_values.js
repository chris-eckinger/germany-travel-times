const { chromium, devices } = require('playwright'), fs = require('fs');
const PLACES = { Frankfurt: [8.663, 50.107], Paris: [2.355, 48.88], Strasbourg: [7.735, 48.585] }, VIEWS = [[8.6, 50.1, 9], [7.75, 48.58, 9], [2.35, 48.86, 9], [4.85, 45.76, 8.5], [6.08, 50.78, 9], [7.59, 47.56, 9], [14.8, 50.9, 9], [6.1, 46.2, 9], [10, 51, 5.6]];
(async () => {
  const [port, out, phone, place, direction, ticket] = [process.argv[2], process.argv[3], process.argv[4] === 'phone', process.argv[5], process.argv[6], process.argv[7]];
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--no-proxy-server'] }), c = await b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1440, height: 900 } }), p = await c.newPage();
 if (process.env.METERED) await c.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { type: 'cellular', saveData: false, addEventListener() {} }, configurable: true })); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
  await p.evaluate(([d, t]) => { for (const v of [d, t]) { const q = [...document.querySelectorAll(`button[data-value="${v}"]`)]; if (q.length) q[0].click(); else console.log('no button ' + v); } }, [direction, ticket]);
  const at = PLACES[place]; await p.evaluate((a) => germanyTravelTimes.map.jumpTo({ center: a, zoom: 9 }), at); await p.waitForTimeout(6000);
  const s = await p.evaluate((a) => { const q = germanyTravelTimes.map.project(a), r = germanyTravelTimes.map.getCanvas().getBoundingClientRect(); return [q.x + r.left, q.y + r.top]; }, at);
  if (phone) await p.touchscreen.tap(...s); else await p.mouse.click(...s);
  await p.waitForSelector('#addPlaceButton', { state: 'visible', timeout: 30000 }); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('addPlaceButton').click());
  const all = [];
  for (const v of VIEWS) {
    await p.evaluate((v) => germanyTravelTimes.map.jumpTo({ center: [v[0], v[1]], zoom: v[2] }), v); await p.waitForTimeout(300); await p.waitForFunction(() => germanyTravelTimes.isComplete(), null, { timeout: 90000 });
    all.push(await p.evaluate(() => { const g = germanyTravelTimes, b = g.mapView.box(0), v = []; for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) { const t = g.tileAtPoint(b.south + (b.north - b.south) * (y + .5) / 60, b.west + (b.east - b.west) * (x + .5) / 60); v.push(t < 0 ? null : [t, g.valueOfTile(t) ?? null]); } return v; }));
  }
  const job = await p.evaluate(() => { const s = germanyTravelTimes.state; return [s.direction, s.ticketMode, s.places.length]; });
  fs.writeFileSync(out + '.json', JSON.stringify(all)); console.log(out, job.join(' '), 'values', all.map((v) => v.filter((x) => x && x[1] !== null).length).join(' ')); await b.close();
})().catch((e) => { console.error(process.argv[3], e.message.slice(0, 300)); process.exit(1); });
