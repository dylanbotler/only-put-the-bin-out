// Plays it all the way through, both ways, at three sizes, and takes pictures.
//   node make/play.mjs http://localhost:8123/ some/empty/folder
// It never looks inside the lock: it picks it from the written-down sounds.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('  NO:', what); } };

async function game(name, width, height, ending, extra = {}) {
  const page = await browser.newPage({ viewport: { width, height }, ...extra });
  page.on('pageerror', (e) => check(false, e.message));
  page.on('console', (m) => m.type() === 'error' && check(false, m.text()));
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  let n = 0;
  const shot = async (what) => {
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const d = document.documentElement;
      const b = document.querySelector('#do button');
      const s = document.querySelector('#said').getBoundingClientRect();
      const q = b && b.getBoundingClientRect();
      return { wide: d.scrollWidth > d.clientWidth, words: s.bottom <= innerHeight + 1, button: !q || q.bottom <= innerHeight + 1 };
    });
    check(!r.wide, what + ': scrolls sideways');
    check(r.words, what + ': words below the window');
    check(r.button, what + ': button below the window');
    await page.screenshot({ path: `${out}/${name}-${ending}-${++n}-${what}.png` });
  };
  const heard = () => page.evaluate(() => document.querySelector('#heard').textContent.toLowerCase());
  await shot('start');
  await page.getByText('With the sounds written down').click();
  for (const id of ['mat', 'cat', 'bin']) await page.locator('#' + id).click();
  await shot('looked');
  await page.getByText('Kneel at the lock').click();
  await shot('kneeling');
  let pushes = 0;
  let clicks = 0;
  const want = ending === 'picked' ? 5 : 2;
  for (let round = 0; clicks < want && round < 8; round++) {
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('ArrowUp'); pushes++;
      if ((await heard()).startsWith('kr')) {
        for (let k = 0; k < 20; k++) {
          await page.keyboard.press('ArrowUp'); pushes++;
          if ((await heard()).includes('click')) { clicks++; break; }
        }
        break;
      }
      await page.keyboard.press('ArrowRight');
    }
    if (clicks === 2) await shot('kettle');
  }
  check(clicks === want, `${clicks} clicks, wanted ${want}`);
  if (ending === 'rung') {
    await page.waitForTimeout(9500);
    await page.getByText('Stand up').click();
    await shot('up');
    await page.locator('#bell').click();
  }
  await page.getByText('Try the spare key').waitFor();
  await shot('home');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  await shot('key-going-in');
  await page.getByText('Put the bin out again').waitFor();
  await shot('last');
  await page.keyboard.press('Enter');
  await shot('again');
  check(await page.getByText('Kneel at the lock').count(), 'did not start again');
  console.log(name, ending, 'pushes', pushes);
  await page.close();
}
const three = [['desk', 1280, 720], ['phone', 390, 844, { hasTouch: true }], ['short', 1024, 560, { reducedMotion: 'reduce' }]];
await Promise.all(three.flatMap(([n, w, h, x]) => ['picked', 'rung'].map((e) => game(n, w, h, e, x).catch((err) => { bad++; console.log(n, e, err.message.slice(0, 300)); }))));
await browser.close();
console.log(bad ? bad + ' wrong' : 'all right');
