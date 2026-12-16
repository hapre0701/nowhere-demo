// '걷기' 장면. 스크롤(또는 방향키)만큼 작은 여울이 빈 종이 위를 걷고, 걸은 자리에 점과 선이 남아 풍경이 된다.
import { $, clamp, lerp, mod, rand, reduced, progress, ticker } from './kit.js';
import { sound } from './sound.js?v=0100';

const NS = 'http://www.w3.org/2000/svg';
// 길의 모양(무대의 0~1 좌표). 가로 화면은 능선을 넘어 아래로, 세로 화면은 굽이굽이 내려간다.
const WIDE = [[-.04, .745], [.08, .74], [.2, .705], [.3, .665], [.38, .7], [.47, .745], [.56, .72], [.66, .625], [.74, .57], [.81, .61], [.87, .72], [.9, .88], [.91, 1.09]];
const TALL = [[-.08, .615], [.22, .6], [.5, .615], [.8, .59], [.95, .64], [.82, .705], [.52, .72], [.22, .705], [.06, .765], [.2, .835], [.5, .85], [.74, .9], [.79, 1.09]];
const HILLS = {
  wide: [
    { fill: 'url(#mist)', at: [.46, .7], pts: [[.24, .7], [.33, .52], [.4, .58], [.5, .4], [.58, .5], [.66, .44], [.76, .62], [.84, .7]] },
    { fill: 'url(#mist2)', at: [.58, .8], pts: [[.5, .74], [.6, .55], [.66, .61], [.74, .47], [.81, .58], [.9, .56], [.98, .74]] }
  ],
  tall: [
    { fill: 'url(#mist)', at: [.46, .7], pts: [[-.05, .6], [.14, .47], [.3, .53], [.5, .42], [.68, .52], [.84, .46], [1.05, .6]] },
    { fill: 'url(#mist2)', at: [.58, .8], pts: [[.3, .6], [.48, .5], [.62, .55], [.78, .47], [.92, .55], [1.05, .6]] }
  ]
};

function spline(p) {
  let d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
      (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
  }
  return d;
}

