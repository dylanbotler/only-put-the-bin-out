// The lock. Five pins, and only one of them is ready at a time.
// No drawing and no sound in here, so it can be tested by itself.

export const PINS = 5;
export const TOP = 20;   // as far as a hairpin will go
export const GRACE = 3;  // how far past the click you can push and get away with it

function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Lock {
  constructor(seed) {
    const roll = dice(seed);
    // How far each pin has to go up. The spare key is cut from these too.
    this.heights = [];
    while (this.heights.length < PINS) {
      const h = 6 + Math.floor(roll() * 10);
      if (h !== this.heights.at(-1)) this.heights.push(h);
    }
    // The order they get stuck in, which is the order they can be set in.
    this.order = [0, 1, 2, 3, 4];
    for (let i = PINS - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.set = Array(PINS).fill(false);
    this.pin = 0;
    this.lift = 0;
    this.spent = false; // pushed too far: come all the way down before trying again
  }

  get binding() {
    return this.order.find((p) => !this.set[p]) ?? -1;
  }

  get count() {
    return this.set.filter(Boolean).length;
  }

  // Slide the hairpin along. It has to be down first.
  slide(pin) {
    if (this.lift > 0) return false;
    pin = Math.max(0, Math.min(PINS - 1, pin));
    if (pin === this.pin) return false;
    this.pin = pin;
    return true;
  }

  // One step up. Says what you'd hear.
  up() {
    if (this.lift >= TOP) return 'none';
    const p = this.pin;
    const h = this.heights[p];
    this.lift += 1;
    if (this.spent) return 'none';
    if (this.set[p]) {
      if (this.lift <= h) return 'loose';
      if (this.lift <= h + GRACE) return 'press';
      this.set[p] = false;
      this.spent = true;
      return 'over';
    }
    if (p !== this.binding) return 'spring';
    if (this.lift < h) return 'creak';
    this.set[p] = true;
    return 'click';
  }

  down() {
    if (this.lift === 0) return 'none';
    this.lift -= 1;
    if (this.lift === 0) this.spent = false;
    return 'none';
  }
}
