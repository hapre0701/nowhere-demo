// 첫 장면 '빈 종이'. 종이를 누르면 먹 한 방울이 떨어지고, 번진 자리로 표지 그림이 드러난다.
import { $, clamp, easeOut, rand, reduced, memo } from './kit.js';
import { sound } from './sound.js?v=0100';
import { openFilm } from './ui.js?v=0100';

const TAU = Math.PI * 2, INK = '13,42,45';

export function initGate(done) {
  const root = document.documentElement, gate = $('gate');
  if (!root.classList.contains('gated')) { done(false); return; }
  const canvas = $('blot'), c = canvas.getContext('2d');
  const inert = [$('header'), document.querySelector('main'), document.querySelector('footer')];
  const quietFirst = sound.wish === false;
  let w = 0, h = 0, scale = 1, grain = null, leaving = false;

  // 다시 온 사람에게는 다른 인사를, 소리를 꺼 둔 사람에게는 조용한 입장을 먼저 권한다.
  if (memo.get('seen', false)) $('gateLine').innerHTML = '다시 오셨네요.<br>걸어온 길은 <span class="nb">아직 마르지 않았어요.</span>';
  if (quietFirst) {
    $('gateSound').textContent = '지난번처럼 소리 없이 열립니다.';
    $('enterOther').textContent = '음악과 함께 들어가기';
  }
  for (const el of inert) el.inert = true;

  function texture() {
    const t = document.createElement('canvas');
    t.width = t.height = 128;
    const x = t.getContext('2d');
    for (let i = 0; i < 900; i++) {
      x.fillStyle = Math.random() > .5 ? 'rgba(120,96,52,.05)' : 'rgba(255,255,255,.07)';
      x.fillRect(Math.random() * 128, Math.random() * 128, rand(1, 2.4), rand(1, 2.4));
    }
    return c.createPattern(t, 'repeat');
  }
  function paper() {
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#f7efd9'; c.fillRect(0, 0, w, h);
    if (grain) { c.fillStyle = grain; c.fillRect(0, 0, w, h); }
    const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .62);
    g.addColorStop(0, 'rgba(158,129,77,0)'); g.addColorStop(1, 'rgba(158,129,77,.2)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  function size() {
    scale = innerWidth > 1100 ? .5 : .66;
    w = canvas.width = Math.round(innerWidth * scale);
    h = canvas.height = Math.round(innerHeight * scale);
    grain = grain || texture();
    if (!leaving) paper();
  }
  size();
  root.classList.add('inked');
  addEventListener('resize', size);

  const lobes = Array.from({ length: 30 }, (_, i) => ({ a: i / 30 * TAU + rand(-.12, .12), k: rand(.78, 1.14), s: rand(.26, .5), w: rand(0, TAU) }));
  // 가장자리가 울퉁불퉁한 먹 얼룩 하나를 그린다.
  function blot(x, y, r, color, t) {
    const paint = (px, py, pr, hard) => {
      if (pr < .5) return;
      const g = c.createRadialGradient(px, py, pr * hard, px, py, pr);
      g.addColorStop(0, 'rgba(' + color + ',1)'); g.addColorStop(1, 'rgba(' + color + ',0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
    };
    paint(x, y, r, .78);
    for (const l of lobes) {
      const k = l.k + Math.sin(t * 1.7 + l.w) * .03;
      paint(x + Math.cos(l.a) * r * k * .74, y + Math.sin(l.a) * r * k * .74, r * l.s, .45);
    }
  }
  function close(sounded) {
    removeEventListener('resize', size);
    root.classList.remove('gated', 'inked', 'gate-leave');
    for (const el of inert) el.inert = false;
    try { sessionStorage.setItem('nowhere.entered', '1'); } catch {}
    memo.set('seen', true);
    done(sounded);
  }
  function enter(withSound, cx, cy, jump) {
    if (leaving) return;
    leaving = true;
    if (withSound != null) sound.enable(withSound);
    sound.play('drop', .35);
    root.classList.add('gate-leave');
    if (jump || reduced.matches) {
      gate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease' }).onfinish = () => close(!!withSound);
      return;
    }
    const x = (cx || innerWidth / 2) * scale, y = (cy || innerHeight * .56) * scale;
    const far = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y)) * 1.3;
    const t0 = performance.now(), total = 1750;
    setTimeout(() => sound.play('ink'), 140);
    (function frame(now) {
      const u = clamp((now - t0) / total), t = now / 1000;
      paper();
      // 방울이 닿고(짧게), 먹이 번지고, 번진 속이 그림으로 비워진다.
      const dot = clamp((now - t0) / 150);
      const spread = easeOut(clamp((now - t0 - 110) / (total - 110)));
      const r = 9 * scale * dot + far * spread;
      c.globalAlpha = Math.pow(1 - u, 1.25) * .94 + .02;
      blot(x, y, r, INK, t);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'destination-out';
      blot(x, y, Math.max(0, r * (.97 - .55 * Math.pow(1 - spread, 2.2)) - 5 * scale), '0,0,0', t + 3);
      if (u > .8) { c.fillStyle = 'rgba(0,0,0,' + (u - .8) / .2 + ')'; c.fillRect(0, 0, w, h); }
      c.globalCompositeOperation = 'source-over';
      if (u < 1) requestAnimationFrame(frame);
      else close(!!withSound);
    })(t0);
  }

  // 종이 어디를 눌러도 들어간다. 소리는 누르거나 키를 눌렀을 때만 켤 수 있다.
  gate.addEventListener('click', e => {
    if (e.target.closest('#gateDemo, #gateFilm')) return;
    const other = !!e.target.closest('#enterOther');
    const withSound = quietFirst ? other : !other;
    const keyboard = e.detail === 0;
    enter(withSound, keyboard ? 0 : e.clientX, keyboard ? 0 : e.clientY);
  });
  $('gateDemo').addEventListener('click', () => enter(null, 0, 0, true));
  $('gateFilm').addEventListener('click', () => {
    if (leaving) return;
    leaving = true;
    close(false);
    document.querySelector('#top [data-film]').focus({ preventScroll: true });
    openFilm(true);
  });
  gate.addEventListener('wheel', e => { if (e.deltaY > 4) enter(null); }, { passive: true });
  let startY = null;
  gate.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
  gate.addEventListener('touchmove', e => {
    if (startY != null && startY - e.touches[0].clientY > 46) enter(null, e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  addEventListener('keydown', function key(e) {
    if (leaving) { removeEventListener('keydown', key); return; }
    if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.target.closest('button,a')) {
      e.preventDefault();
      enter(quietFirst ? false : true);
    } else if (e.key === 'Escape') enter(null, 0, 0, true);
  });
  // 창 자체에 초점을 둔다(첫 화면에 테두리가 뜨지 않게). Tab을 누르면 단추로 넘어간다.
  gate.tabIndex = -1;
  gate.focus({ preventScroll: true });
}
