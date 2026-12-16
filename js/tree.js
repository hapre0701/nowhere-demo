// '큰 나무' 장면. 다섯 세계의 큰 나무를 게임 안에서 같은 자리, 같은 렌즈로 찍어 겹쳐 두었다.
// 걸음(스크롤)을 옮기면 다음 세계가 나무 줄기에서부터 번져 나오고, 서 있는 동안에도 나무는 바람에 흔들린다.
// 잎 하나를 고르면 게임의 세 박자대로 건너간다: 어두워지고, 나무가 빛나고, 세계가 바뀐다.
import { $, clamp, smooth, reduced, small, progress, ticker, emit } from './kit.js';
import { chapters } from './data.js';
import { sound } from './sound.js?v=0100';

const N = chapters.length;
// 한 세계에서 다음 세계까지의 걸음 중, 앞뒤로 머무는 몫. 가운데에서만 번진다.
const HOLD = .27;
// 번짐이 시작되는 자리(나무 줄기). 가로 영상과 세로 영상에서 줄기의 자리가 조금 다르다. 영상 안에서의 자리다.
const HEARTS = { '': [.6, .6], '-p': [.58, .72] };
// 영상의 가로세로 비와, 무대를 채우며 잘릴 때 붙잡는 자리(walk.css의 object-position과 같은 값)
const FITS = { '': [16 / 9, .62, .5], '-p': [506 / 900, .5, .8] };
// 세로로 찍은 나무를 쓰는 화면: 키가 큰 화면, 그리고 글이 위로 올라가는 좁은 세로 화면
const TALL = '(max-aspect-ratio: 4/5), (max-width: 850px) and (orientation: portrait)';

