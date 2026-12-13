// '큰 나무' 장면. 걸음(스크롤)에 따라 나무가 먹빛 → 별빛 → 빗빛 → 서릿빛으로 물든다.
// 잎 하나를 고르면 게임의 세 박자대로 건너간다: 어두워지고, 나무가 빛나고, 세계가 바뀐다.
import { $, clamp, two, reduced, lite, progress, ticker, emit } from './kit.js';
import { chapters } from './data.js';
import { sound } from './sound.js';

// 프레임 0~29: 여운골 → 별바람 언덕(게임 촬영), 30~55: 우산 골목 → 서리꽃 호수(트레일러 장면)
const N = 56, A = 30, CUT = [.5, .57];
// 진행률별 나무의 빛: 세계 번호와 이름
const TINTS = [[0, .27], [1, .535], [3, .8], [4, 1.01]];

export function initTree(cross) {
  const sec = $('tree'), stage = $('grove'), cv = $('rings'), c = cv.getContext('2d'), time = $('time'), leaves = $('leaves');
  const walks = document.documentElement.classList.contains('walks');
  const dir = lite() ? 's' : 'l';
  if (dir === 's') { cv.width = 640; cv.height = 360; }
  const imgs = new Array(N);
  let started = false, drawn = -1, s = 0, tint = -1, busy = false, near = false, held = null;

  function load(i) {
    if (!imgs[i]) {
      const im = new Image();
      im.decoding = 'async';
      im.src = 'media/tree/' + dir + '/' + two(i) + '.webp';
      im.onload = () => { im.ok = true; drawn = -1; if (!loop.on) draw(); };
      imgs[i] = im;
    }
    return imgs[i];
  }
  function loadAll() {
    if (started) return;
    started = true;
    let i = 0;
    const next = () => {
      if (i >= N) return;
      const im = load(i++);
      if (im.ok) next();
      else { im.addEventListener('load', next, { once: true }); im.addEventListener('error', next, { once: true }); }
    };
    for (let k = 0; k < 4; k++) next();
  }
  const best = i => { for (let k = i; k >= 0; k--) if (imgs[k] && imgs[k].ok) return imgs[k]; return null; };
  function draw() {
    const pos = held != null ? held : s < CUT[0] ? s / CUT[0] * (A - 1) : s < CUT[1] ? A - 1 + (s - CUT[0]) / (CUT[1] - CUT[0]) : A + (s - CUT[1]) / (1 - CUT[1]) * (N - 1 - A);
    const blend = held == null && pos > A - 1 && pos < A ? pos - (A - 1) : 0;
    const key = blend ? Math.round(pos * 24) : Math.round(pos) * 24;
    if (key === drawn) return;
    const frame = best(blend ? A - 1 : Math.round(pos));
    if (!frame) return;
    drawn = key;
    c.globalAlpha = 1;
    c.drawImage(frame, 0, 0, cv.width, cv.height);
    const over = blend && imgs[A] && imgs[A].ok ? imgs[A] : null;
    if (over) { c.globalAlpha = blend; c.drawImage(over, 0, 0, cv.width, cv.height); c.globalAlpha = 1; }
    cv.classList.add('on');
  }
  function setTint() {
    const next = TINTS.find(t => s < t[1])[0];
    time.value = Math.round(s * 1000);
    time.style.setProperty('--at', s * 100 + '%');
    if (next === tint) return;
    tint = next;
    time.setAttribute('aria-valuetext', chapters[tint].tint + ', ' + chapters[tint].title);
    stage.style.setProperty('--tint', chapters[tint].leaf);
    emit('tint', tint);
  }
  // 무대가 화면에 붙어 있는 동안의 진행률에서 앞뒤 여백을 뺀 값
  const read = () => { s = clamp((progress(sec) - .04) / .82); };
  const loop = ticker(() => { if (busy) return; read(); setTint(); draw(); });

  if (walks) {
    // 손잡이를 움직이면 그 자리로 걸어간다.
    time.addEventListener('input', () => {
      const span = sec.offsetHeight - innerHeight;
      scrollTo({ top: sec.offsetTop + span * (.04 + time.value / 1000 * .82), behavior: 'instant' });
    });
  } else {
    // 움직임을 줄인 환경: 스크롤과 묶지 않고 손잡이로만 물들인다.
    time.addEventListener('input', () => { loadAll(); s = time.value / 1000; setTint(); draw(); });
    setTint();
  }
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) loadAll();
    loop.set(near && walks && !document.hidden);
  }, { rootMargin: '120% 0px' }).observe(sec);
  document.addEventListener('visibilitychange', () => loop.set(near && walks && !document.hidden));

  chapters.forEach((ch, i) => {
    const b = document.createElement('button');
    b.style.setProperty('--leaf', ch.leaf);
    b.innerHTML = '<svg aria-hidden="true"><use href="#leaf"/></svg><span>' + ch.title + '</span>';
    b.setAttribute('aria-label', ch.to + ' 건너가기');
    b.addEventListener('click', () => go(i));
    b.addEventListener('keydown', e => {
      const n = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key];
      if (n == null) return;
      e.preventDefault();
      leaves.children[(n + 5) % 5].focus();
    });
    leaves.append(b);
  });

  const wait = ms => new Promise(r => setTimeout(r, ms));
  // 세계별 나무가 가장 잘 보이는 프레임(유리정원의 나무는 촬영본이 없어 빛만 바뀐다).
  const POSE = [0, 29, null, 30, 55];
  async function go(i) {
    if (busy) return;
    busy = true;
    const ch = chapters[i];
    if (reduced.matches) { await cross(i); busy = false; return; }
    stage.style.setProperty('--glow', ch.leaf);
    stage.classList.add('crossing');                 // 하나, 어두워진다
    sound.play('hush');
    await wait(460);
    if (POSE[i] != null) { load(POSE[i]); held = POSE[i]; drawn = -1; draw(); }
    stage.classList.add('glowing');                  // 둘, 나무가 빛난다
    sound.play('chime');
    await wait(860);
    await cross(i, () => {                           // 셋, 세계가 바뀐다
      stage.classList.remove('crossing', 'glowing');
      held = null; drawn = -1;
    });
    busy = false;
  }

  return {
    go,
    stops() {
      const top = sec.offsetTop, span = sec.offsetHeight - innerHeight;
      return walks ? [top, top + span * (.04 + .82 * .4), top + span * (.04 + .82 * .585), top + span] : [top];
    }
  };
}
