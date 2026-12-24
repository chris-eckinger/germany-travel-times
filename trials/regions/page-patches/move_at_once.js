// The map is moved (or a second place added) so soon after a place is added that the shared table has not answered yet: does the search still finish?
//   node move_at_once.js <port> [phone]
const { chromium, devices } = require('playwright');
(async () => {
  const [port, kind] = process.argv.slice(2), phone = kind === 'phone', b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--no-proxy-server'] }); let bad = 0;
  for (const what of ['move', 'second place']) for (const wait of [0, 100, 250, 500, 900, 1500]) {
    const c = await b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1440, height: 900 } }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
    await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
    const at = [8.663, 50.107]; await p.evaluate((a) => germanyTravelTimes.map.jumpTo({ center: a, zoom: 9 }), at); await p.waitForTimeout(3000);
    const add = async (dx) => { const s = await p.evaluate((a) => { const q = germanyTravelTimes.map.project(a), r = germanyTravelTimes.map.getCanvas().getBoundingClientRect(); return [q.x + r.left, q.y + r.top]; }, at); if (phone) await p.touchscreen.tap(s[0] + dx, s[1]); else await p.mouse.click(s[0] + dx, s[1]); await p.waitForSelector('#addPlaceButton', { state: 'visible', timeout: 30000 }); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('addPlaceButton').click()); };
    await add(0); await p.waitForFunction(() => germanyTravelTimes.regionMap.state.searching, null, { timeout: 30000, polling: 5 }); await p.waitForTimeout(wait);
    if (what === 'move') await p.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [13.4, 52.5], zoom: 9 })); else await add(60);
    const done = await p.waitForFunction(() => germanyTravelTimes.regionMap.state.failure || germanyTravelTimes.isComplete(), null, { timeout: 60000 }).then(() => true, () => false), failure = await p.evaluate(() => germanyTravelTimes.regionMap.state.failure);
    if (!done || failure) bad++; console.log(done && !failure ? 'ok     ' : 'FAILED ', what, 'after', wait, 'ms', failure || (done ? '' : 'never complete')); await c.close();
  }
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'PASSED'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAILED', e.message.slice(0, 300)); process.exit(1); });
