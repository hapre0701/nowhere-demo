// NOWHERE 홈페이지의 시작점. 장면들을 깨우고, 머리말·소리·방향키·먹선을 잇는다.
import { $, clamp, reduced, listen, toast, easeInOut } from './kit.js';
import { chapters } from './data.js';
import { sound } from './sound.js?v=0100';
import { showPaper, busy, film, initUi } from './ui.js?v=0100';
import { makeVeil } from './ink.js';
import { initGate } from './gate.js?v=0100';
import { initWater } from './water.js?v=0100';
import { initStory } from './story.js?v=0100';
import { initTree } from './tree.js?v=0100';
import { initLands } from './lands.js?v=0100';
import { initNotebook } from './notebook.js?v=0100';
import { initCast } from './cast.js?v=0100';
import { initCard } from './card.js?v=0100';

const root = document.documentElement;
// 움직임을 줄인 환경에서는 스크롤에 붙는 무대를 쓰지 않고 평범한 쪽으로 보여 준다.
if (!reduced.matches) root.classList.add('walks');

const header = $('header'), menu = $('menu'), music = $('music');
const links = [...$('nav').children];
const sections = [...document.querySelectorAll('main > section')];
let section = '', tint = 0, tintTimer = 0;

// ---------- 머리말과 메뉴 ----------
function setMenu(open) {
  header.classList.toggle('menuOpen', open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
menu.onclick = () => {
  const open = !header.classList.contains('menuOpen');
  setMenu(open);
  if (open) links[0].focus({ preventScroll: true });
};
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('focusin', e => { if (!header.contains(e.target)) setMenu(false); });

// ---------- 장면들 ----------
const veil = makeVeil($('veil'), .5);
const lands = initLands();
const notebook = initNotebook(lands);
const cast = initCast();
const story = initStory();
// 큰 나무(또는 숫자키)에서 세계로 건너가기: 물감이 화면을 덮은 사이에 자리를 옮긴다.
function cross(i, covered) {
  const c = chapters[i];
  sound.play({ ink: 'ink', oil: 'brush', reef: 'bubbles', rain: 'rain', snow: 'frost' }[c.id]);
  return veil.run(c.id, () => {
    lands.visit(i, true, true);
    scrollTo({ top: $('lands').offsetTop, behavior: 'instant' });
    if (covered) covered();
    readPosition();
    $('landtitle').focus({ preventScroll: true });
  });
}
const tree = initTree(cross);
initCard(lands);
initWater();

// ---------- 지금 어느 장면인가: 머리말 색, 메뉴 표시, 음악 ----------
function score() {
  sound.hush(film.open || document.hidden);
  const id = $('landscape').open ? chapters[notebook.world].id
    : section === 'demo' ? 'snow'
    : section === 'lands' ? chapters[lands.world].id
    : section === 'paths' ? chapters[notebook.world].id
    : section === 'friends' ? chapters[cast.home].id
    : section === 'tree' ? chapters[tint].id
    : 'ink';
  $('soundTitle').textContent = chapters.find(c => c.id === id).title;
  $('levels').style.setProperty('--sleeve', 'url("media/' + id + '.webp")');
  sound.score(id);
}
function readPosition() {
  let current = sections[0];
  for (const el of sections) if (el.getBoundingClientRect().top <= innerHeight * .33) current = el;
  const max = root.scrollHeight - innerHeight;
  if (scrollY >= max - 3) current = $('demo');
  header.classList.toggle('coast', scrollY > 64);
  $('trail').style.setProperty('--p', max > 0 ? clamp(scrollY / max).toFixed(4) : 0);
  if (section === current.id) return;
  section = current.id;
  const dark = ['tree', 'lands', 'demo'].includes(section);
  header.classList.toggle('dark', dark);
  document.body.classList.toggle('night', dark);
  const page = section === 'tree' ? 'story' : section;
  for (const a of links) {
    const active = a.hash === '#' + page;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
  score();
}
listen('world', score);
listen('cast', score);
listen('notebook', score);
listen('dialog', score);
// 나무가 물드는 동안에는 음악도 그 세계의 곡으로 넘어간다(빠르게 지나칠 때는 기다렸다가).
listen('tint', i => { clearTimeout(tintTimer); tintTimer = setTimeout(() => { tint = i; score(); }, 450); });
document.addEventListener('visibilitychange', () => { if (document.hidden) $('trailer').pause(); score(); });
window.addEventListener('pagehide', () => sound.stop());
window.addEventListener('pageshow', score);
window.addEventListener('scroll', readPosition, { passive: true });
window.addEventListener('resize', readPosition, { passive: true });

// ---------- 소리 단추 ----------
const levels = $('levels'), controls = $('controls'), mixer = $('mixer');
function mixPanel(visible) {
  controls.setAttribute('aria-expanded', visible);
  levels.hidden = !visible;
}
controls.onclick = () => { setMenu(false); mixPanel(levels.hidden); };
for (const event of ['click','focusin']) document.addEventListener(event, e => {
  if (!mixer.contains(e.target)) mixPanel(false);
});
mixer.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !levels.hidden) {
    e.preventDefault();
    mixPanel(false);
    controls.focus({preventScroll:true});
  }
});
$('toggleSound').onclick = () => sound.enable(!sound.on);
for (const kind of ['music', 'fx']) {
  const slider = $(kind + 'Level');
  const show = () => {
    slider.value = sound.level[kind];
    slider.style.setProperty('--at', slider.value + '%');
    $(kind + 'Percent').textContent = slider.value + '%';
    slider.setAttribute('aria-valuetext', slider.value + '%');
  };
  slider.oninput = () => { sound.volume(kind, +slider.value); show(); soundLabel(); };
  if (kind === 'fx') slider.onchange = () => sound.play('drop', .52);
  show();
}
function soundLabel(state) {
  const on = sound.on;
  music.setAttribute('aria-pressed', on);
  music.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
  $('soundState').textContent = on && sound.level.music ? '지금 듣는 곡' : '이곳의 주제곡';
  $('toggleSound').setAttribute('aria-pressed', on);
  $('toggleSound').textContent = on ? '끄기' : '켜기';
  $('musicName').textContent = state && state.blocked ? '다시 재생' : on ? '소리 끄기' : '소리 켜기';
}
listen('sound', soundLabel);
music.onclick = () => sound.enable(!sound.on);
// 지난번에 소리를 켜 두었다면, 이번에 처음 누르거나 키를 칠 때 다시 켠다(브라우저는 그 전에 소리를 허락하지 않는다).
function rearm() {
  if (sound.wish !== true || sound.on) return;
  const wake = e => {
    if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'Escape'].includes(e.key)) return;
    removeEventListener('pointerdown', wake, true);
    removeEventListener('keydown', wake, true);
    if (!sound.on && sound.wish === true && !(e.target.closest && e.target.closest('#mixer'))) sound.enable(true);
  };
  addEventListener('pointerdown', wake, true);
  addEventListener('keydown', wake, true);
}

