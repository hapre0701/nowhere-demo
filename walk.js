'use strict';
(() => {
const $ = id => document.getElementById(id);
const two = n => String(n).padStart(2, '0');
const mod = (n, length) => (n % length + length) % length;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const playIcon = '<svg><use href="#play"/></svg>';
const chapters = [
  { id:'ink', title:'여운골', kind:'INK WASH', coat:'첫 나루의 볏짚', colors:['#c08d40','#164340'],
    text:'산허리까지 바다가 차올랐습니다. 뗏목에 등불 셋을 모으고, 길이 끊긴 나루에서는 발끝으로 먹다리를 그려 보세요.' },
  { id:'oil', title:'별바람 언덕', kind:'OIL ON CANVAS', coat:'해바라기 화가', colors:['#e89c13','#486092'],
    text:'별들이 꽃밭 속으로 떨어진 밤입니다. 풍차 너머 솟는 바람에 날개를 맡기면, 하늘을 헤엄치는 고래와 나란히 날 수 있어요.' },
  { id:'reef', title:'잠긴 유리정원', kind:'UNDER GLASS', coat:'진주 물결', colors:['#3f999b','#f0d4b6'],
    text:'지붕 대신 물결이 일렁이는 온실입니다. 해초 사이로 헤엄쳐 들어가 조개를 깨워 보세요. 작은 문어 반달이 귀를 기울입니다.' },
  { id:'rain', title:'우산 골목', kind:'CITY IN THE RAIN', coat:'골목의 등지기', colors:['#e7b237','#ad3b2b'],
    text:'비에 젖은 돌길에 가게 불빛이 번집니다. 지붕에서 우산을 펴고 내려와, 문 앞에서 편지를 지키는 삼색 고양이를 찾아보세요.' },
  { id:'snow', title:'서리꽃 호수', kind:'AURORA', coat:'오로라의 첫눈', colors:['#c9dbd8','#354d6a'],
    text:'얼음 위에 스케이트 날로 긴 호를 그리세요. 흰 순록이 고개를 드는 순간, 하늘에도 푸른 빛의 길이 열립니다.' }
];
const friends = [
  ['여울', 'ink', '아직 마르지 않은 먹 한 방울. 한 걸음씩 내디딜 때마다 조금씩 작아져요. 뒤돌아보면 발자국이 이어져 어느새 한 폭의 그림이 되어 있습니다.'],
  ['단추', 'danchu', '우산 골목의 삼색 우편배달부. 턱밑의 방울이 두 번 울리면 편지가 왔다는 뜻입니다. 한 번만 울렸다면 아마 기지개를 켰을 거예요.'],
  ['반달', 'bandal', '잠긴 유리정원에서 만나는 작은 문어. 여덟 팔로 물살을 짚으며 가까이 다가옵니다. 이름을 부르기 전, 머리 위에 뜬 작은 달을 찾아보세요.'],
  ['흰 순록', 'hart', '서리꽃 호수의 첫눈을 밟는 길잡이. 머리 위로 높이 뻗은 가지마다 겨울빛이 걸립니다. 가만히 곁을 달리다 보면 두 발소리가 하나로 들려요.']
];

function choice(group, names, select) {
  return names.map((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.addEventListener('click', () => select(i));
    button.addEventListener('keydown', e => {
      const next = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:names.length-1}[e.key];
      if (next == null) return;
      e.preventDefault();
      const target = group.children[mod(next,names.length)];
      target.focus({preventScroll:true});
      target.click();
    });
    group.append(button);
    return button;
  });
}
function mark(buttons, selected) {
  buttons.forEach((b,i) => b.setAttribute('aria-pressed', i === selected));
}
const film = $('film'), trailer = $('trailer'), paper = $('paper');
const header = $('header'), menu = $('menu');
const links = [...$('nav').children];
const sections = [...document.querySelectorAll('main > section')];
let section = '', world = 0, outfit = 0, actor = 0;
function setMenu(open) {
  header.classList.toggle('menuOpen', open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
menu.onclick = () => {
  const open = !header.classList.contains('menuOpen');
  setMenu(open);
  if (open) links[0].focus({preventScroll:true});
};
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!header.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('menuOpen')) {
    setMenu(false);
    menu.focus();
  }
});
function readPosition() {
  let current = sections[0];
  for (const el of sections) if (el.getBoundingClientRect().top <= innerHeight * .33) current = el;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3) current = $('demo');
  header.classList.toggle('coast', scrollY > 64);
  if (section === current.id) return;
  section = current.id;
  header.classList.toggle('dark', ['story','lands','demo'].includes(section));
  for (const a of links) {
    const active = a.hash === '#' + section;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
  score();
}
// A single gesture starts the score. Never compete with the trailer.
const music = $('music');
const tracks = new Map();
let enabled = false, wanted = '', blendFrame = 0;
function soundLabel() {
  music.setAttribute('aria-pressed', enabled);
  music.setAttribute('aria-label', enabled ? '배경음악 끄기' : '배경음악 켜기');
  $('musicName').textContent = enabled ? '소리 끄기' : '소리 켜기';
}
function score() {
  const quiet = film.open || document.hidden;
  const index = section === 'demo' ? 4 : section === 'lands' || section === 'friends' ? world : 0;
  const next = !enabled || quiet ? '' : chapters[index].id;
  if (next === wanted && !quiet) return;
  wanted = next;
  cancelAnimationFrame(blendFrame);
  if (wanted) {
    if (!tracks.has(wanted)) {
      const s = new Audio('media/' + wanted + '.m4a');
      s.volume = 0;
      s.loop = true;
      tracks.set(wanted, s);
    }
    const song = tracks.get(wanted);
    if (song.paused) song.play().catch(() => {
      if (tracks.get(wanted) === song && song.paused) {
        enabled = false;
        soundLabel();
        score();
        $('musicName').textContent = '다시 재생';
      }
    });
  }
  const ramps = [...tracks].map(([id, s]) => [s, s.volume, id === wanted ? .55 : 0]);
  const t = performance.now();
  function blend(now) {
    const p = quiet ? 1 : Math.min(1, Math.max(0, now - t) / (enabled ? 1250 : 360));
    for (const [s, start, end] of ramps) {
      s.volume = Math.sqrt(start * start * (1-p) + end * end * p);
      if (p >= 1 && !end) s.pause();
    }
    if (p < 1) blendFrame = requestAnimationFrame(blend);
  }
  blend(t);
}
music.onclick = () => { enabled = !enabled; soundLabel(); score(); };

