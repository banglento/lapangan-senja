// Lapangan Senja — keyboard and mouse input. One job: turn raw events into
// a clean per-frame intent (move direction, sprint, pass, shoot, switch) plus
// a queue of clicks with canvas coordinates, so the game logic never touches
// the DOM event system directly.

export class Input {
  constructor(canvas, onFirstGesture) {
    this.keys = new Set();
    this.clicks = [];
    this.mouse = { x: 0, y: 0 };
    this._gestureFired = false;
    this._onFirstGesture = onFirstGesture;

    const gesture = () => {
      if (!this._gestureFired) {
        this._gestureFired = true;
        if (this._onFirstGesture) this._onFirstGesture();
      }
    };

    window.addEventListener('keydown', (e) => {
      gesture();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      gesture();
      const r = canvas.getBoundingClientRect();
      this.clicks.push({
        x: ((e.clientX - r.left) / r.width) * canvas.width,
        y: ((e.clientY - r.top) / r.height) * canvas.height,
      });
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  get sprint() {
    return this.down('Shift');
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  pressed(key) {
    // One-shot edge: callers that need a single press (Tab, R, Enter) poll
    // this and clear it themselves via consumePress.
    return this.keys.has(key);
  }

  consumePress(key) {
    const had = this.keys.has(key);
    if (had) this.keys.delete(key);
    return had;
  }
}
