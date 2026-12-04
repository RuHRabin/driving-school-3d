import { W, H, HR, VR, LOT, SCHOOL, BUILD, FOULS } from './config.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MW = 200, MH = Math.round(200 * H / W);
const SCREENS = ['menu', 'intro', 'pause', 'result'];
const polar = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [70 + Math.cos(a) * r, 70 + Math.sin(a) * r]; };

export class Hud {
  constructor() {
    this.mini = $('mini');
    this.mini.width = MW; this.mini.height = MH;
    this.mctx = this.mini.getContext('2d');
    this.base = this.buildMini();
    this.buildSpeedo();
    this.key = '';
  }

  buildMini() {
    const c = document.createElement('canvas');
    c.width = MW; c.height = MH;
    const g = c.getContext('2d'), k = MW / W;
    g.fillStyle = '#4b7342'; g.fillRect(0, 0, MW, MH);
    g.fillStyle = '#a3a8b1';
    HR.forEach(y => g.fillRect(0, (y - 50) * k, MW, 100 * k));
    VR.forEach(x => g.fillRect((x - 50) * k, 0, 100 * k, MH));
    g.fillRect(LOT.x * k, LOT.y * k, LOT.w * k, LOT.h * k);
    g.fillStyle = 'rgba(255,214,0,.8)';
    g.fillRect(SCHOOL.x * k, SCHOOL.y * k, SCHOOL.w * k, SCHOOL.h * k);
    g.fillStyle = '#2a3a29';
    BUILD.forEach(b => g.fillRect(b.x * k, b.y * k, b.w * k, b.h * k));
    return c;
  }

  buildSpeedo() {
    let html = '';
    for (let m = 0; m <= 60; m += 5) {
      const ang = -120 + m * 4, major = m % 10 === 0;
      const [x1, y1] = polar(ang, major ? 50 : 54), [x2, y2] = polar(ang, 60);
      html += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${major ? 'maj' : 'min'}"/>`;
      if (major) { const [tx, ty] = polar(ang, 40); html += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}">${m}</text>`; }
    }
    $('ticks').innerHTML = html;
  }

  screen(id) {
    SCREENS.forEach(s => $(s).classList.toggle('show', s === id));
    document.body.classList.toggle('in-menu', id === 'menu');
  }

  lesson(L, idx, step) {
    $('ltitle').textContent = L.free ? 'Free drive' : `${L.test ? 'Final test' : 'Lesson ' + (idx + 1)} · ${L.title}`;
    $('lstep').textContent = L.free ? 'Explore the town with live traffic. Every rule is enforced, so try for a clean drive!' : (L.steps[step] || { text: 'Lesson complete!' }).text;
    $('dots').innerHTML = L.steps.map((_, i) => `<i class="${i < step ? 'on' : i === step ? 'cur' : ''}"></i>`).join('');
  }

  update(o) {
    const key = [o.mph, o.limit, o.gear, o.left, o.right, o.score].join('|');
    if (key === this.key) return;
    this.key = key;
    $('spd').textContent = o.mph;
    $('needle').setAttribute('transform', `rotate(${-120 + Math.min(62, o.mph) * 4} 70 70)`);
    $('limmark').setAttribute('transform', `rotate(${-120 + o.limit * 4} 70 70)`);
    $('limv').textContent = o.limit;
    $('limit').classList.toggle('over', o.mph > o.limit + 3);
    $('gear').textContent = o.gear;
    $('bl').classList.toggle('on', o.left);
    $('br').classList.toggle('on', o.right);
    $('score').textContent = o.score;
  }

  toast(kind, msg, sub, ms = 3200) {
    const box = $('toasts');
    const d = document.createElement('div');
    d.className = 'toast ' + kind;
    d.textContent = msg;
    if (sub) { const s = document.createElement('small'); s.textContent = sub; d.appendChild(s); }
    box.appendChild(d);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 450); }, ms);
  }

  clearToasts() { $('toasts').innerHTML = ''; }

  map(car, target, cars, pulse) {
    const g = this.mctx, k = MW / W;
    g.drawImage(this.base, 0, 0);
    g.fillStyle = '#e8edf5';
    cars.forEach(c => g.fillRect(c.x * k - 1.5, c.y * k - 1.5, 3, 3));
    if (target) {
      g.fillStyle = '#3ddc84';
      g.beginPath(); g.arc((target.x + target.w / 2) * k, (target.y + target.h / 2) * k, 3.5 + pulse * 1.5, 0, 7); g.fill();
    }
    g.save();
    g.translate(car.x * k, car.y * k); g.rotate(car.a);
    g.fillStyle = '#ff5a36'; g.strokeStyle = '#fff'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-4, 4); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  menu(lessons, progress, pick) {
    $('grid').innerHTML = lessons.map((L, i) => {
      const st = progress[i] || 0;
      return `<button class="lesson${L.test ? ' test' : ''}" data-i="${i}"><span class="n">${L.test ? 'Final test' : 'Lesson ' + (i + 1)}</span><span class="t">${esc(L.title)}</span><span class="d">${esc(L.desc)}</span><span class="st" aria-label="${st} of 3 stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`;
    }).join('') + '<button class="lesson free" data-i="-1"><span class="n">Sandbox</span><span class="t">Free Drive</span><span class="d">Explore the whole town with live traffic and every rule on.</span><span class="st"></span></button>';
    $('grid').querySelectorAll('.lesson').forEach(b => { b.onclick = () => pick(+b.dataset.i); });
  }

  intro(L, idx) {
    $('inum').textContent = L.free ? 'Free drive' : L.test ? 'Final test' : 'Lesson ' + (idx + 1);
    $('ititle').textContent = L.title;
    $('idesc').textContent = L.desc;
    $('itips').innerHTML = L.tips.map(t => `<li>${esc(t)}</li>`).join('');
  }

  result({ ok, test, idx, score, stars, fouls, hasNext, nextLabel }) {
    $('rsign').textContent = test ? 'Final test' : 'Lesson ' + (idx + 1);
    $('rtitle').textContent = !ok ? 'Lesson failed' : test ? (score >= 80 ? 'You passed! License earned.' : 'Not quite. Keep practicing.') : stars > 0 ? 'Lesson complete!' : 'Almost there';
    $('rscore').textContent = score;
    $('rstars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('rmsg').textContent = !fouls.length ? 'Perfect drive with no mistakes. That’s exactly how a safe driver does it.' : stars === 0 && ok ? 'You finished, but you need 60 or more to pass. Review these tips:' : 'Here’s what to work on:';
    const cnt = {};
    fouls.forEach(f => { cnt[f] = (cnt[f] || 0) + 1; });
    $('rfouls').innerHTML = Object.keys(cnt).map(k => `<div><b>${esc(FOULS[k].msg)}${cnt[k] > 1 ? ' ×' + cnt[k] : ''}</b> (−${FOULS[k].pts * cnt[k]})<br>${esc(FOULS[k].tip)}</div>`).join('');
    $('rnext').hidden = !hasNext;
    $('rnext').textContent = nextLabel;
  }
}
