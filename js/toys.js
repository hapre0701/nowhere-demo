// 세계마다 하나씩 있는 손놀이. 풍경 영상 위의 투명한 canvas에 그린다.
// env: { w, h, lite, touch, light(), sfx(name, a), keep(points) } — light()는 그 세계의 빛을 하나 밝힌다.
import { clamp, lerp, rand } from './kit.js';

const TAU = Math.PI * 2;

// 1 여운골 — 끌어서 먹다리를 놓는다. 먹은 번지며 사라지고, 다리 끝에서 등불이 떠오른다.
function inkToy(env) {
  const strokes = [], lamps = [];
  let cur = null;
  const need = () => Math.max(150, Math.min(env.w, env.h * 1.3) * .28);
  function end() {
    if (!cur) return;
    cur.done = performance.now();
    if (cur.len >= need()) {
      const e = cur.pts[cur.pts.length - 1];
      lamps.push({ x: e[0], y: e[1], t: 0 });
      env.keep(cur.pts.map(p => [p[0] / env.w, p[1] / env.h]));
      env.light();
    }
    cur = null;
  }
  return {
    down(x, y) { cur = { pts: [[x, y, 9, performance.now()]], len: 0, done: 0 }; strokes.push(cur); env.sfx('ink'); },
    move(x, y, pressed) {
      if (!cur || !pressed) return;
      const l = cur.pts[cur.pts.length - 1], d = Math.hypot(x - l[0], y - l[1]), now = performance.now();
      if (d < 3) return;
      const wide = lerp(l[2], clamp(15 - d / Math.max(8, now - l[3]) * 10, 4.5, 15), .35);
      cur.len += d;
      cur.pts.push([x, y, wide, now]);
      if (cur.pts.length % 16 === 0) env.sfx('brush');
    },
    up: end, leave: end,
    frame(c, dt, now) {
      c.lineCap = c.lineJoin = 'round';
      for (let i = strokes.length - 1; i >= 0; i--) {
        const s = strokes[i], age = s.done ? (now - s.done) / 3400 : 0;
        if (age >= 1) { strokes.splice(i, 1); continue; }
        const alpha = Math.pow(1 - age, 1.5), spread = 1 + age * 1.4, p = s.pts;
        c.beginPath(); c.moveTo(p[0][0], p[0][1]);
        for (let k = 1; k < p.length; k++) c.lineTo(p[k][0], p[k][1]);
        c.strokeStyle = 'rgba(16,48,50,' + .12 * alpha + ')'; c.lineWidth = 27 * spread; c.stroke();
        c.strokeStyle = 'rgba(10,34,36,' + .26 * alpha + ')'; c.lineWidth = 16 * spread; c.stroke();
        c.strokeStyle = 'rgba(8,28,30,' + (s.done ? .8 * alpha : .92) + ')';
        for (let k = 1; k < p.length; k++) {
          c.lineWidth = (p[k - 1][2] + p[k][2]) / 2 * spread;
          c.beginPath(); c.moveTo(p[k - 1][0], p[k - 1][1]); c.lineTo(p[k][0], p[k][1]); c.stroke();
        }
      }
      for (let i = lamps.length - 1; i >= 0; i--) {
        const l = lamps[i];
        l.t += dt / 2800;
        if (l.t >= 1) { lamps.splice(i, 1); continue; }
        const y = l.y - 14 - l.t * 70, a = Math.sin(Math.min(1, l.t * 4) * Math.PI / 2) * (1 - Math.pow(l.t, 3));
        const g = c.createRadialGradient(l.x, y, 2, l.x, y, 34);
        g.addColorStop(0, 'rgba(255,214,130,' + .85 * a + ')'); g.addColorStop(1, 'rgba(255,190,90,0)');
        c.fillStyle = g; c.beginPath(); c.arc(l.x, y, 34, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,176,74,' + a + ')'; c.fillRect(l.x - 5, y - 7, 10, 14);
        c.fillStyle = 'rgba(70,36,20,' + a + ')'; c.fillRect(l.x - 6, y - 9, 12, 2.5); c.fillRect(l.x - 6, y + 6.5, 12, 2.5);
      }
    }
  };
}