const tree = $('treefilm'), time = $('time'), replay = $('replay');
const reels = [...$('scenes').children];
let treeHere = false, landHere = false, reel = 0;
let runTree = !reduced.matches, runLand = !reduced.matches;
function labelPlay(btn, playing, name) {
  btn.innerHTML = playing ? 'Ⅱ' : playIcon;
  btn.setAttribute('aria-label', name + (playing ? ' 일시정지' : ' 재생'));
}
function screen() {
  const watch = !document.hidden && !film.open && !paper.open;
  if (treeHere && runTree && watch) tree.play().catch(() => labelPlay(replay,false,'나무의 변화'));
  else tree.pause();
  const clip = reels[reel];
  if (landHere && runLand && watch) clip.play().catch(() => {
    if (clip === reels[reel] && clip.paused) labelPlay($('motion'), false, '풍경 영상');
  });
  else clip.pause();
  labelPlay($('motion'), runLand, '풍경 영상');
}
tree.onplay = () => labelPlay(replay,true,'나무의 변화');
tree.onpause = () => labelPlay(replay,false,'나무의 변화');
tree.onended = () => { runTree = false; };
function position(x) {
  time.style.setProperty('--at', (x / 10) + '%');
  time.setAttribute('aria-valuetext', '별빛 ' + Math.round(x / 10) + '%');
}
tree.ontimeupdate = () => {
  if ((!tree.paused || tree.ended) && tree.duration) {
    time.value = Math.round(tree.currentTime / tree.duration * 1000);
    position(time.value);
  }
};
function seekTree() {
  runTree = false;
  tree.pause();
  position(time.value);
  if (tree.duration) tree.currentTime = time.value / 1000 * tree.duration;
  else tree.onloadedmetadata = () => { tree.onloadedmetadata = null; seekTree(); };
}
time.oninput = seekTree;
replay.onclick = () => {
  runTree = tree.paused;
  if (tree.ended || time.value === '1000') tree.currentTime = 0;
  screen();
};
$('motion').onclick = () => { runLand = reels[reel].paused; screen(); };
reduced.addEventListener('change', () => {
  runLand = runTree = !reduced.matches;
  screen();
});
new IntersectionObserver(([e]) => {
  treeHere = e.intersectionRatio >= .18;
  screen();
}, {threshold:.18}).observe(tree);
new IntersectionObserver(([e]) => {
  landHere = e.intersectionRatio >= .12;
  screen();
}, {threshold:.12}).observe($('lands'));