// ---------- 방향키로 걷기 ----------
// ↑↓: 다음·이전 장면까지 걸어간다 / ←→: 세계 바꾸기 / 1~5: 그 세계로 / M: 소리
let walk = 0;
function stops() {
  const list = [0, ...story.stops(), ...tree.stops(), $('lands').offsetTop, $('paths').offsetTop, $('friends').offsetTop, $('demo').offsetTop];
  const max = root.scrollHeight - innerHeight;
  return [...new Set(list.map(y => Math.round(Math.min(y, max))))].sort((a, b) => a - b);
}
function walkTo(y) {
  cancelAnimationFrame(walk);
  if (reduced.matches) { scrollTo({ top: y, behavior: 'instant' }); return; }
  const from = scrollY, t0 = performance.now(), time = clamp(Math.abs(y - from) * .9, 520, 1500);
  (function stride(now) {
    const k = clamp((now - t0) / time);
    scrollTo({ top: from + (y - from) * easeInOut(k), behavior: 'instant' });
    if (k < 1) walk = requestAnimationFrame(stride);
  })(t0);
}
for (const type of ['wheel', 'touchstart', 'pointerdown']) addEventListener(type, () => cancelAnimationFrame(walk), { passive: true });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('menuOpen')) { setMenu(false); menu.focus(); return; }
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || busy() || root.classList.contains('gated')) return;
  const el = e.target;
  if (el.closest && el.closest('input, textarea, select, [role=slider], [contenteditable]')) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const list = stops(), down = e.key === 'ArrowDown';
    const next = down ? list.find(y => y > scrollY + 12) : [...list].reverse().find(y => y < scrollY - 12);
    if (next == null) return;
    e.preventDefault();
    walkTo(next);
  } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && section === 'lands') {
    e.preventDefault();
    lands.visit(lands.world + (e.key === 'ArrowRight' ? 1 : -1), true);
  } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && section === 'paths') {
    e.preventDefault();
    notebook.flip(notebook.world + (e.key === 'ArrowRight' ? 1 : -1));
  } else if (/^[1-5]$/.test(e.key)) {
    const i = Number(e.key) - 1;
    if (section === 'lands') lands.visit(i, true);
    else if (section === 'paths') notebook.flip(i);
    else if (section === 'tree') tree.go(i);
    else cross(i);
  } else if (e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') {
    sound.enable(!sound.on);
    toast(sound.on ? '소리를 켰어요.' : '소리를 껐어요.', 1600);
  }
});