// 2 별바람 언덕 — 포인터가 바람이다. 붓결이 휘고, 떨어지는 별을 바람에 태워 하늘로 돌려보낸다.
function oilToy(env) {
  const tones = ['255,236,170', '255,214,110', '255,250,225', '170,205,255', '126,170,240'];
  const dab = any => ({ x: rand(0, env.w), y: rand(0, env.h * .9), life: any ? rand() : 0, span: rand(2.2, 4.6), tone: tones[Math.floor(rand(0, 5))], wide: rand(2.4, 5), ux: 0, uy: 0 });
  const dabs = Array.from({ length: env.lite ? 44 : 92 }, () => dab(true)), stars = [];
  let px = -999, py = -999, vx = 0, vy = 0, last = 0, wait = 1.2;
  return {
    down(x, y) { this.move(x, y); },
    move(x, y) {
      const now = performance.now();
      if (last && now - last < 120) { const dt = Math.max(8, now - last); vx = lerp(vx, (x - px) / dt, .5); vy = lerp(vy, (y - py) / dt, .5); }
      px = x; py = y; last = now;
      if (Math.hypot(vx, vy) > 1) env.sfx('wind');
    },
    up() {}, leave() { px = py = -999; },
    frame(c, dt, now) {
      const t = now / 1000, s = dt / 1000, sp = Math.hypot(vx, vy);
      vx *= Math.exp(-dt / 300); vy *= Math.exp(-dt / 300);
      c.lineCap = 'round';
      for (const d of dabs) {
        d.life += s / d.span;
        if (d.life >= 1 || d.x < -40 || d.x > env.w + 40 || d.y < -40 || d.y > env.h + 40) Object.assign(d, dab());
        const a = Math.sin(d.x * .006 + t * .35) + Math.cos(d.y * .009 - t * .27);
        let fx = Math.cos(a) * 26 + 18, fy = Math.sin(a) * 20;
        const dx = d.x - px, dy = d.y - py, r = Math.hypot(dx, dy), R = 170;
        if (r < R) { const k = 1 - r / R, swirl = clamp(sp, 0, 1.6) * 2.4; fx += vx * 900 * k - dy * k * swirl; fy += vy * 900 * k + dx * k * swirl; }
        d.ux = lerp(d.ux, fx, .09); d.uy = lerp(d.uy, fy, .09);
        d.x += d.ux * s; d.y += d.uy * s;
        const v = Math.hypot(d.ux, d.uy), len = 10 + Math.min(36, v * .15), ang = Math.atan2(d.uy, d.ux), cx = Math.cos(ang) * len / 2, cy = Math.sin(ang) * len / 2;
        c.strokeStyle = 'rgba(' + d.tone + ',' + Math.sin(d.life * Math.PI) * .6 + ')';
        c.lineWidth = d.wide;
        c.beginPath(); c.moveTo(d.x - cx, d.y - cy); c.quadraticCurveTo(d.x - cy * .35, d.y + cx * .35, d.x + cx, d.y + cy); c.stroke();
      }
      wait -= s;
      if (wait <= 0 && stars.length < 4) { wait = rand(1.5, 2.6); stars.push({ x: rand(env.w * .12, env.w * .9), y: -14, vx: 0, vy: 46, r: rand(8, 12), ph: rand(0, TAU), up: false, a: 1 }); }
      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        const near = Math.hypot(st.x - px, st.y - py) < 120;
        if (!st.up && near && sp > .3) { st.up = true; st.vx = vx * 320; st.vy = -380 - sp * 140; env.sfx('lantern', 4); }
        if (st.up) { st.vy -= 260 * s; st.vx *= Math.exp(-s * 1.5); }
        else { st.vx = Math.sin(t * 1.3 + st.ph) * 14; if (st.y > env.h * .68) st.a -= s * 1.4; }
        st.x += st.vx * s; st.y += st.vy * s;
        if (st.a <= 0) { stars.splice(i, 1); continue; }
        if (st.y < -30) { if (st.up) env.light(); stars.splice(i, 1); continue; }
        const tw = .8 + .2 * Math.sin(t * 5 + st.ph), R = st.r * tw;
        const g = c.createRadialGradient(st.x, st.y, 0, st.x, st.y, R * 3.2);
        g.addColorStop(0, 'rgba(255,240,170,' + .75 * st.a + ')'); g.addColorStop(1, 'rgba(255,225,120,0)');
        c.fillStyle = g; c.beginPath(); c.arc(st.x, st.y, R * 3.2, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,252,230,' + st.a + ')';
        c.beginPath();
        for (let k = 0; k < 8; k++) { const ang = k / 8 * TAU + (st.up ? t * 4 : 0), rr = k % 2 ? R * .32 : R * 1.25; c.lineTo(st.x + Math.cos(ang) * rr, st.y + Math.sin(ang) * rr); }
        c.closePath(); c.fill();
        if (st.up) { c.strokeStyle = 'rgba(255,236,170,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(st.x, st.y); c.lineTo(st.x - st.vx * .09, st.y - st.vy * .09); c.stroke(); }
      }
    }
  };
}