const atlas = choice($('atlas'),chapters.map(c => c.title),visit);
for (const v of reels) { v.loop = true; v.muted = true; }
function visit(n) {
  const prev = world;
  world = mod(n,5);
  const c = chapters[world];
  $('lands').style.setProperty('--wash',['#305456','#364270','#125457','#493a55','#30486b'][world]);
  if (prev !== world) {
    const last = reels[reel];
    last.pause();
    last.dataset.on = 'false';
    reel = 1 - reel;
    const clip = reels[reel];
    clip.poster = 'media/' + c.id + '.webp';
    clip.src = 'media/' + c.id + '.mp4';
    clip.load();
    clip.dataset.on = 'true';
    if (!reduced.matches) $('poem').animate([{opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:470});
  }
  $('folio').textContent = two(world + 1) + ' / 05';
  $('painting').textContent = c.kind;
  $('landtitle').textContent = c.title;
  $('lore').textContent = c.text;
  mark(atlas,world);
  updateStamp();
  screen();
  score();
}
document.querySelectorAll('[data-skip]').forEach(b => b.onclick = () => visit(world + Number(b.dataset.skip)));
let touch;
$('lands').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
$('lands').addEventListener('touchend', e => {
  if (!touch) return;
  const end = e.changedTouches[0], dx = touch.clientX - end.clientX;
  if (Math.abs(dx)>54 && Math.abs(dx)>Math.abs(touch.clientY-end.clientY)*1.5) visit(world+Math.sign(dx));
  touch = null;
}, {passive:true});

// Website keepsakes live only in this browser. The playable demo has its own journal.
const storeKey = 'nowhere.paper.leaves.1', saved = new Set();
let persistent = true;
try {
  const v = JSON.parse(localStorage.getItem(storeKey) || '[]');
  for (const c of chapters) if (Array.isArray(v) && v.includes(c.id)) saved.add(c.id);
} catch { persistent = false; }
function updateStamp() {
  const on = saved.has(chapters[world].id);
  $('stamp').classList.toggle('on',on);
  $('stamp').setAttribute('aria-pressed', on);
  $('stamp').querySelector('span').textContent = on ? '책갈피에서 빼기' : '책갈피에 담기';
  $('count').textContent = saved.size + ' / 5';
  $('album').setAttribute('aria-label','내 책갈피 열기, 다섯 장 중 ' + saved.size + '장');
}
$('stamp').onclick = () => {
  const key = chapters[world].id;
  if (!saved.delete(key)) saved.add(key);
  try { localStorage.setItem(storeKey, JSON.stringify([...saved])); }
  catch { persistent = false; }
  updateStamp();
};

// 48 individual orthographic renders per model. Keep the last decoded frame
// visible while the next pose arrives, including on a cold connection.
const orb = $('orb'), figure = $('figure'), frames = 48;
const names = choice($('castLinks'), friends.map(f => f[0]), i => { actor=i; portrait(); });
const looks = choice($('swatches'),chapters.map(c => c.coat),i => { outfit=i; portrait(); });
looks.forEach((el,i) => {
  const c = chapters[i];
  el.title = c.title + ' · ' + c.coat;
  el.setAttribute('aria-label',el.title);
  el.textContent = '';
  el.style.setProperty('--fabric', c.colors[0]);
  el.style.setProperty('--edge', c.colors[1]);
});
let pose = 0, model = '', inRange = false, requested = '', drag = null;
let pool = new Map(), generation = 0;
function fetchPose(i) {
  if (pool.has(i)) return pool.get(i);
  const img = new Image();
  img.decoding = 'async';
  img.src = 'media/study/' + model + '/' + two(i) + '.webp';
  pool.set(i,img);
  return img;
}
function rotate(n) {
  pose = mod(n,frames);
  orb.setAttribute('aria-valuenow',pose);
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
    const i = mod(start + (step%2 ? 1 : -1) * Math.ceil(step++ / 2),frames);
    const img = fetchPose(i);
    if (img.complete) setTimeout(queue,0);
    else {
      img.addEventListener('load',queue,{once:true});
      img.addEventListener('error',queue,{once:true});
    }
  }
  for (let i=0;i<4;i++) queue();
}
function portrait() {
  const c = chapters[outfit], f = friends[actor];
  const next = actor ? f[1] : c.id;
  if (model !== next) {
    model = next;
    pool = new Map();
  }
  mark(names,actor);
  mark(looks,outfit);
  $('who').textContent = f[0];
  $('about').textContent = f[2];
  $('styles').hidden = !!actor;
  $('outfit').textContent = c.title + '　·　' + c.coat;
  figure.alt = actor ? f[0] : c.coat + ' 차림의 여울';
  orb.style.setProperty('--glow',actor ? ['','#d28a34','#ef8060','#61acb7'][actor] : c.colors[0]);
  rotate(0);
  if (inRange) warmup();
}
new IntersectionObserver(([e]) => {
  inRange = e.isIntersecting;
  if (inRange) { rotate(pose); warmup(); }
}, {rootMargin:'280px 0px'}).observe(orb);
orb.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  orb.setPointerCapture(e.pointerId);
  drag = {x:e.clientX, start:pose, id:e.pointerId, width:orb.clientWidth};
};
orb.onpointermove = e => {
  if (drag && drag.id === e.pointerId) {
    const n = drag.start + Math.round((e.clientX - drag.x) * frames / drag.width);
    if (mod(n,frames)!==pose) rotate(n);
  }
};
orb.onlostpointercapture = () => { drag = null; };
orb.onkeydown = e => {
  const n = {ArrowRight:pose+1,ArrowLeft:pose-1,ArrowUp:pose+1,ArrowDown:pose-1,PageUp:pose+6,PageDown:pose-6,Home:0,End:47}[e.key];
  if (n != null) { e.preventDefault(); rotate(n); }
};
$('left').onclick = () => rotate(pose-3);
$('right').onclick = () => rotate(pose+3);

