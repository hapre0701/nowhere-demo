// '길동무' 장면: 48방향 회전 도감. 끌어서 돌리면 손을 놓아도 조금 더 돌고, 톡 건드리면 저마다 다르게 반응한다.
import { $, two, mod, reduced, memo, emit, choice, mark, ticker } from './kit.js';
import { chapters, friends } from './data.js';
import { sound } from './sound.js?v=0100';
import { showPaper, busy } from './ui.js?v=0100';

export function initCast() {
  const orb = $('orb'), figure = $('figure'), frames = 48;
  const rabbits = [
    { id: 'camellia', name: '동백', color: '#c8393c', note: '빨간 목도리',
      story: '눈 위에 남천 열매 두 알이 톡, 떨어졌습니다. 여울이 굴린 눈덩이에서 가장 먼저 귀를 쫑긋 세운 건 동백이에요.' },
    { id: 'pine', name: '솔잎', color: '#18867c', note: '청록 목도리',
      story: '한쪽 귀는 바람 소리를 듣고, 다른 귀는 눈밭에 바짝 기울입니다. 셋 중 가장 작은 솔잎의 발자국을 따라가 보세요.' },
    { id: 'citron', name: '유자', color: '#df9021', note: '노란 목도리',
      story: '휘파람을 불면 새싹이 먼저 보이고, 그 아래로 노란 목도리가 따라와요. 유자까지 모였으니 다 같이 폴짝 뛰어 볼까요?' }
  ];
  const ducks = [
    { id: 'duckling', name: '새끼 오리', color: '#bc4140', note: '붉은 목수건',
      story: '커다란 나뭇잎 아래서 작은 부리가 빼꼼 나옵니다. 우산을 조금 기울여 주세요. 짧은 다리로 종종걸음을 옮길 시간이 필요하거든요.' },
    { id: 'mallard', name: '어미 오리', color: '#438471', note: '초록 목수건',
      story: '다리 아래를 천천히 맴돕니다. 젖은 돌길에 뒤뚱거리는 걸음이 셋. 마지막 발소리까지 물에 퐁당 빠져야 비로소 안심해요.' }
  ];
  const cast = [...friends, ['눈토끼', 'rabbits', '', 4, 'frost'], ['오리 가족', 'ducks', '', 3, 'drop']];
  const families = { rabbits, ducks };
  const looksAt = { ink: 0, rabbits: 0, ducks: 0 };
  let actor = 0;
  const names = choice($('castLinks'), cast.map(f => f[0]), i => { actor = i; portrait(); });
  const row = $('swatches');
  let looks, family;
  function variants(key) {
    if (family !== key) {
      family = key;
      const animals = families[key];
      row.replaceChildren();
      row.classList.toggle('rabbits', !!animals);
      row.setAttribute('aria-label', animals ? cast[actor][0] + ' 고르기' : '여울의 차림');
      const labels = animals ? animals.map(r => r.name) : chapters.map(c => c.coat);
      looks = choice(row, labels, i => { looksAt[key] = i; portrait(); });
      looks.forEach((el, i) => {
        if (animals) {
          el.style.setProperty('--fabric', animals[i].color);
          el.title = animals[i].name + ' · ' + animals[i].note;
        } else {
          const c = chapters[i];
          el.title = c.title + ' · ' + c.coat;
          el.setAttribute('aria-label', el.title);
          el.textContent = '';
          el.style.setProperty('--fabric', c.colors[0]);
          el.style.setProperty('--edge', c.colors[1]);
        }
      });
    }
    mark(looks, looksAt[key]);
  }

  // 방향마다 따로 찍은 그림 48장. 다음 그림이 올 때까지 마지막 그림을 그대로 둔다.
  let pose = 0, turn = 0, model = '', inRange = false, requested = '', drag = null, spin = 0;
  let pool = new Map(), generation = 0;
  function fetchPose(i) {
    if (pool.has(i)) return pool.get(i);
    const img = new Image();
    img.decoding = 'async';
    img.src = 'media/study/' + model + '/' + two(i) + '.webp?v=0100';
    pool.set(i, img);
    return img;
  }
  function rotate(n) {
    pose = mod(Math.round(n), frames);
    orb.setAttribute('aria-valuenow', pose);
    orb.setAttribute('aria-valuetext', (pose * 360 / frames) + '도');
    if (!inRange && !drag) return;
    const img = fetchPose(pose);
    requested = img.src;
    const present = () => { if (img.src === requested) figure.src = img.src; };
    if (img.complete && img.naturalWidth) present();
    else img.onload = present;
  }
  function warmup() {
    const token = ++generation;
    let step = 1;
    const start = pose;
    function queue() {
      if (!inRange || generation !== token || step >= frames) return;
      const i = mod(start + (step % 2 ? 1 : -1) * Math.ceil(step++ / 2), frames);
      const img = fetchPose(i);
      if (img.complete) setTimeout(queue, 0);
      else {
        img.addEventListener('load', queue, { once: true });
        img.addEventListener('error', queue, { once: true });
      }
    }
    for (let i = 0; i < 4; i++) queue();
  }
  function portrait() {
    const outfit = looksAt.ink;
    const c = chapters[outfit], f = cast[actor];
    const kit = families[f[1]]?.[looksAt[f[1]]];
    const next = kit ? kit.id : actor ? f[1] : c.id;
    if (model !== next) {
      model = next;
      pool = new Map();
    }
    mark(names, actor);
    if (!actor || kit) variants(f[1]);
    $('who').textContent = f[0];
    $('about').textContent = kit ? kit.story : f[2];
    $('styles').hidden = !!actor && !kit;
    $('outfit').textContent = kit ? chapters[f[3]].title + '　·　' + kit.name + '의 ' + kit.note : c.title + '　·　' + c.coat;
    figure.alt = kit ? kit.note + (f[1] === 'ducks' ? '을 두른 ' : '를 두른 눈토끼 ') + kit.name : actor ? f[0] : c.coat + ' 차림의 여울';
    orb.style.setProperty('--glow', kit ? kit.color : actor ? ['', '#d28a34', '#ef8060', '#61acb7'][actor] : c.colors[0]);
    spin = 0;
    turn = 0;
    rotate(0);
    if (inRange) warmup();
    emit('cast', actor ? f[3] : outfit);
  }
  new IntersectionObserver(([e]) => {
    inRange = e.isIntersecting;
    if (inRange) { rotate(pose); warmup(); }
  }, { rootMargin: '280px 0px' }).observe(orb);

  // 손을 놓은 뒤에도 돌던 힘이 조금 남는다.
  const coast = ticker(dt => {
    turn += spin * dt;
    spin *= Math.exp(-dt / 420);
    if (mod(Math.round(turn), frames) !== pose) rotate(turn);
    if (Math.abs(spin) < .0025) coast.stop();
  });
  orb.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    orb.setPointerCapture(e.pointerId);
    coast.stop();
    drag = { x: e.clientX, start: pose, id: e.pointerId, width: orb.clientWidth, t: e.timeStamp, moved: 0, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  };
  orb.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.v = drag.v * .6 + (e.clientX - drag.lastX) / dt * .4;
    drag.lastX = e.clientX; drag.lastT = e.timeStamp;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    const n = drag.start + Math.round((e.clientX - drag.x) * frames / drag.width);
    if (mod(n, frames) !== pose) rotate(n);
  };
  orb.onpointerup = e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.moved < 7 && e.timeStamp - drag.t < 420) greet();
    else if (!reduced.matches && e.timeStamp - drag.lastT < 90 && Math.abs(drag.v) > .12) {
      turn = pose;
      spin = drag.v * frames / drag.width;
      coast.start();
    }
  };
  orb.onlostpointercapture = () => { drag = null; };
  orb.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); greet(); return; }
    const n = { ArrowRight: pose + 1, ArrowLeft: pose - 1, ArrowUp: pose + 1, ArrowDown: pose - 1, PageUp: pose + 6, PageDown: pose - 6, Home: 0, End: 47 }[e.key];
    if (n != null) { e.preventDefault(); coast.stop(); rotate(n); }
  };
  $('left').onclick = () => { coast.stop(); rotate(pose - 3); };
  $('right').onclick = () => { coast.stop(); rotate(pose + 3); };

  // 톡 건드리면: 여울은 물방울, 단추는 방울, 반달은 물거품, 흰 순록은 서리 소리.
  let rings = [];
  function greet() {
    const f = cast[actor];
    sound.play(f[1] === 'ducks' ? ducks[looksAt.ducks].id : f[4], .7);
    if (!reduced.matches) {
      figure.animate([
        { transform: 'none' },
        { transform: 'translateY(3%) scale(1.07,.92)', offset: .18 },
        { transform: 'translateY(-9%) scale(.96,1.06)', offset: .48 },
        { transform: 'translateY(0) scale(1.04,.96)', offset: .8 },
        { transform: 'none' }
      ], { duration: 640, easing: 'cubic-bezier(.3,.6,.3,1)' });
      orb.classList.remove('greet'); void orb.offsetWidth; orb.classList.add('greet');
    }
    if (actor !== 1) return;
    // 단추의 방울이 두 번 울리면 편지가 왔다는 뜻.
    const now = performance.now();
    rings = rings.filter(t => now - t < 1800);
    rings.push(now);
    if (rings.length === 2) {
      rings = [];
      memo.set('letter', true);
      emit('walked');
      setTimeout(() => { if (!busy()) letter(); }, 620);
    }
  }
  function letter() {
    showPaper('단추가 물고 온 편지',
      '<p class="letter">여울에게.</p>' +
      '<p class="letter">길이 끊긴 나루에서도 발소리는 이어진단다.<br>네가 찍은 점 하나, 그은 선 하나를 큰 나무가 나이테에 적어 두었어.</p>' +
      '<p class="letter">걷다가 뒤돌아보렴. 네가 지나온 자리는 벌써 누군가의 풍경이니까.</p>' +
      '<p class="letter sign">먼저 지나간 이가</p>' +
      '<p>단추의 방울이 두 번 울리면 편지가 왔다는 뜻이에요. 이 편지는 오늘의 엽서에도 소인으로 남습니다.</p>');
  }

  portrait();
  return { get home() { return actor ? cast[actor][3] : looksAt.ink; } };
}
