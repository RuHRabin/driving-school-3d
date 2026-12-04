const BLOCKED = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];

export class Input {
  constructor() {
    this.keys = {};
    this.touch = {};
    this.listeners = { press: [], release: [] };
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (BLOCKED.includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys[k] = true;
      this.emit('press', k);
    });
    addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      this.emit('release', k);
    });
    addEventListener('blur', () => { this.keys = {}; this.touch = {}; });
  }

  on(type, fn) { this.listeners[type].push(fn); }
  emit(type, k) { this.listeners[type].forEach(fn => fn(k)); }

  get state() {
    const k = this.keys, t = this.touch;
    return {
      up: !!(k.arrowup || k.w || t.up),
      down: !!(k.arrowdown || k.s || k[' '] || t.down),
      left: !!(k.arrowleft || k.a || t.left),
      right: !!(k.arrowright || k.d || t.right)
    };
  }

  bindTouch(root) {
    root.querySelectorAll('[data-k]').forEach(b => {
      const set = v => e => { e.preventDefault(); this.touch[b.dataset.k] = v; b.classList.toggle('on', v); };
      b.addEventListener('pointerdown', set(true));
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, set(false)));
    });
    root.querySelectorAll('[data-press]').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.emit('press', b.dataset.press); });
      b.addEventListener('pointerup', e => { e.preventDefault(); this.emit('release', b.dataset.press); });
    });
  }
}