function showPaper(title, text) {
  $('content').innerHTML = '<h2 id="paperTitle">' + title + '</h2>' + text;
  $('content').scrollTop = 0;
  paper.showModal();
  screen();
}
$('album').onclick = () => {
  const rows = chapters.map((c,i) => saved.has(c.id)
    ? '<li><svg><use href="#leaf"/></svg>' + c.title + '<button data-page="'+i+'">다시 보기 →</button></li>'
    : '<li class="empty">' + two(i+1) + '　' + c.title + '</li>').join('');
  const gift = saved.size === 5
    ? '<p>다섯 그림을 모두 모았네요. 첫 나루에서 온 그림을 배경화면으로 간직하세요.</p><div class="gifts"><a class="reward" download="NOWHERE.png" href="media/postcard.png">가로 그림 받기</a><a class="reward" download="NOWHERE_Mobile.png" href="media/portrait.png">세로 그림 받기</a></div>'
    : '<p>다섯 풍경을 책갈피에 담으면 여울이 첫 나루의 그림 두 장을 보내 드려요.</p>';
  showPaper('내 책갈피　' + saved.size + ' / 5', '<ul>' + rows + '</ul>' + gift +
    '<p>' + (persistent ? '책갈피는 이 브라우저에 저장됩니다.' : '이 창을 닫으면 책갈피가 사라집니다.') + ' 데모의 여정은 게임에서 따로 기록됩니다.</p>');
  paper.querySelectorAll('[data-page]').forEach(el => el.onclick = () => {
    paper.close(); visit(Number(el.dataset.page));
  });
};
$('instructions').onclick = () => showPaper('첫걸음',
  '<p>Windows 64비트에서 ZIP을 모두 풀고 <b>NOWHERE.exe</b>를 실행하세요. NOWHERE.pck를 같은 폴더에 두면 별도의 엔진 설치 없이 시작할 수 있어요.</p>' +
  '<dl><dt>W A S D</dt><dd>걷기　·　Shift로 달리기</dd><dt>마우스</dt><dd>주변 둘러보기</dd><dt>Space</dt><dd>점프, 한 번 더 누르면 이단 점프, 길게 누르면 활공</dd><dt>E　/　Q</dt><dd>상호작용　/　길 찾기</dd><dt>Esc</dt><dd>여정도와 여울의 옷장</dd><dt>F1　/　F8</dt><dd>조작법　/　화면 안내 숨기기</dd><dt>F11</dt><dd>전체 화면</dd></dl>' +
  '<p>큰 나무를 건너 처음 방문한 세계의 옷을 얻습니다. 다녀온 곳은 여정도에서 다시 찾을 수 있어요.</p><p>이 PC에 여정이 남아 있으면 이어서 시작할 수 있습니다. ‘처음부터’를 선택해 확인하면 기존 여정이 지워집니다.</p>');