// 3 잠긴 유리정원 — 지나간 자리에서 물방울이 오르고, 조개 셋이 저마다 다른 음으로 깨어난다.
function reefToy(env) {
  const shells = [['#f8cf66', '#dd8431'], ['#9bdcec', '#3a7fb5'], ['#f6a6c0', '#bf4f80']];
  const clams = [0, 1, 2].map(i => ({ i, open: 0, until: 0, cool: 0, woke: false, ring: 0, x: 0, y: 0, r: 30 }));
  const bubbles = [];
  let px = null, py = null, acc = 0;
  function place() {
    const wide = env.w > env.h * 1.15;
    clams.forEach((k, i) => {
      k.x = env.w * (wide ? [.57, .72, .87][i] : [.2, .5, .8][i]);
      k.y = env.h * (wide ? .7 : .84);
      k.r = clamp(env.w * .042, 25, 44);
    });
  }
  place();
  const bubble = (x, y) => { if (bubbles.length < (env.lite ? 40 : 80)) bubbles.push({ x: x + rand(-8, 8), y: y + rand(-6, 6), r: rand(3, 10), v: rand(40, 95), ph: rand(0, TAU), life: 0 }); };
  function touch(x, y) {
    const now = performance.now();
    for (const k of clams) if (Math.hypot(x - k.x, y - k.y) < k.r * 1.3 && now > k.cool) {
      k.until = now + 3800; k.cool = now + 800; k.ring = .001;
      env.sfx('note', [0, 2, 4][k.i]);
      for (let n = 0; n < 5; n++) bubble(k.x, k.y - k.r * .4);
      if (!k.woke) { k.woke = true; env.light(); }
    }
  }
  function fan(c, r, squash, light, dark, alpha) {
    c.save(); c.scale(1, squash);
    const g = c.createLinearGradient(0, -r, 0, r * .3);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    c.fillStyle = g; c.globalAlpha = alpha;
    c.beginPath(); c.moveTo(0, r * .3);
    for (let i = 0; i <= 7; i++) {
      const a0 = Math.PI * (1.08 + (i - .5) / 7 * .84), a1 = Math.PI * (1.08 + i / 7 * .84);
      if (i === 0) c.lineTo(Math.cos(Math.PI * 1.08) * r, Math.sin(Math.PI * 1.08) * r);
      else c.quadraticCurveTo(Math.cos(a0) * r * 1.13, Math.sin(a0) * r * 1.13, Math.cos(a1) * r, Math.sin(a1) * r);
    }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 1; i < 7; i++) { const a = Math.PI * (1.08 + i / 7 * .84); c.moveTo(0, r * .3); c.lineTo(Math.cos(a) * r * .96, Math.sin(a) * r * .96); }
    c.stroke();
    c.restore();
  }
  return {
    size: place,
    down(x, y) { for (let n = 0; n < 6; n++) bubble(x, y); env.sfx('pop', Math.random()); touch(x, y); px = x; py = y; },
    move(x, y) {
      if (px != null) {
        acc += Math.hypot(x - px, y - py);
        while (acc > 26) { acc -= 26; bubble(x, y); env.sfx('pop', Math.random()); }
      }
      px = x; py = y;
      touch(x, y);
    },
    up() {}, leave() { px = py = null; },
    frame(c, dt, now) {
      const t = now / 1000, s = dt / 1000;
      for (const k of clams) {
        k.open = lerp(k.open, now < k.until ? 1 : 0, 1 - Math.exp(-dt / 260));
        const [light, dark] = shells[k.i], o = k.open, bob = Math.sin(t * 1.3 + k.i * 2) * 2.5;
        c.save(); c.translate(k.x, k.y + bob);
        if (k.ring) {
          k.ring += dt / 1300;
          if (k.ring >= 1) k.ring = 0;
          else { c.strokeStyle = 'rgba(230,255,250,' + .7 * (1 - k.ring) + ')'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 0, k.r * (1 + k.ring * 1.8), k.r * (.45 + k.ring * .8), 0, 0, TAU); c.stroke(); }
        }
        const glow = c.createRadialGradient(0, -k.r * .1, 2, 0, -k.r * .1, k.r * (1.3 + o));
        glow.addColorStop(0, 'rgba(255,250,225,' + (.14 + .5 * o) + ')'); glow.addColorStop(1, 'rgba(255,250,225,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(0, -k.r * .1, k.r * (1.3 + o), 0, TAU); c.fill();
        c.save(); c.scale(1, -1); fan(c, k.r, .3, dark, dark, .92); c.restore();
        if (o > .05) { c.fillStyle = 'rgba(255,253,240,' + o + ')'; c.beginPath(); c.arc(0, -k.r * .12 * o, k.r * .2, 0, TAU); c.fill(); }
        c.translate(0, -k.r * .12 * o);
        fan(c, k.r, lerp(.34, .98, o), light, dark, .95);
        c.restore();
      }
      c.lineWidth = 1.2;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.life += s; b.y -= b.v * s; b.x += Math.sin(t * 2.2 + b.ph) * 14 * s;
        if (b.y < -20 || b.life > 7) { bubbles.splice(i, 1); continue; }
        const a = Math.min(1, b.life * 6) * .75;
        c.fillStyle = 'rgba(200,245,240,' + a * .14 + ')'; c.strokeStyle = 'rgba(232,255,250,' + a + ')';
        c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.arc(b.x, b.y, b.r * .62, Math.PI * 1.1, Math.PI * 1.55); c.stroke();
      }
    }
  };
}

