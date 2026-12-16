// The first five journal plates are rendered by tools/site_prints.gd.
// "point" is the in-game projection in percent. Only the large pin is offset
// so that the three 44 px touch targets fit on a narrow phone.
// Times are the start of each scene in the long cut, not the still frame.
import { $, choice, two, mark, listen, emit, mod, reduced } from './kit.js';
import { chapters } from './data.js';
import { openFilm } from './ui.js?v=0100';
import { sound } from './sound.js?v=0100';
import { initPrints } from './prints.js?v=0100';

const leaves = [
  [
    {"name":"매화 두루마리","view":6,"time":8.1,"title":"한 획에 매화 한 송이","text":"뗏목 뒤에 붓을 매달고 물 위를 저어요. 잠깐 노를 멈춘 자리에 꽃을 찍으면 여울이만의 매화가 피어납니다.","alt":"뗏목이 찍은 매화와 붉은 낙관이 물 위의 두루마리를 채운다","point":[51.56,94.01],"pin":[61,81]},
    {"name":"붉은 나루","view":8,"time":17.9333,"title":"발밑에 피어나는 먹다리","text":"건너편 나루에 붉은 댕기가 보여요. 먼저 걸어간 이들의 발소리를 모아 끊어진 길 위로 한 걸음 내디뎌 보세요.","alt":"두 나루 사이로 번지는 먹빛 다리와 그 위를 달리는 여울","point":[32.3,69.46],"pin":[24,67]},
    {"name":"늙은 소나무","view":9,"time":20.9333,"title":"나무 한 그루를 건너","text":"가지 사이로 낯선 밤하늘이 비칩니다. 한 번 건넌 길은 나무가 기억해요. 그리울 때면 다시 찾아와도 좋아요.","alt":"금빛 나무와 정자 너머로 저물어 가는 여운골의 하늘","point":[49.18,27.43],"pin":[56,30]}
  ],
  [
    {"name":"해바라기 열기구","view":12,"time":30.5333,"title":"해바라기보다 높이","text":"꽃 핀 나무 남쪽에서 바구니에 올라요. 바람을 타고 올라 작은 별 가까이 불씨를 가져가 보세요.","alt":"해바라기 모양의 노란 열기구가 구름 위로 떠오른다","point":[60.23,84.04],"pin":[70,76]},
    {"name":"풍차 언덕","view":10,"time":28.2,"title":"풍차가 일으킨 바람","text":"풍차 날개가 지나갈 때마다 풀밭이 한쪽으로 눕습니다. 땅에서 솟는 바람을 타고 샛별 마루까지 활공해 보세요.","alt":"여울이 해바라기 사이에서 언덕의 커다란 풍차를 마주한다","point":[53.07,42.92],"pin":[44,40]},
    {"name":"샛별 마루","view":18,"time":39.8333,"title":"별과 별을 이어 보면","text":"동쪽 별고리 너머 천문대에서 망원경을 들여다보세요. 까만 밤에 점을 하나씩 이으면 어느새 커다란 꼬리가 움직여요.","alt":"황금빛 하늘을 헤엄치는 별고래와 그 등에 탄 여울","point":[58.82,16.74],"pin":[62,22]}
  ],
  [
    {"name":"해파리 숲","view":20,"time":46.6667,"title":"물결보다 조금 느리게","text":"고개를 들어 보세요. 수면에서 내려온 햇살 사이로 투명한 우산들이 접혔다 펴져요. 같은 높이까지 헤엄쳐 볼까요?","alt":"물 위에서 쏟아지는 빛과 해파리 사이를 헤엄치는 여울","point":[41,34.45],"pin":[34,25]},
    {"name":"햇살 산호","view":23,"time":52.6,"title":"물속에 놓는 햇살 한 줄","text":"모래 바닥에 놓인 거울을 천천히 돌려요. 둥근 테 안으로 빛을 들이면 잠잠하던 산호가 제 빛깔을 찾아요.","alt":"물속 거울에 반사된 빛이 분홍 산호에 닿는다","point":[41,56.94],"pin":[46,63]},
    {"name":"반달문어","view":24,"time":56.7667,"title":"조개로 주고받는 노래","text":"금빛 다시마 숲에선 반달이가 먼저 한 소절을 들려줘요. 조개를 두드려 대답하면 여덟 팔이 들썩입니다.","alt":"여울과 반달문어 사이에 펼쳐진 색색의 조개 악기","point":[69.73,75.54],"pin":[73,67]}
  ],
  [
    {"name":"밤의 서점","view":31,"time":72.4,"title":"책장을 넘기면, 야옹","text":"빗소리가 잦아드는 곳에 늦게까지 불이 켜진 서점이 있어요. 문을 열고 작은 방울 소리에 귀를 기울여 보세요.","alt":"벽난로 곁에서 앞발을 들어 인사하는 삼색 고양이 단추","point":[47.37,62.52],"pin":[59,62]},
    {"name":"골목 종이극장","view":30,"time":70.3333,"title":"작은 무대의 주인공","text":"남쪽 다리 건너 붉은 융단 위에 서 보세요. 막이 오르면 종이로 오려 낸 지붕 사이로 여울이가 뛰어듭니다.","alt":"종이로 오린 도시와 붉은 휘장 사이를 건너뛰는 여울","point":[29.45,71.57],"pin":[27,71]},
    {"name":"시계탑","view":33,"time":74.5,"title":"우산을 펼치면 들리는 곡","text":"비 오는 골목에서 세 소절을 모아 시계탑으로 가요. 우산을 펼치고 내려다보면 익숙한 지붕들이 발아래 펼쳐져요.","alt":"우산을 탄 여울이 시계탑 앞 난간으로 날아간다","point":[50.75,20.08],"pin":[44,23]}
  ],
  [
    {"name":"흰 순록","view":37,"time":86.8333,"title":"둘이 남긴 얼음 자국","text":"흰 순록 옆에 나란히 서면 경주가 시작돼요. 화살표에 맞춰 뛰어오르면 두 줄기 빛이 얼음 위에 남습니다.","alt":"여울이 오로라 아래에서 눈처럼 하얀 순록을 올려다본다","point":[47.23,69.94],"pin":[56,80]},
    {"name":"눈등 썰매길","view":41,"time":96.4333,"title":"등불을 따라 썰매로","text":"오두막 서쪽 리프트가 눈 쌓인 고개까지 데려다줘요. 작은 등불을 밝히며 언덕 아래까지 미끄러져 보세요.","alt":"여울의 작은 썰매가 눈 내린 숲의 불빛 사이를 달린다","point":[35.07,66.98],"pin":[26,59]},
    {"name":"눈바람 마루","view":46,"time":106.4333,"title":"바람이 연주하는 언덕","text":"바위 계단을 타고 올라 하프의 줄을 울려 보세요. 내려오는 길에는 날개를 펴고 저 멀리 호수까지 날아가요.","alt":"얼어붙은 호수 너머 오로라를 향해 활공하는 여울","point":[39.92,36.83],"pin":[47,32]}
  ]
];