$('credits').onclick = () => showPaper('제작 기록',
  '<p>NOWHERE　·　다섯 그림을 걷는 여울<br>Windows 데모 0.5.2　/　Godot 4.7.2</p>' +
  '<p>풍경 영상과 인물 도감은 게임에서 직접 촬영했습니다. 표지에는 여울의 첫 나루를 상상해 그린 일러스트를 사용했습니다. 캐릭터는 Tripo에서 입체화하고 각 인물에 맞게 뼈대와 움직임을 다시 다듬었습니다.</p>' +
  '<p>다섯 세계의 주제곡은 NOWHERE 제작자가 만든 곡입니다. 데모 폴더의 SOUND.md에 환경음과 효과음을 만든 이들을 기록했습니다.</p>' +
  '<p>글꼴　<a href="type/OFL-Cormorant.txt">Cormorant</a>　·　<a href="type/OFL-NotoSerifKR.txt">Noto Serif KR</a></p>');
function openFilm(autoplay) {
  if (film.open) return;
  if (paper.open) paper.close();
  film.showModal();
  score();
  screen();
  trailer.currentTime = 0;
  if (autoplay) trailer.play().catch(() => { if (film.open) trailer.focus(); });
}
trailer.onerror = () => { $('filmError').hidden = false; };
trailer.oncanplay = () => { $('filmError').hidden = true; };
document.querySelectorAll('[data-film]').forEach(b => b.onclick = () => openFilm(true));
function filmLink() {
  if (location.hash === '#trailer') openFilm(false);
  else if (film.open) film.close();
}
window.addEventListener('hashchange',filmLink);
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
for (const dialog of [paper,film]) {
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
  dialog.onclose = () => {
    if (dialog === film) {
      trailer.pause();
      if (location.hash === '#trailer') history.replaceState(null, '', '#top');
    }
    score();
    screen();
  };
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) trailer.pause();
  score(); screen();
});
window.addEventListener('pagehide', () => {
  cancelAnimationFrame(blendFrame);
  wanted = '';
  tracks.forEach(s => { s.pause(); s.volume=0; });
});
window.addEventListener('pageshow', () => { score(); screen(); });
visit(0);
portrait();
readPosition();
filmLink();
window.addEventListener('scroll', readPosition, {passive:true});
window.addEventListener('resize', readPosition, {passive:true});

