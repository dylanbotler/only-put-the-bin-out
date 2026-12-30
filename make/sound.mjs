// How loud is each sound, and can they be told apart? node make/sound.mjs URL
// Renders each one offline and measures the loudest twentieth of a second:
// all of it, and only what is above 400 Hz, which is about all a phone's speaker gives.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const b = await chromium.launch();
const list = [['creak', 1], ['creak', 8], ['creak', 16], ['spring', 5], ['click', 0], ['loose', 0], ['press', 0],
  ['slide', 0], ['bell', 0], ['door', 0], ['key', 0], ['kettle', 0], ['night', 0]];
for (const [kind, lift] of list) {
  const p = await b.newPage();
  await p.goto(process.argv[2]);
  console.log(kind.padEnd(7), String(lift).padStart(2), await p.evaluate(async ([kind, lift]) => {
    const rate = 44100, ctx = new OfflineAudioContext(1, rate * 8, rate);
    const go = ctx.resume.bind(ctx);
    ctx.resume = async () => {};
    window.AudioContext = function () { return ctx; };
    const snd = await import('./sound.js?' + kind + lift);
    snd.turn(true);
    ctx.suspend(0.5).then(() => {
      if (kind === 'kettle') snd.kettleOn(); else if (kind !== 'night') snd.play(kind, lift);
      go();
    });
    const whole = await ctx.startRendering();
    const again = new OfflineAudioContext(1, rate * 8, rate), s = again.createBufferSource();
    s.buffer = whole;
    let last = s;
    for (let i = 0; i < 2; i++) {
      const f = again.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 400;
      last.connect(f); last = f;
    }
    last.connect(again.destination); s.start();
    const small = (await again.startRendering()).getChannelData(0), d = whole.getChannelData(0);
    const loudest = (x) => {
      let best = 0, at = 0;
      for (let i = rate * 0.4 | 0; i + 2205 < x.length; i += 441) {
        let q = 0;
        for (let k = 0; k < 2205; k++) q += x[i + k] ** 2;
        if (q > best) { best = q; at = i; }
      }
      return [10 * Math.log10(best / 2205), at];
    };
    const [all] = loudest(d), [little, at] = loudest(small);
    let top = 0, hz = 0;
    for (let f = 100; f < 9000; f *= 1.02) {
      let re = 0, im = 0;
      for (let k = 0; k < 2205; k++) {
        const w = (0.5 - 0.5 * Math.cos(2 * Math.PI * k / 2205)) * small[at + k], a = 2 * Math.PI * f * k / rate;
        re += w * Math.cos(a); im += w * Math.sin(a);
      }
      if (Math.hypot(re, im) > top) { top = Math.hypot(re, im); hz = f; }
    }
    const peak = d.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    return `peak ${peak.toFixed(2)}  loudest ${all.toFixed(0)} dB  on a small speaker ${little.toFixed(0)} dB  strongest near ${hz.toFixed(0)} Hz`;
  }, [kind, lift]));
  await p.close();
}
await b.close();