export function initStory() {
  const sec = $('story'), stage = $('walk'), svg = $('road'), line = $('line'), bleed = $('bleed');
  const steps = $('steps'), hills = $('hills'), you = $('yeoul'), hint = $('walkHint');
  const beats = [...stage.querySelectorAll('.beat')];
  if (!document.documentElement.classList.contains('walks')) return { stops: () => [] };

  let W = 0, H = 0, L = 1, size = 100, stride = 40, dots = [], washes = [];
  let want = 0, shown = 0, speed = 0, face = 0, faceWant = 0, faceClock = 0, idle = 0, seen = 0, bounce = 0, near = false, beat = -1, p = 0;

  function build() {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    const tall = W / H < .9;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const d = spline((tall ? TALL : WIDE).map(([x, y]) => [x * W, y * H]));
    line.setAttribute('d', d); bleed.setAttribute('d', d);
    L = line.getTotalLength();
    line.style.strokeDasharray = bleed.style.strokeDasharray = L + ' ' + L;
    size = you.offsetWidth || 100;
    stride = size * .37;
    steps.textContent = ''; dots = [];
    for (let s = stride; s < L; s += stride) {
      const pt = line.getPointAtLength(s), c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', (pt.x + rand(-1.5, 1.5)).toFixed(1)); c.setAttribute('cy', (pt.y + rand(0, 1.6)).toFixed(1)); c.setAttribute('r', rand(2, 3.6).toFixed(1));
      steps.append(c); dots.push(c);
    }
    hills.textContent = ''; washes = [];
    for (const hill of HILLS[tall ? 'tall' : 'wide']) {
      const pts = hill.pts.map(([x, y]) => [x * W, y * H]), base = Math.max(...pts.map(q => q[1]));
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', spline(pts) + 'L' + pts[pts.length - 1][0] + ' ' + base + 'L' + pts[0][0] + ' ' + base + 'Z');
      path.setAttribute('fill', hill.fill);
      path.style.opacity = 0;
      hills.append(path); washes.push({ el: path, at: hill.at, now: 0 });
    }
    // 붉은 해와 새 세 마리
    const sun = document.createElementNS(NS, 'circle'), sx = tall ? .8 : .83, sy = tall ? .39 : .3;
    sun.setAttribute('cx', sx * W); sun.setAttribute('cy', sy * H); sun.setAttribute('r', Math.min(W, H) * (tall ? .05 : .042)); sun.setAttribute('fill', '#b8452c');
    sun.style.opacity = 0; hills.append(sun); washes.push({ el: sun, at: [.7, .88], now: 0, max: .8 });
    const birds = document.createElementNS(NS, 'path'), u = Math.min(W, H) * .012, bx = (tall ? .3 : .57) * W, by = (tall ? .4 : .27) * H;
    birds.setAttribute('d', [[0, 0, 1], [3.4, -1.6, .8], [6.2, .9, .65]].map(([x, y, k]) => 'M' + (bx + (x - k) * u) + ' ' + (by + (y - .5 * k) * u) + 'q' + .5 * k * u + ' ' + .1 * u + ' ' + k * u + ' ' + .5 * k * u + 'q' + .5 * k * u + ' ' + -.4 * k * u + ' ' + k * u + ' ' + -.5 * k * u).join(''));
    birds.setAttribute('fill', 'none'); birds.setAttribute('stroke', '#173a3c'); birds.setAttribute('stroke-width', '1.6'); birds.setAttribute('stroke-linecap', 'round');
    birds.style.opacity = 0; hills.append(birds); washes.push({ el: birds, at: [.8, .93], now: 0, max: .8 });
    seen = -1;
    read(); shown = want; paint(0, true);
  }

  function read() {
    p = progress(sec);
    want = L * clamp((p - .03) / .94);
  }
  function paint(dt, force) {
    const diff = want - shown, move = diff * (1 - Math.exp(-dt / 130));
    const moving = Math.abs(diff) > .7;
    shown += moving ? move : diff;
    speed = lerp(speed, dt ? Math.abs(move) / dt : 0, .25);

    // 글과 풍경은 스크롤 위치만으로 정해지므로 매번 가볍게 맞춘다.
    const next = p < .3 ? 0 : p < .64 ? 1 : 2;
    if (next !== beat) { beat = next; beats.forEach((b, i) => b.classList.toggle('on', i === beat)); }
    hint.classList.toggle('on', p < .04 && near);
    for (const w of washes) {
      const o = clamp((p - w.at[0]) / (w.at[1] - w.at[0])) * (w.max || 1);
      if (Math.abs(o - w.now) > .01) { w.now = o; w.el.style.opacity = o.toFixed(2); }
    }
    const at = clamp(shown, 0, L), pt = line.getPointAtLength(at), ahead = line.getPointAtLength(Math.min(L, at + 3));
    const heading = (ahead.x - pt.x) * (diff >= 0 ? 1 : -1) >= 0 ? 1 : -1;
    // 걷는 동안은 가는 쪽을, 멈추면 천천히 앞을 본다. 오래 가만히 있으면 존다.
    if (moving) { idle = 0; faceWant = heading > 0 ? 4 : 20; you.classList.remove('doze'); }
    else { idle += dt; if (idle > 520) faceWant = 0; if (idle > 9000 && near) you.classList.add('doze'); }
    if (!moving && !bounce && !force && speed < .003 && face === faceWant) return;

    const amp = clamp(speed / .22), swing = Math.abs(Math.sin(Math.PI * at / stride));
    let lift = swing * size * .16 * amp;
    if (bounce) { bounce = Math.max(0, bounce - dt / 460); lift += Math.sin(Math.PI * (1 - bounce)) * size * .32; }
    const land = (1 - swing) * amp, shrink = 1 - .12 * at / L;
    you.style.transform = 'translate(' + (pt.x - size / 2).toFixed(1) + 'px,' + (pt.y - size * .9 - lift).toFixed(1) + 'px) rotate(' + (heading * 4 * amp).toFixed(2) + 'deg) scale(' + (shrink * (1 + .05 * land)).toFixed(3) + ',' + (shrink * (1 - .07 * land)).toFixed(3) + ')';

    // 회전 도감 24방향을 그대로 써서 한 칸씩 돌아선다.
    faceClock += dt;
    if (face !== faceWant && faceClock > 42) {
      faceClock = 0;
      face = mod(face + (mod(faceWant - face, 24) <= 12 ? 1 : -1), 24);
      you.style.backgroundPosition = (face % 6) * 20 + '% ' + Math.floor(face / 6) * 100 / 3 + '%';
    }

    const off = (L - at).toFixed(1);
    line.style.strokeDashoffset = bleed.style.strokeDashoffset = off;
    const count = Math.floor(at / stride);
    if (count !== seen) {
      dots.forEach((dot, i) => dot.classList.toggle('on', i < count));
      if (count > seen && seen >= 0 && moving) sound.play('step');
      seen = count;
    }
  }

  const loop = ticker(dt => { read(); paint(dt); });
  you.addEventListener('click', () => {
    bounce = 1; idle = 0; faceWant = 0;
    you.classList.remove('doze');
    sound.play('drop', .8);
  });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; loop.set(near && !document.hidden); }, { rootMargin: '10% 0px' }).observe(sec);
  document.addEventListener('visibilitychange', () => loop.set(near && !document.hidden));
  new ResizeObserver(build).observe(stage);
  build();

  // 방향키로 한 걸음씩 옮겨 갈 자리(문서 좌표)
  return {
    stops() {
      const top = sec.offsetTop, span = sec.offsetHeight - innerHeight;
      return [top, top + span * .46, top + span * .82];
    }
  };
}
