// 세계를 바꿀 때 화면을 덮었다 걷히는 물감. 세계마다 그 그림의 재료로 그린다.
// 먹 번짐(ink) · 붓질(oil) · 차오르는 물(reef) · 빗줄기(rain) · 성에(snow)
import { clamp, easeOut, easeInOut, rand, reduced } from './kit.js';

const TAU = Math.PI * 2;
const oilColors = ['#1f3a86', '#2c56ad', '#e3a531', '#243f95', '#5b8fd0', '#f0c24a', '#19306f'];

function seeds(kind) {
  if (kind === 'ink') {
    const spot = () => ({ x: rand(.08, .92), y: rand(.1, .9), delay: rand(0, .28), grow: rand(.5, .8) });
    return { blobs: [{ x: .5, y: .52, delay: 0, grow: .8 }, ...Array.from({ length: 7 }, spot)], holes: [{ x: .5, y: .5, delay: 0, grow: .85 }, ...Array.from({ length: 6 }, spot)] };
  }
  if (kind === 'oil') return { bands: Array.from({ length: 7 }, (_, i) => ({ delay: rand(0, .26), color: oilColors[(i + Math.floor(rand(0, 7))) % 7], hair: Array.from({ length: 12 }, () => [rand(-1, 1), rand(-.12, .12)]) })) };
  if (kind === 'reef') return { bubbles: Array.from({ length: 26 }, () => ({ x: rand(), r: rand(2, 9), v: rand(.5, 1.5), p: rand(0, TAU) })) };
  if (kind === 'rain') return { streaks: Array.from({ length: 170 }, () => ({ x: rand(-.1, 1.15), v: rand(1.5, 2.6), len: rand(.05, .13), p: rand() })) };
  return {
    needles: Array.from({ length: 70 }, () => {
      const side = Math.floor(rand(0, 4)), along = rand();
      const x = side === 0 ? 0 : side === 1 ? 1 : along, y = side === 2 ? 0 : side === 3 ? 1 : along;
      return { x, y, a: Math.atan2(.5 - y, .5 - x) + rand(-.5, .5), len: rand(.12, .5), twig: rand(.2, .5) };
    }),
    spin: rand(0, TAU)
  };
}

