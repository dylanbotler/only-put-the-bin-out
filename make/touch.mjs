// Picks the lock with a finger on a phone. node make/touch.mjs URL
// Goes only by the written-down sounds. Switches the sound on while the kettle is whistling.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await c.newPage(), wrong = [];
page.on('pageerror', (e) => wrong.push(e.message));
await page.addInitScript(() => {
  window.whistles = 0;
  const was = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (v, t) {
    if (Math.abs(v - 1720 * 0.72) < 0.01) window.whistles++;
    return was.call(this, v, t);
  };
});
await page.goto(process.argv[2]);
await page.getByText('With the sounds written down').tap();
await page.getByText('Kneel at the lock').tap();
await page.waitForTimeout(900);
const cdp = await c.newCDPSession(page), box = await page.locator('#close').boundingBox();
const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const heard = () => page.locator('#heard').textContent();
const count = () => page.evaluate(() => window.peek().count);
const home = () => page.evaluate(() => document.body.className);
let clicks = 0, drags = 0, scrolled = 0;
for (let round = 0; round < 8 && clicks < 5; round++) {
  for (let pin = 0; pin < 5 && clicks < 5; pin++) {
    if (await page.evaluate((p) => window.peek().set[p], pin)) continue; // already set
    const x = box.x + ((230 + pin * 70) / 600) * box.width;
    let y = box.y + box.height * 0.8, got = false;
    drags++; const had = await count();
    await send('touchStart', x, y);
    for (let k = 0; k < 52 && !got; k++) {
      await send('touchMove', x, y -= 5);
      const h = await heard();
      if (await count() > had) got = true;
      else if (/boing/i.test(h)) break;
    }
    await send('touchEnd');
    scrolled = Math.max(scrolled, await page.evaluate(() => scrollY));
    await page.waitForTimeout(2700);  // until the written sound has gone
    if (got) {
      clicks = await count(); console.log('pin', pin + 1, 'clicks', clicks);
      if (clicks === 2) {
        await page.locator('#snd').tap();
        await page.waitForTimeout(300);
        console.log('whistling after sound was switched on:', await page.evaluate(() => window.whistles));
      }
    }
  }
}
await page.waitForTimeout(2500);
console.log({ clicks, drags, scrolled, wrong, now: await home() });
console.log((await page.locator('#said').innerText()).slice(0, 200));
await b.close();