// ---------- 종이 창: 조작법, 제작 기록 ----------
$('instructions').onclick = () => showPaper('첫걸음',
  '<p>Windows 64비트에서 ZIP을 모두 풀고 <b>NOWHERE.exe</b>를 실행하세요. NOWHERE.pck를 같은 폴더에 두면 별도의 엔진 설치 없이 시작할 수 있어요.</p>' +
  '<dl><dt>W A S D</dt><dd>걷기　·　Shift로 달리기</dd><dt>마우스</dt><dd>주변 둘러보기</dd><dt>Space</dt><dd>점프, 한 번 더 누르면 이단 점프, 길게 누르면 활공</dd><dt>E　/　Q</dt><dd>상호작용　/　길 찾기</dd><dt>M</dt><dd>큰 지도 펼치기 · 장소 이름을 누르면 목적지가 표시돼요. 닫고 Q를 눌러 길을 찾으세요.</dd><dt>Esc</dt><dd>여정 수첩과 여울의 옷장</dd><dt>F1　/　F8</dt><dd>조작법　/　화면 안내 숨기기</dd><dt>F11</dt><dd>전체 화면</dd></dl>' +
  '<p>큰 나무를 건너 처음 방문한 세계의 옷을 얻습니다. 다녀온 곳은 여정도에서 다시 찾을 수 있어요. 단추의 부탁을 마치고 편지를 받으면 그 세계의 나들이 길도 열립니다.</p><p>이 PC에 여정이 남아 있으면 이어서 시작할 수 있습니다. ‘처음부터’를 선택해 확인하면 기존 여정이 지워집니다.</p>' +
  '<p class="keys">이 홈페이지에서는　<kbd>↑</kbd><kbd>↓</kbd> 걷기　<kbd>←</kbd><kbd>→</kbd> 세계 바꾸기　<kbd>1</kbd>–<kbd>5</kbd> 그 세계로　<kbd>M</kbd> 소리</p>');
const discord = '<button class="discord" data-discord aria-label="디스코드 아이디 harpe__ 복사하기"><svg aria-hidden="true"><use href="#discord"/></svg><span>harpe__</span></button>';
$('credits').onclick = () => showPaper('제작 기록',
  '<p>NOWHERE　·　여울이 걸어온 길<br>Windows 데모 0.10.0　/　Godot 4.7.2</p>' +
  '<dl class="makers"><dt>제작</dt><dd>하르페</dd><dt>디스코드</dt><dd>' + discord + '</dd></dl>' +
  '<p>풍경 영상과 인물 도감은 게임에서 직접 촬영했습니다. 표지에는 여울의 첫 나루를 상상해 그린 일러스트를 사용했습니다. 여울, 단추, 반달, 흰 순록, 눈토끼와 오리 가족은 Tripo로 입체화하고 게임 안에서 뼈대와 표정, 움직임을 다듬었습니다. 수첩의 지도는 게임 속 지형을 같은 위치에서 찍어 냈습니다.</p>' +
  '<p>이곳에서 듣는 다섯 세계의 주제곡은 하르페가 Suno를 활용해 만들었습니다. 데모 폴더의 SOUND.md에 환경음과 효과음을 만든 이들을 기록했습니다. 홈페이지에서도 같은 녹음으로 오리 울음, 종이, 물과 종소리를 들려드려요. <a href="media/sounds.txt">홈페이지의 CC0 효과음 출처</a></p>' +
  '<p>글꼴　<a href="type/OFL-Cormorant.txt">Cormorant</a>　·　<a href="type/OFL-NotoSerifKR.txt">Noto Serif KR</a></p>');
// 디스코드 아이디는 누르면 복사된다(아이디만으로는 프로필 주소를 만들 수 없다).
document.addEventListener('click', async e => {
  if (!e.target.closest || !e.target.closest('[data-discord]')) return;
  try { await navigator.clipboard.writeText('harpe__'); toast('디스코드 아이디를 복사했어요: harpe__'); }
  catch { toast('디스코드에서 harpe__ 를 찾아 주세요.'); }
});

// ---------- 시작 ----------
initUi();
readPosition();
soundLabel();
// 무대 높이가 정해진 뒤에 주소의 #위치를 다시 맞춘다.
if (location.hash.length > 1 && !['#trailer', '#play'].includes(location.hash)) {
  const target = document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView({ behavior: 'instant' });
}
window.nowhereReady = true;
initGate(sounded => { if (!sounded) rearm(); score(); });