// 4 우산 골목 — 포인터는 우산이다. 우산 아래는 비가 그치고, 닿는 빗방울마다 소리가 난다.
function rainToy(env) {
  const fresh = any => ({ x: rand(-40, env.w + 180), y: any ? rand(0, env.h) : rand(-240, -30), v: rand(950, 1450), len: rand(16, 38), a: rand(.26, .6) });
  const drops = Array.from({ length: env.lite ? 70 : 150 }, () => fresh(true)), splashes = [];
  const goals = [14, 34, 58];
  let ux = env.w * .72, uy = env.h * .46, tx = ux, ty = uy, lean = 0, active = 0, hits = 0, lit = 0;
  const R = () => clamp(env.w * .058, 46, 76);
  const park = () => { tx = env.w * (env.w > env.h * 1.15 ? .72 : .5); ty = env.h * .46; };
  return {
    size: park,
    down(x, y) { this.move(x, y); },
    move(x, y) { tx = x; ty = y - (env.touch ? 78 : 12); active = performance.now(); },
    up() {}, leave() {},
    frame(c, dt, now) {
      const s = dt / 1000, r = R(), t = now / 1000, live = now - active < 2600;
      if (now - active > 4500) { park(); ty += Math.sin(t * 1.1) * 6; }
      const k = 1 - Math.exp(-dt / 90), ox = ux;
      ux = lerp(ux, tx, k); uy = lerp(uy, ty, k);
      lean = lerp(lean, clamp((ux - ox) / Math.max(1, dt) * .5, -.35, .35), .12);
      c.lineCap = 'round'; c.lineWidth = 1.3;
      for (const d of drops) {
        d.y += d.v * s; d.x -= d.v * s * .16;
        const dx = d.x - ux, dy = d.y - uy;
        if (dy < 0 && dx * dx + dy * dy / .52 < r * r) {
          // 우산 지붕에 닿았다: 튀고, 소리 나고, 세어진다.
          for (let n = 0; n < 2; n++) splashes.push({ x: d.x, y: d.y, vx: (dx / r) * rand(90, 190) + rand(-30, 30), vy: -rand(60, 150), life: 0 });
          env.sfx('tick', Math.random());
          if (live && lit < 3 && ++hits >= goals[lit]) { lit++; env.light(); }
          Object.assign(d, fresh());
          continue;
        }
        if ((dy >= 0 && dy < r * 2.4 && Math.abs(dx) < r * .9) || d.y > env.h + 40) { Object.assign(d, fresh()); continue; }
        c.strokeStyle = 'rgba(210,216,244,' + d.a + ')';
        c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x + d.len * .16, d.y - d.len); c.stroke();
      }
      c.fillStyle = 'rgba(226,232,250,.8)';
      for (let i = splashes.length - 1; i >= 0; i--) {
        const p = splashes[i];
        p.life += s; p.vy += 620 * s; p.x += p.vx * s; p.y += p.vy * s;
        if (p.life > .4) { splashes.splice(i, 1); continue; }
        c.beginPath(); c.arc(p.x, p.y, 1.5, 0, TAU); c.fill();
      }
      // 노란 우산
      c.save(); c.translate(ux, uy); c.rotate(lean);
      c.strokeStyle = '#6d4520'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(0, -r * .1); c.lineTo(0, r * 1.05); c.arc(-r * .14, r * 1.05, r * .14, 0, Math.PI * .95); c.stroke();
      const g = c.createRadialGradient(-r * .3, -r * .62, r * .1, 0, -r * .2, r * 1.1);
      g.addColorStop(0, '#ffd870'); g.addColorStop(1, '#e9a521');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(-r, 0);
      c.bezierCurveTo(-r, -r * .92, r, -r * .92, r, 0);
      for (let i = 0; i < 6; i++) { const x1 = r - (i + 1) * r / 3, xm = r - (i + .5) * r / 3; c.quadraticCurveTo(xm, -r * .17, x1, 0); }
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(160,104,20,.75)'; c.lineWidth = 1.3;
      c.beginPath();
      for (let i = 1; i < 6; i++) { const x = -r + i * r / 3; c.moveTo(0, -r * .69); c.quadraticCurveTo(x * .62, -r * .56, x, 0); }
      c.stroke();
      c.fillStyle = '#6d4520'; c.fillRect(-1.6, -r * .8, 3.2, r * .13);
      c.restore();
    }
  };
}