// A few windborne ginkgo fans and a wake at the waterline, only on the cover.
const canvas = $('breeze'), brush = canvas.getContext('2d');
if (!brush) return;
const leaf = new Path2D('M0 3 Q-2 0 -8 -2 Q-6 -7 -3 -7 L-1 -8 L0 -5 L1 -8 Q6 -7 8 -2 Q2 0 0 3');
const petals = Array.from({length:22}, () => [Math.random(), Math.random(), Math.random()]);
const waves = [];
let w,h,visible=false,raf=0,prev=0,lastTouch=0;
function size() {
  const ratio = Math.min(1.75,devicePixelRatio);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = Math.floor(w*ratio);
  canvas.height = Math.floor(h*ratio);
  brush.setTransform(ratio,0,0,ratio,0,0);
}
function wind(now) {
  raf = requestAnimationFrame(wind);
  if (now - prev < 32) return;
  prev = now;
  const t = now*.001;
  brush.clearRect(0,0,w,h);
  const narrow = w/h <= .9;
  for (const [a,b,c] of petals) {
    const y = (a+t*(.023+c*.031))%1;
    const cx = (narrow ? .32+.68*b : .58+.43*b) - y*.22;
    const x = w*cx + (24+38*c)*Math.sin(7*b+t*.72+9*y);
    brush.save();
    brush.translate(x,h*(narrow ? .33+.61*y : .09+.77*y));
    brush.globalAlpha = Math.sin(y*Math.PI)*(.28+.49*b);
    brush.rotate(5*a+t*.94);
    const scale = (.28 + c*.61) * (narrow ? .8 : 1);
    brush.scale(scale,scale*(.64+.36*Math.cos(t*3+a)));
    brush.fillStyle = b > .5 ? '#eda325' : '#ffdf79';
    brush.fill(leaf);
    brush.restore();
  }
  while (waves.length && now-waves[0].start>2200) waves.shift();
  for (const r of waves) {
    const s = Math.max(0,(now-r.start)/2200);
    brush.beginPath();
    brush.ellipse(r.x,r.y,4+90*s,1+17*s,0,0,2*Math.PI);
    brush.strokeStyle = 'rgba(251,240,177,' + (.76*(1-s)) + ')';
    brush.stroke();
    brush.beginPath();
    brush.ellipse(r.x,r.y+1,3+79*s,.9+15*s,0,1.2,4.25);
    brush.strokeStyle = 'rgba(28,77,79,' + (.48*(1-s)) + ')';
    brush.stroke();
  }
}
$('top').addEventListener('pointermove', e => {
  if (!visible || reduced.matches || e.timeStamp-lastTouch<210) return;
  const y = e.clientY - canvas.getBoundingClientRect().top;
  if (y < h*(w/h<=.9 ? .8 : .68)) return;
  lastTouch = e.timeStamp;
  waves.push({x:e.clientX, y, start:performance.now()});
},{passive:true});
function breeze() {
  cancelAnimationFrame(raf);
  if (visible && !document.hidden && !reduced.matches) raf = requestAnimationFrame(wind);
  else brush.clearRect(0,0,w,h);
}
size();
new ResizeObserver(size).observe(canvas);
new IntersectionObserver(([e]) => {visible=e.isIntersecting; breeze();}).observe(canvas);
reduced.addEventListener('change',breeze);
document.addEventListener('visibilitychange',breeze);
})();
