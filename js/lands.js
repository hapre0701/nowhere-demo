// '다섯 그림' 장면: 세계 고르기, 풍경 영상, 재료별 전환, 손놀이, 책갈피.
import { $, two, mod, clamp, reduced, coarse, lite, memo, emit, listen, toast, ticker, choice, mark } from './kit.js';
import { chapters } from './data.js';
import { sound } from './sound.js?v=0100';
import { makeVeil } from './ink.js';
import { toys } from './toys.js';
import { showPaper, paper, busy } from './ui.js?v=0100';

const veilSound = { ink: 'ink', oil: 'brush', reef: 'bubbles', rain: 'rain', snow: 'frost' };

export function initLands() {
  const lands = $('lands'), scenes = $('scenes'), reels = [...scenes.querySelectorAll('video')];
  const wash = makeVeil($('wash'), .5), play = $('field'), pc = play.getContext('2d');
  const playIcon = '<svg><use href="#playGlyph"/></svg>';
  let world = 0, reel = 0, landHere = false, runLand = !reduced.matches;
  const clip = id => 'media/' + id + (lite() ? '-s' : '') + '.mp4';

  // ---------- 풍경 영상 ----------
  for (const v of reels) { v.loop = true; v.muted = true; }
  reels[0].src = clip('ink');
  function labelPlay(playing) {
    $('motion').innerHTML = playing ? 'Ⅱ' : playIcon;
    $('motion').setAttribute('aria-label', '풍경 영상' + (playing ? ' 일시정지' : ' 재생'));
  }
  function screen() {
    const watch = !document.hidden && !busy();
    const now = reels[reel];
    if (landHere && runLand && watch) now.play().catch(() => { if (now === reels[reel] && now.paused) labelPlay(false); });
    else now.pause();
    labelPlay(runLand);
    loop.set(landHere && watch && !reduced.matches);
  }
  function swap(c) {
    const lastReel = reels[reel];
    lastReel.pause();
    lastReel.dataset.on = 'false';
    reel = 1 - reel;
    const next = reels[reel];
    next.poster = 'media/' + c.id + '.webp';
    next.src = clip(c.id);
    next.load();
    next.dataset.on = 'true';
    screen();
    // 새 포스터가 뜰 때까지(최대 0.4초) 물감으로 가려 둔다.
    return new Promise(done => {
      const im = new Image();
      im.onload = im.onerror = done;
      im.src = next.poster;
      setTimeout(done, 400);
    });
  }
  $('motion').onclick = () => { runLand = reels[reel].paused; screen(); };
  reduced.addEventListener('change', () => { runLand = !reduced.matches; screen(); });

  // ---------- 세계 고르기 ----------
  const atlas = choice($('atlas'), chapters.map(c => c.title), i => visit(i, true));
  const mini = document.createElement('i');
  mini.className = 'sprite mini';
  mini.setAttribute('aria-hidden', 'true');
  $('atlas').append(mini);
  let miniTimer = 0;
  function stand(from) {
    const b = atlas[world];
    mini.style.setProperty('--x', b.offsetLeft + b.offsetWidth / 2 + 'px');
    mini.style.backgroundImage = 'url(media/yeoul/' + chapters[world].id + '.webp)';
    if (from == null || from === world || reduced.matches) return;
    // 가는 쪽을 보고 폴짝 뛰어간 뒤 다시 앞을 본다.
    mini.style.backgroundPosition = (world > from ? '80% 0' : '40% 100%');
    mini.classList.remove('hop'); void mini.offsetWidth; mini.classList.add('hop');
    clearTimeout(miniTimer);
    miniTimer = setTimeout(() => { mini.style.backgroundPosition = '0 0'; mini.classList.remove('hop'); }, 640);
  }
  const visited = new Set(memo.get('visited', []));
  function arrive() {
    const id = chapters[world].id;
    if (visited.has(id)) return;
    visited.add(id);
    memo.set('visited', [...visited]);
    emit('walked');
    if (visited.size === 5) setTimeout(() => toast('다섯 그림을 모두 걸었어요. 걸어온 길이 엽서 한 장에 다 담겼습니다.', 5200), 900);
  }
  function visit(n, byHand, plain) {
    const prev = world;
    world = mod(n, 5);
    const c = chapters[world];
    lands.style.setProperty('--wash', c.wash);
    $('folio').textContent = two(world + 1) + ' / 05';
    $('painting').textContent = c.kind;
    $('landtitle').textContent = c.title;
    $('lore').textContent = c.text;
    mark(atlas, world);
    updateStamp();
    stand(prev);
    if (prev !== world) {
      if (!reduced.matches) $('poem').animate([{ opacity: .2, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], { duration: 470 });
      if (landHere && !plain && !reduced.matches) { sound.play(veilSound[c.id]); wash.run(c.id, () => swap(chapters[world])); }
      else swap(c);
      setToy();
    }
    if (byHand || landHere) arrive();
    showLights();
    emit('world', world);
  }
  document.querySelectorAll('[data-skip]').forEach(b => { b.onclick = () => visit(world + Number(b.dataset.skip), true); });
  let touch = null;
  lands.addEventListener('touchstart', e => { touch = e.touches.length === 1 && e.target !== play ? e.touches[0] : null; }, { passive: true });
  lands.addEventListener('touchend', e => {
    if (!touch) return;
    const end = e.changedTouches[0], dx = touch.clientX - end.clientX;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(touch.clientY - end.clientY) * 1.5) visit(world + Math.sign(dx), true);
    touch = null;
  }, { passive: true });

  // ---------- 손놀이 ----------
  const lights = Object.assign({}, memo.get('lights', {}));
  const bridges = [];
  const env = {
    w: 1, h: 1, lite: lite(), touch: coarse.matches,
    sfx: (name, a) => sound.play(name, a),
    keep(points) { bridges.push(points); if (bridges.length > 3) bridges.shift(); },
    light() {
      const c = chapters[world], had = lights[c.id] || 0;
      if (had >= 3) return;
      lights[c.id] = had + 1;
      memo.set('lights', lights);
      showLights(true);
      sound.play('lantern', had * 2);
      emit('walked');
      if (had + 1 === 3) { setTimeout(() => { sound.play('chime'); toast(c.done); }, 500); }
    }
  };
  let toy = null;
  function showLights(pulse) {
    const c = chapters[world], n = lights[c.id] || 0, dots = $('lights').children;
    for (let i = 0; i < 3; i++) dots[i].classList.toggle('on', i < n);
    $('lights').setAttribute('aria-label', '밝힌 빛 ' + n + ' / 3');
    $('toyhint').textContent = n >= 3 ? c.title + '의 빛을 모두 밝혔어요' : coarse.matches ? c.touch : c.toy;
    if (pulse && !reduced.matches) $('lights').animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function sizePlay() {
    const r = Math.min(devicePixelRatio || 1, lite() ? 1.25 : 1.5);
    env.w = play.clientWidth || 1; env.h = play.clientHeight || 1;
    play.width = Math.round(env.w * r); play.height = Math.round(env.h * r);
    pc.setTransform(r, 0, 0, r, 0, 0);
    if (toy && toy.size) toy.size();
    stand();
  }
  function setToy() { toy = toys[world](env); if (toy.size) toy.size(); }
  const loop = ticker((dt, now) => { pc.clearRect(0, 0, env.w, env.h); if (toy) toy.frame(pc, dt, now); });
  const spot = e => { const r = play.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let pressed = false;
  play.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button > 0 || !toy) return;
    pressed = true;
    try { play.setPointerCapture(e.pointerId); } catch {}
    toy.down(...spot(e));
    arrive();
  });
  play.addEventListener('pointermove', e => { if (e.isPrimary && toy) toy.move(...spot(e), pressed); }, { passive: true });
  const release = () => { if (pressed && toy) toy.up(); pressed = false; };
  play.addEventListener('pointerup', release);
  play.addEventListener('pointercancel', release);
  play.addEventListener('pointerleave', () => { if (!pressed && toy) toy.leave(); });
  new ResizeObserver(sizePlay).observe(play);

  // ---------- 책갈피: 이 브라우저에만 남는 기념 ----------
  const storeKey = 'nowhere.paper.leaves.1', saved = new Set();
  let persistent = true;
  try {
    const v = JSON.parse(localStorage.getItem(storeKey) || '[]');
    for (const c of chapters) if (Array.isArray(v) && v.includes(c.id)) saved.add(c.id);
  } catch { persistent = false; }
  function updateStamp() {
    const on = saved.has(chapters[world].id);
    $('stamp').classList.toggle('on', on);
    $('stamp').setAttribute('aria-pressed', on);
    $('stamp').querySelector('span').textContent = on ? '책갈피에서 빼기' : '책갈피에 담기';
    $('count').textContent = saved.size + ' / 5';
    $('album').setAttribute('aria-label', '내 책갈피 열기, 다섯 장 중 ' + saved.size + '장');
  }
  $('stamp').onclick = () => {
    const key = chapters[world].id;
    if (!saved.delete(key)) { saved.add(key); sound.play('seal'); }
    try { localStorage.setItem(storeKey, JSON.stringify([...saved])); } catch { persistent = false; }
    updateStamp();
  };
  $('album').onclick = () => {
    const rows = chapters.map((c, i) => saved.has(c.id)
      ? '<li><svg><use href="#leaf"/></svg>' + c.title + '<button data-page="' + i + '">다시 보기 →</button></li>'
      : '<li class="empty">' + two(i + 1) + '　' + c.title + '</li>').join('');
    const gift = saved.size === 5
      ? '<p>다섯 그림을 모두 모았네요. 첫 나루에서 온 그림을 배경화면으로 간직하세요.</p><div class="gifts"><a class="reward" download="NOWHERE.png" href="media/postcard.png">가로 그림 받기</a><a class="reward" download="NOWHERE_Mobile.png" href="media/portrait.png">세로 그림 받기</a></div>'
      : '<p>다섯 풍경을 책갈피에 담으면 여울이 첫 나루의 그림 두 장을 보내 드려요.</p>';
    showPaper('내 책갈피　' + saved.size + ' / 5', '<ul>' + rows + '</ul>' + gift +
      '<p>' + (persistent ? '책갈피는 이 브라우저에 저장됩니다.' : '이 창을 닫으면 책갈피가 사라집니다.') + ' 데모의 여정은 게임에서 따로 기록됩니다.</p>');
    paper.querySelectorAll('[data-page]').forEach(el => { el.onclick = () => { paper.close(); visit(Number(el.dataset.page), true); }; });
  };

  new IntersectionObserver(([e]) => {
    landHere = e.intersectionRatio >= .12;
    if (e.intersectionRatio >= .5) arrive();
    screen();
  }, { threshold: [.12, .5] }).observe(lands);
  document.addEventListener('visibilitychange', screen);
  window.addEventListener('pageshow', screen);
  listen('dialog', screen);

  sizePlay();
  setToy();
  visit(0, false, true);

  return {
    visit,
    get world() { return world; },
    get here() { return landHere; },
    get visited() { return visited; },
    get lights() { return lights; },
    get bridges() { return bridges; }
  };
}