export function initNotebook(lands) {
  let world = -1, spot = 0;
  const chosen = Array(leaves.length).fill(0);
  const sheet = $('survey'), photo = $('memory'), plate = $('plate');
  const nav = choice($('sheets'), chapters.map(c => c.title), n => flip(n));
  nav.forEach((button, n) => {
    button.style.setProperty('--leaf', chapters[n].wash);
    button.innerHTML = '<span>' + two(n + 1) + '</span><em>' + chapters[n].title + '</em>';
  });
  const tags = ['A', 'B', 'C'];
  const markers = choice($('plot'), tags, k => pick(k));
  const list = choice($('places'), tags, k => pick(k));
  const threads = $('threads');
  const cords = tags.map(() => {
    const ns = threads.namespaceURI;
    const g = document.createElementNS(ns, 'g');
    const line = document.createElementNS(ns, 'line');
    const point = document.createElementNS(ns, 'ellipse');
    g.append(line, point);
    threads.append(g);
    return { g, line, point };
  });
  function markPoint(site, i) {
    const button = markers[i];
    const [x, y] = site.point, [a, b] = site.pin;
    button.style.left = a + '%';
    button.style.top = b + '%';
    button.setAttribute('aria-label', tags[i] + ' · ' + site.name);
    button.title = site.name;
    list[i].innerHTML = '<b>' + tags[i] + '</b>' + site.name;
    const { line, point } = cords[i];
    for (const [key, value] of Object.entries({x1: x, y1: y, x2: a, y2: b})) line.setAttribute(key, value);
    for (const [key, value] of Object.entries({cx: x, cy: y, rx: .74, ry: .74 * 870 / (world === 0 ? 576 : world === 1 ? 556 : 470)})) point.setAttribute(key, value);
  }
  function pick(k, user = true) {
    spot = k;
    chosen[world] = k;
    const item = leaves[world][k];
    mark(markers, k);
    mark(list, k);
    cords.forEach((c, j) => c.g.classList.toggle('on', j === k));
    $('where').textContent = chapters[world].title + '　/　' + item.name;
    $('at').textContent = two(k + 1) + ' — 03';
    $('memoryTitle').textContent = item.title;
    $('memoryText').textContent = item.text;
    $('screen').setAttribute('aria-label', item.name + ' 장면부터 트레일러 보기');
    $('unfold').setAttribute('aria-label', item.name + ' 풍경 크게 보기');
    photo.alt = item.alt;
    photo.src = 'media/notebook/view-' + item.view + '.webp';
    if (user) sound.play('page');
  }
  function flip(n, user = true) {
    n = mod(n, leaves.length);
    if (n === world) return;
    world = n;
    const chapter = chapters[n];
    mark(nav, n);
    sheet.width = 1740;
    sheet.height = n === 0 ? 1152 : n === 1 ? 1112 : 940;
    sheet.alt = chapter.title + '의 지형과 길을 그린 지도';
    sheet.src = 'media/notebook/' + chapter.id + '.webp';
    $('plot').setAttribute('aria-label', chapter.title + '의 표식');
    leaves[n].forEach(markPoint);
    pick(chosen[n], false);
    if (user) sound.play('page');
    emit('notebook', world);
  }
  for (const image of [sheet, photo]) {
    image.onload = () => {
      if (reduced.matches || !image.animate) return;
      const el = image === sheet ? plate : photo;
      el.getAnimations().forEach(a => a.cancel());
      el.animate([{opacity:.55}, {opacity:1}], { duration:320, easing:'ease-out' });
    };
  }
  $('screen').onclick = () => openFilm(true, leaves[world][spot].time);
  flip(lands.world, false);
  initPrints(leaves, () => [world, spot], (n, k) => {
    chosen[n] = k;
    if (world !== n) flip(n, false);
    else pick(k, false);
  });
  listen('world', n => flip(n, false));
  return { flip, get world() { return world; } };
}
