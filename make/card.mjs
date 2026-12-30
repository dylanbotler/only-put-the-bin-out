// node make/card.mjs http://localhost:8123/ docs/card.png
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(url);
await page.addStyleTag({ content: `
  #said, #do, #how, #opts, footer { display: none !important; }
  body { margin: 0; padding: 0; overflow: hidden; }
  h1 { position: absolute; left: 640px; top: 228px; width: 550px; margin: 0; font-size: 80px !important; line-height: 1.02; }
  #stage { position: absolute !important; left: 0; top: -5px; width: 600px !important; height: 640px !important; max-width: none !important; border-radius: 0 !important; }
  #stage svg { width: 600px !important; height: 640px !important; max-height: none !important; border-radius: 0 !important; }` });
await page.waitForTimeout(3000);
await page.screenshot({ path: out });
await browser.close();
