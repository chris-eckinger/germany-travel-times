// A place searched only in part (mobile data) over several visits: is it kept, taken up again, carried on, and are all values those of a whole search?
//   node kept_part.js <port> [phone] [to]
const { chromium, devices } = require('playwright');
const VIEWS = { Frankfurt: [[8.663, 50.107], 9], Paris: [[2.355, 48.88], 9], Berlin: [[13.4, 52.5], 9], Germany: [[10, 51], 5.6] };
(async () => {
  const [port, ...more] = process.argv.slice(2), phone = more.includes('phone'), to = more.includes('to'), b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--no-proxy-server'] }); let bad = 0;
  const visit = async (c, name, isMetered, views, isNew) => {
    const p = await c.newPage(); p.on('pageerror', (e) => { bad++; console.log('ERR', e.message.slice(0, 200)); });
    await p.addInitScript((m) => { if (m) Object.defineProperty(navigator, 'connection', { value: { type: 'cellular', saveData: false, addEventListener() {} }, configurable: true }); window.sent = []; const old = Worker.prototype.postMessage; Worker.prototype.postMessage = function (d, t) { if (d && (d.type === 'search' || d.type === 'theRest')) window.sent.push(d.type + ' ' + ((d.type === 'search' ? d.firstRegions : d.regions) || ['all']).join('+')); return old.call(this, d, t); }; }, isMetered);
    await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    if (isNew) {
      if (to) await p.evaluate(() => document.querySelector('button[data-value="to"]').click());
      await p.evaluate((a) => germanyTravelTimes.map.jumpTo({ center: a, zoom: 9 }), VIEWS.Frankfurt[0]); await p.waitForTimeout(6000);
      const s = await p.evaluate((a) => { const q = germanyTravelTimes.map.project(a), r = germanyTravelTimes.map.getCanvas().getBoundingClientRect(); return [q.x + r.left, q.y + r.top]; }, VIEWS.Frankfurt[0]);
      if (phone) await p.touchscreen.tap(...s); else await p.mouse.click(...s); await p.waitForSelector('#addPlaceButton', { state: 'visible', timeout: 30000 }); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('addPlaceButton').click());
    }
    const all = {}, times = [];
    for (const v of views) {
      const t = Date.now(); await p.evaluate(([center, zoom]) => germanyTravelTimes.map.jumpTo({ center, zoom }), VIEWS[v]); await p.waitForTimeout(100); await p.waitForFunction(() => germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete(), null, { timeout: 90000 }); times.push(v + ' ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
      all[v] = await p.evaluate(() => { const g = germanyTravelTimes, b = g.mapView.box(0), v = []; for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) { const t = g.tileAtPoint(b.south + (b.north - b.south) * (y + .5) / 60, b.west + (b.east - b.west) * (x + .5) / 60); v.push(t < 0 ? null : [t, g.valueOfTile(t) ?? null]); } return v; });
    }
    if (!isMetered) await p.waitForFunction(() => !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 90000 });
    await p.waitForTimeout(6000); const end = await p.evaluate(() => ({ sent: sent.join(' | '), left: germanyTravelTimes.regionMap.searchesLeft(), failure: germanyTravelTimes.regionMap.state.failure }));
    const kept = await p.evaluate(async () => { const name = (await caches.keys()).find((one) => one.endsWith('kept-searches')), out = []; if (!name) return out; const c = await caches.open(name); for (const r of await c.keys()) if (r.url.includes('/search/')) { const b = await (await c.match(r)).blob(), h = new Uint32Array(await b.slice(0, 16).arrayBuffer()), n = new Uint32Array(await b.slice(16, 16 + 4 * h[2]).arrayBuffer()), a = new TextDecoder().decode(await b.slice(16 + 4 * h[2], 16 + 4 * h[2] + h[3]).arrayBuffer()); if (h[3] > 20) out.push((a.includes('isPart') ? 'PART ' : 'whole ') + [...n].filter((x) => x !== 0xFFFFFFFF).length + ' of ' + h[2] + ', ' + (b.size / 1e6).toFixed(1) + ' MB'); } return out; });
    console.log(name, '|', times.join(', '), '| searches:', end.sent || 'none', '| left', end.left, end.failure, '| kept:', kept.join('; ') || 'nothing'); await p.close(); return all;
  };
  const make = () => b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1440, height: 900 } }), one = await make(), two = await make();
  const whole = await visit(two, 'whole search', false, Object.keys(VIEWS), true); await two.close();
  const compare = (name, all) => { for (const [v, values] of Object.entries(all)) { let both = 0, other = 0, lacking = 0; values.forEach((q, i) => { const w = whole[v][i]; if (!q || !w || q[0] !== w[0]) return; if (q[1] === null || w[1] === null) { lacking += q[1] !== w[1]; return; } both++; other += q[1] !== w[1]; }); if (other || !both || (lacking && v !== 'Germany')) bad++;   /* far out a fine tile has a value only if it was looked at before */ console.log('   ', name, v, both, 'values, different', other, ', only on one side', lacking); } };
  compare('1', await visit(one, '1 mobile, new', true, ['Frankfurt'], true));
  compare('2', await visit(one, '2 mobile, same view', true, ['Frankfurt'], false));
  compare('3', await visit(one, '3 mobile, then Paris', true, ['Frankfurt', 'Paris'], false));
  compare('4', await visit(one, '4 mobile, Paris at once', true, ['Paris', 'Frankfurt'], false));
  compare('5', await visit(one, '5 other line', false, ['Frankfurt', 'Berlin', 'Germany'], false));
  compare('6', await visit(one, '6 mobile again', true, Object.keys(VIEWS), false));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'PASSED'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAILED', e.message.slice(0, 400)); process.exit(1); });
