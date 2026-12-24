// node early_view.js <port> <output> on|off phone|laptop <longitude,latitude> from|to <zoom> [longitude,latitude of the middle]
// Times from the click that adds the place: first colour, half of the view, whole view, view complete. A tile counts as coloured in the view when it carries an
// early or an exact colour. Also: how many early colours were another one in the end, and what is loaded.
const { chromium, devices } = require('playwright'), fs = require('fs');
(async () => {
  const [port, out, choice, device, at, way, zoom, middle] = process.argv.slice(2), AT = at.split(',').map(Number), MIDDLE = (middle || at).split(',').map(Number);
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--no-proxy-server'] }), context = await browser.newContext(device === 'phone' ? { ...devices['Pixel 7'] } : { viewport: { width: 1440, height: 900 } }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 200))); page.on('console', (message) => { if (message.type() === 'error' && !/ERR_|Failed to load/.test(message.text())) errors.push(message.text().slice(0, 200)); });
  await page.goto(`http://127.0.0.1:${port}/trial/#trials=1&early=${choice}`); await page.waitForFunction(() => window.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 120000 });
  if (await page.evaluate(() => germanyTravelTimes.trialChoice('early')) !== choice) throw new Error('the switch is not ' + choice);
  await page.evaluate(([m, z]) => germanyTravelTimes.map.jumpTo({ center: m, zoom: z }), [MIDDLE, Number(zoom)]); if (way === 'to') await page.evaluate(() => document.querySelector('button[data-value="to"]').click());
  await page.evaluate(async () => { window.blankNumber = (await import(new URL('combine.js', location.href).href)).COLOUR_LIST.length + 1; });
  await page.waitForTimeout(8000);
  const spot = await page.evaluate((a) => { const q = germanyTravelTimes.map.project(a), r = germanyTravelTimes.map.getCanvas().getBoundingClientRect(); return [q.x + r.left, q.y + r.top]; }, AT);
  if (device === 'phone') await page.touchscreen.tap(...spot); else await page.mouse.click(...spot);
  await page.waitForSelector('#addPlaceButton', { state: 'visible', timeout: 30000 }); await page.waitForTimeout(500);
  await page.evaluate(() => {
    const g = germanyTravelTimes, map = g.regionMap; window.curve = []; window.kept = new Map(); window.done = 0; window.t0 = performance.now(); document.getElementById('addPlaceButton').click();
    const id = setInterval(() => {
      let all = 0, early = 0, exact = 0; for (const one of map.earlyNow()) { all += one.count; if (one.exact) exact += one.count; else if (one.early) { if (!kept.has(one.region)) kept.set(one.region, Uint8Array.from(one.early)); let n = 0; const blank = window.blankNumber; for (const c of one.early) if (c !== blank) n++; early += n; } }
      const last = curve.at(-1); if (!last || last[1] !== early || last[2] !== exact) curve.push([performance.now() - t0, early, exact, all]);
      if (map.state.isDone && exact) { done = performance.now() - t0; clearInterval(id); }
    }, 20);
  });
  const shot = async (name) => page.screenshot({ path: `${out}-${name}.png` });
  if (process.env.SHOTS) { await page.waitForFunction(() => curve.some((c) => c[1] > 0) || done, null, { timeout: 180000 }); await page.waitForTimeout(150); await shot('first'); }
  await page.waitForFunction(() => window.done, null, { timeout: 240000 }); if (process.env.SHOTS) { await page.waitForTimeout(500); await shot('done'); }
  const r = await page.evaluate(() => { let shown = 0, other = 0, two = 0; const final = new Map(germanyTravelTimes.regionMap.earlyNow().map((one) => [one.region, one])); for (const [region, early] of kept) { const one = final.get(region); if (!one || !one.exact) continue; early.forEach((c, i) => { if (c === blankNumber) return; shown++; if (c !== one.exact[i]) { other++; if (Math.abs(c - one.exact[i]) > 1) two++; } }); } let mark = 7; for (const one of germanyTravelTimes.regionMap.earlyNow().sort((x, y) => x.region - y.region)) for (const c of one.exact || [99]) mark = Math.imul(mark ^ c, 16777619); return { curve, done, shown, other, two, mark: mark >>> 0 }; });
  const all = r.curve.at(-1)[3], when = (share) => { const c = r.curve.find((c) => c[1] + c[2] >= share * all && c[1] + c[2] > 0); return c ? c[0] / 1000 : null; }; Object.assign(r, { first: when(0), half: when(.5), most: when(.8), whole: when(.999), errors, all });
  fs.writeFileSync(out + '.json', JSON.stringify(r)); console.log(out.split('/').pop(), 'first', r.first?.toFixed(1), 'half', r.half?.toFixed(1), '80%', r.most?.toFixed(1), 'complete', (r.done / 1000).toFixed(1), '| shown early', r.shown, 'of', all, 'other colour later', r.other, 'by two steps', r.two, 'end', r.mark, errors.length ? 'ERRORS ' + errors.join(' / ') : ''); await browser.close();
})().catch((error) => { console.error(process.argv[3], error.message.slice(0, 300)); process.exit(1); });