export function initTree(cross) {
  const sec = $('tree'), stage = $('grove'), box = $('rings'), time = $('time'), leaves = $('leaves');
  const walks = document.documentElement.classList.contains('walks');
  const tall = matchMedia(TALL);
  const saver = !!(navigator.connection && navigator.connection.saveData);
  // 키 큰 화면에는 세로로 찍은 영상, 낮고 좁은 화면(눕힌 휴대폰)이나 데이터 절약 중에는 가벼운 영상을 쓴다.
  const shape = () => tall.matches ? '-p' : '';
  const weight = () => tall.matches ? '-p' : saver || (small.matches && innerHeight <= 540) ? '-s' : '';
  // 영상은 무대를 꽉 채우며 잘려 보인다. 그 잘림까지 셈해서 줄기가 화면의 어디에 섰는지 구한다.
  const heart = () => {
    const p = shape(), [hx, hy] = HEARTS[p], [ratio, px, py] = FITS[p];
    const k = stage.clientWidth / stage.clientHeight / ratio;
    return k > 1 ? [hx, (hy - py * (1 - 1 / k)) * k] : [(hx - px * (1 - k)) / k, hy];
  };
  const clips = chapters.map(ch => {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true;
    v.preload = 'none';
    v.disablePictureInPicture = true;
    v.tabIndex = -1;
    for (const name of ['muted', 'playsinline', 'aria-hidden']) v.setAttribute(name, name === 'aria-hidden' ? 'true' : '');
    box.append(v);
    return { v, id: ch.id, src: '', r: -1, want: false, retry: 0 };
  });
  let s = 0, tint = -1, busy = false, near = false, seen = false, dressed = false, held = null;

  // 화면 가까이 오면 그림(첫 장)을 걸고, 필요한 세계의 영상만 받아 온다.
  function dress() {
    dressed = true;
    for (const c of clips) c.v.poster = 'media/tree/' + c.id + shape() + '.webp';
  }
  function ensure(i) {
    const c = clips[i];
    if (!c || !walks || !dressed) return;
    const src = 'media/tree/' + c.id + weight() + '.mp4';
    if (c.src === src) return;
    c.src = src;
    c.v.preload = 'auto';
    c.v.src = src;
  }
  function run(c, on) {
    on = on && !!c.src;
    if (c.want === on || (on && performance.now() < c.retry)) return;
    c.want = on;
    // 자동 재생이 막히면 첫 장이 그대로 보이고, 잠시 뒤나 첫 손길에 다시 틀어 본다.
    if (on) c.v.play().catch(() => { c.want = false; c.retry = performance.now() + 2000; });
    else c.v.pause();
  }
  // 한 겹을 r(0~1)만큼 드러낸다. 0은 숨김, 1은 전부, 그 사이는 줄기에서부터 번진 원.
  function show(c, r) {
    r = r < .002 ? 0 : r > .998 ? 1 : Math.round(r * 500) / 500;
    if (c.r === r) return;
    c.r = r;
    const st = c.v.style;
    st.visibility = r ? 'visible' : 'hidden';
    if (!walks) { st.opacity = r; return; }
    if (r === 0 || r === 1) { st.maskImage = st.webkitMaskImage = ''; return; }
    const [fx, fy] = heart(), w = stage.clientWidth, h = stage.clientHeight, x = fx * w, y = fy * h;
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    const edge = r * (far * 1.5 + 60), core = edge * .58 - 40;
    st.maskImage = st.webkitMaskImage = 'radial-gradient(circle at ' + (fx * 100).toFixed(1) + '% ' + (fy * 100).toFixed(1) + '%,#000 ' + core.toFixed(1) + 'px,transparent ' + edge.toFixed(1) + 'px)';
  }
  function paint() {
    const u = s * (N - 1), base = Math.min(N - 1, Math.floor(u + 1e-6));
    const rise = base < N - 1 ? smooth(HOLD, 1 - HOLD, u - base) : 0;
    const playing = seen && walks && !document.hidden;
    clips.forEach((c, i) => {
      const r = held != null ? +(i === held) : i === base ? 1 : i === base + 1 ? rise : 0;
      show(c, r);
      run(c, playing && r > 0);
    });
    if (near && held == null) { ensure(base); ensure(base + 1); }
    const next = rise > .5 ? base + 1 : base;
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
  const loop = ticker(() => { if (!busy) read(); paint(); });

  if (walks) {
    // 손잡이를 움직이면 그 자리로 걸어간다.
    time.addEventListener('input', () => {
      const span = sec.offsetHeight - innerHeight;
      scrollTo({ top: sec.offsetTop + span * (.04 + time.value / 1000 * .82), behavior: 'instant' });
    });
  } else {
    // 움직임을 줄인 환경: 스크롤과 묶지 않고, 멈춘 그림을 손잡이로만 물들인다.
    time.addEventListener('input', () => { if (!dressed) dress(); s = time.value / 1000; paint(); });
  }
  paint();
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && !dressed) dress();
    loop.set(near && walks && !document.hidden);
    if (near) paint();
  }, { rootMargin: '120% 0px' }).observe(sec);
  // 무대가 실제로 보일 때만 영상을 돌린다.
  new IntersectionObserver(([e]) => { seen = e.isIntersecting && e.intersectionRatio > 0; paint(); }, { rootMargin: '-2px 0px' }).observe(stage);
  document.addEventListener('visibilitychange', () => { loop.set(near && walks && !document.hidden); paint(); });
  // 화면을 돌리거나 창을 줄이면 그 모양에 맞는 그림과 영상으로 바꾼다.
  const refit = () => {
    if (!dressed) return;
    dress();
    clips.forEach((c, i) => { c.r = -1; if (c.src) { c.want = false; ensure(i); } });
    paint();
  };
  tall.addEventListener('change', refit);
  small.addEventListener('change', refit);
  addEventListener('resize', () => { for (const c of clips) c.r = -1; if (!loop.on) paint(); });
  // 절전 모드처럼 자동 재생이 막힌 곳에서는 첫 손길에 다시 틀어 본다.
  addEventListener('pointerdown', () => { if (seen) { for (const c of clips) c.retry = 0; paint(); } }, { passive: true });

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
      leaves.children[(n + N) % N].focus();
    });
    leaves.append(b);
  });

  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function go(i) {
    if (busy) return;
    busy = true;
    const ch = chapters[i];
    if (reduced.matches) { await cross(i); busy = false; return; }
    stage.style.setProperty('--glow', ch.leaf);
    stage.classList.add('crossing');                 // 하나, 어두워진다
    sound.play('hush');
    ensure(i);
    await wait(460);
    held = i;                                        // 어두운 사이 그 세계의 나무가 선다
    paint();
    stage.classList.add('glowing');                  // 둘, 나무가 빛난다
    sound.play('chime');
    await wait(860);
    await cross(i, () => {                           // 셋, 세계가 바뀐다
      stage.classList.remove('crossing', 'glowing');
      held = null;
      paint();
    });
    busy = false;
  }

  return {
    go,
    // 다섯 세계의 나무 앞에 한 번씩 선다.
    stops() {
      const top = sec.offsetTop, span = sec.offsetHeight - innerHeight;
      if (!walks) return [top];
      return chapters.map((_, i) => i === 0 ? top : i === N - 1 ? top + span : top + span * (.04 + .82 * i / (N - 1)));
    }
  };
}