// 5 서리꽃 호수 — 끌면 스케이트 자국이 남고, 긴 호를 그리면 서리꽃이 핀다. 지나간 자리 위 하늘에 오로라가 열린다.
function snowToy(env) {
  const marks = [], flowers = [], sparks = [], cols = new Float32Array(48);
  let cur = null;
  const need = () => Math.max(170, Math.min(env.w, env.h * 1.3) * .3);
  function end() {
    if (!cur) return;
    cur.done = performance.now();
    if (cur.len >= need() && Math.abs(cur.turn) > .7) {
      const e = cur.pts[cur.pts.length - 1];
      flowers.push({ x: e[0], y: e[1], t: 0, r: rand(26, 40), a: rand(0, 1) });
      env.sfx('frost');
      env.light();
    }
    cur = null;
  }
  return {
    down(x, y) { cur = { pts: [[x, y]], len: 0, turn: 0, done: 0 }; marks.push(cur); env.sfx('ice'); },
    move(x, y, pressed) {
      if (!cur || !pressed) return;
      const p = cur.pts, l = p[p.length - 1], d = Math.hypot(x - l[0], y - l[1]);
      if (d < 4) return;
      if (p.length > 1) {
        const q = p[p.length - 2];
        let da = Math.atan2(y - l[1], x - l[0]) - Math.atan2(l[1] - q[1], l[0] - q[0]);
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 1.2) cur.turn += da;
      }
      cur.len += d; p.push([x, y]);
      const col = clamp(Math.floor(x / env.w * 48), 0, 47);
      for (let k = -6; k <= 6; k++) if (cols[col + k] != null) cols[col + k] = Math.min(1, cols[col + k] + d / 150 * Math.exp(-k * k / 9));
      if (sparks.length < 60) sparks.push({ x, y, vx: rand(-40, 40), vy: rand(-70, -10), life: 0 });
      if (p.length % 18 === 0) env.sfx('ice');
    },
    up: end, leave: end,
    frame(c, dt, now) {
      const t = now / 1000, s = dt / 1000, cw = env.w / 48;
      // 오로라: 얼음을 지친 자리 위의 하늘이 밝아진다.
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 48; i++) {
        cols[i] *= Math.exp(-dt / 5200);
        const e = cols[i];
        if (e < .02) continue;
        const top = env.h * (.05 + .03 * Math.sin(i * .5 + t * .7)), tall = env.h * (.2 + .26 * e) * (1 + .12 * Math.sin(i * .9 - t * 1.1));
        const g = c.createLinearGradient(0, top, 0, top + tall);
        g.addColorStop(0, 'rgba(110,255,205,0)'); g.addColorStop(.25, 'rgba(110,255,205,' + .17 * e + ')');
        g.addColorStop(.6, 'rgba(120,150,255,' + .1 * e + ')'); g.addColorStop(1, 'rgba(160,110,255,0)');
        // 기둥 셋 너비로 겹쳐 칠해 경계가 보이지 않게 한다.
        c.fillStyle = g; c.fillRect((i - 1) * cw, top, cw * 3, tall);
      }
      c.globalCompositeOperation = 'source-over';
      c.lineCap = c.lineJoin = 'round';
      c.shadowColor = 'rgba(160,236,255,.9)'; c.shadowBlur = 9;
      for (let i = marks.length - 1; i >= 0; i--) {
        const m = marks[i], age = m.done ? (now - m.done) / 7000 : 0;
        if (age >= 1) { marks.splice(i, 1); continue; }
        const p = m.pts;
        if (p.length < 2) continue;
        c.strokeStyle = 'rgba(236,252,255,' + .9 * (1 - age * age) + ')'; c.lineWidth = 2.1;
        c.beginPath(); c.moveTo(p[0][0], p[0][1]);
        for (let k = 1; k < p.length - 1; k++) c.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2);
        c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
        c.stroke();
      }
      for (let i = flowers.length - 1; i >= 0; i--) {
        const f = flowers[i];
        f.t += s;
        if (f.t > 10) { flowers.splice(i, 1); continue; }
        const grow = clamp(f.t / 1.2), R = f.r * (1 - Math.pow(1 - grow, 3)), a = f.t > 8 ? (10 - f.t) / 2 : 1;
        c.strokeStyle = 'rgba(244,253,255,' + a + ')'; c.lineWidth = 1.6;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = f.a + k / 6 * TAU, ex = f.x + Math.cos(ang) * R, ey = f.y + Math.sin(ang) * R;
          c.moveTo(f.x, f.y); c.lineTo(ex, ey);
          for (const [part, len] of [[.45, .36], [.72, .22]]) for (const side of [-1, 1]) {
            const bx = f.x + Math.cos(ang) * R * part, by = f.y + Math.sin(ang) * R * part, b = ang + side * 1.05;
            c.moveTo(bx, by); c.lineTo(bx + Math.cos(b) * R * len, by + Math.sin(b) * R * len);
          }
        }
        c.stroke();
      }
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(240,252,255,.85)';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += s; p.vy += 160 * s; p.x += p.vx * s; p.y += p.vy * s;
        if (p.life > .5) { sparks.splice(i, 1); continue; }
        c.fillRect(p.x, p.y, 1.6, 1.6);
      }
    }
  };
}

export const toys = [inkToy, oilToy, reefToy, rainToy, snowToy];