const painters = {
  ink(c, w, h, k, entering, t, s) {
    const R = Math.hypot(w, h);
    const blob = (b, q, solid) => {
      const r = R * b.grow * easeOut(clamp((q - b.delay) / (1 - b.delay)));
      if (r < 1) return;
      const g = c.createRadialGradient(b.x * w, b.y * h, r * .3, b.x * w, b.y * h, r);
      g.addColorStop(0, solid); g.addColorStop(.7, solid); g.addColorStop(1, 'rgba(9,32,35,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(b.x * w, b.y * h, r, 0, TAU); c.fill();
    };
    if (entering) {
      for (const b of s.blobs) blob(b, k, 'rgba(9,32,35,1)');
      if (k > .82) { c.fillStyle = 'rgba(9,32,35,' + clamp((k - .82) / .18) + ')'; c.fillRect(0, 0, w, h); }
    } else {
      c.fillStyle = '#092023'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out';
      for (const b of s.holes) blob(b, 1 - k, 'rgba(0,0,0,1)');
      if (k < .2) { c.fillStyle = 'rgba(0,0,0,' + (1 - k / .2) + ')'; c.fillRect(0, 0, w, h); }
      c.globalCompositeOperation = 'source-over';
    }
  },
  oil(c, w, h, k, entering, t, s) {
    const n = s.bands.length, bh = h * 1.3 / n, m = w * .12;
    c.save();
    c.translate(w / 2, h / 2); c.rotate(-.07); c.translate(-w / 2, -h / 2);
    s.bands.forEach((b, i) => {
      const local = easeInOut(clamp(((entering ? k : 1 - k) - b.delay) / (1 - .26)));
      const dir = i % 2 ? -1 : 1, y0 = -h * .15 + i * bh, hairs = b.hair.length, hh = bh * 1.06 / hairs;
      for (let j = 0; j < hairs; j++) {
        const [jit, shade] = b.hair[j];
        const lead = local * (w + 2 * m) - m + jit * m * .5;
        let x0, x1;
        if (entering) { x0 = -m; x1 = lead; } else { x0 = lead; x1 = w + m; }
        if (x1 <= x0) continue;
        if (dir < 0) { const a = w - x1, z = w - x0; x0 = a; x1 = z; }
        c.fillStyle = b.color;
        c.fillRect(x0, y0 + j * hh, x1 - x0, hh + 1);
        c.fillStyle = shade > 0 ? 'rgba(255,255,255,' + shade + ')' : 'rgba(0,0,30,' + (-shade) + ')';
        c.fillRect(x0, y0 + j * hh, x1 - x0, hh + 1);
      }
    });
    c.restore();
  },
  reef(c, w, h, k, entering, t, s) {
    const level = entering ? h * (1 - easeInOut(k) * 1.16) : -h * .2;
    c.globalAlpha = entering ? 1 : easeInOut(k);
    const g = c.createLinearGradient(0, Math.max(0, level), 0, h);
    g.addColorStop(0, '#2ea79f'); g.addColorStop(1, '#0a4750');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, level + Math.sin(x * .021 + t * 3.1) * h * .016 + Math.sin(x * .055 - t * 2.3) * h * .008);
    c.lineTo(w, h); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(225,255,248,.55)'; c.lineWidth = 1.2;
    for (const b of s.bubbles) {
      const y = entering ? level + ((b.p + t * b.v * .5) % 1) * h * .5 : h - ((b.p + (1 - k) * b.v * 1.6) % 1) * h * 1.1;
      if (y < level || y > h) continue;
      c.beginPath(); c.arc(b.x * w + Math.sin(t * 2 + b.p) * 6, y, b.r * w / 900 + 1, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  },
  rain(c, w, h, k, entering, t, s) {
    c.fillStyle = 'rgba(38,34,64,' + Math.pow(k, .75) + ')';
    c.fillRect(0, 0, w, h);
    const n = Math.round(s.streaks.length * clamp(.15 + k));
    c.strokeStyle = 'rgba(205,212,242,' + (.25 + .35 * k) + ')'; c.lineWidth = Math.max(1, w / 900); c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const d = s.streaks[i], y = ((d.p + t * d.v) % 1.25 - .15) * h, x = d.x * w - (y / h) * w * .09, len = d.len * h;
      c.moveTo(x, y); c.lineTo(x - len * .16, y + len);
    }
    c.stroke();
  },
  snow(c, w, h, k, entering, t, s) {
    const R = Math.hypot(w, h) / 2, cx = w / 2, cy = h / 2;
    if (entering) {
      const inner = R * 1.05 * (1 - easeInOut(k));
      const g = c.createRadialGradient(cx, cy, inner, cx, cy, inner + R * .5);
      g.addColorStop(0, 'rgba(226,241,246,0)'); g.addColorStop(1, 'rgba(226,241,246,1)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(1, w / 700); c.lineCap = 'round';
      c.beginPath();
      const grow = clamp(k * 1.5), unit = Math.min(w, h);
      for (const n of s.needles) {
        const x0 = n.x * w, y0 = n.y * h, len = n.len * unit * grow, x1 = x0 + Math.cos(n.a) * len, y1 = y0 + Math.sin(n.a) * len;
        c.moveTo(x0, y0); c.lineTo(x1, y1);
        for (const part of [.45, .72]) for (const side of [-1, 1]) {
          const bx = x0 + Math.cos(n.a) * len * part, by = y0 + Math.sin(n.a) * len * part, a = n.a + side * 1.05, l = len * n.twig * (1 - part);
          c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * l, by + Math.sin(a) * l);
        }
      }
      c.stroke();
      if (k > .8) { c.fillStyle = 'rgba(226,241,246,' + clamp((k - .8) / .2) + ')'; c.fillRect(0, 0, w, h); }
    } else {
      c.fillStyle = '#e2f1f6'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out';
      const r = R * 1.3 * easeInOut(1 - k);
      const g = c.createRadialGradient(cx, cy, r * .55, cx, cy, r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#000';
      c.beginPath();
      for (let i = 0; i < 24; i++) { const a = s.spin + i / 24 * TAU, rr = r * (i % 2 ? .62 : .86); c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      c.closePath(); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  }
};

// canvas 하나를 맡아 덮기 → (가려진 사이에 할 일) → 걷기를 한다.
export function makeVeil(canvas, scale = .5) {
  const c = canvas.getContext('2d');
  let w = 1, h = 1, raf = 0, state = null;
  function size() {
    w = Math.max(2, Math.round(canvas.clientWidth * scale));
    h = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function cover(now) {
    const s = state;
    if (s.phase === 'in') return clamp((now - s.t0) / s.inMs);
    if (s.phase === 'hold') return 1;
    return 1 - clamp((now - s.t0) / s.outMs);
  }
  function frame(now) {
    const s = state;
    if (!s) return;
    raf = requestAnimationFrame(frame);
    const k = cover(now);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    painters[s.kind](c, w, h, k, s.phase !== 'out', now / 1000, s.seeds);
    if (s.phase === 'in' && k >= 1) {
      s.phase = 'hold';
      const wait = Promise.resolve(s.covered && s.covered());
      const pause = new Promise(r => setTimeout(r, 90));
      Promise.all([wait, pause]).catch(() => {}).then(() => { if (state === s) { s.phase = 'out'; s.t0 = performance.now(); } });
    } else if (s.phase === 'out' && k <= 0) {
      cancelAnimationFrame(raf);
      c.clearRect(0, 0, w, h);
      state = null;
      canvas.classList.remove('on');
      s.resolve();
    }
  }
  return {
    get busy() { return !!state; },
    // covered: 화면이 다 가려진 순간 부르는 함수. Promise를 돌려주면 끝날 때까지 가린 채 기다린다.
    run(kind, covered, inMs = 520, outMs = 760) {
      if (reduced.matches || !painters[kind]) { const r = covered && covered(); return Promise.resolve(r); }
      if (state && state.phase !== 'out') { state.covered = covered; return state.done; }
      const from = state ? cover(performance.now()) : 0;
      if (state) { cancelAnimationFrame(raf); state.resolve(); }
      size();
      let resolve;
      const done = new Promise(r => { resolve = r; });
      state = { kind, covered, inMs, outMs, phase: 'in', t0: performance.now() - from * inMs, seeds: seeds(kind), resolve, done };
      canvas.classList.add('on');
      raf = requestAnimationFrame(frame);
      return done;
    }
  };
}
