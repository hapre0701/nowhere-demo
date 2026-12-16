// 마지막 장면의 엽서. 오늘 걸은 세계만 그림으로 채워지고, 걷지 않은 곳은 빈 종이로 남는다.
// 그림은 전부 canvas에 직접 그린다(외부 그림 없음). 내려받으면 1500×1000 PNG.
import { $, memo, listen, toast } from './kit.js';
import { chapters } from './data.js';
import { sound } from './sound.js?v=0100';

const W = 1500, H = 1000, X0 = 120, SEG = 252, BASE = 668, TW = SEG + 60, TH = 400, G = 340;
const INK = '#143335', TAU = Math.PI * 2;
const BOOK = '"Noto Serif KR Variable", Batang, serif';

function rng(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
function wash(c, stops, y0 = 0, y1 = G) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}

// 세계별 작은 그림. 좌표는 임시 canvas(TW×TH), 땅은 y=G.
const scenes = {
  ink(c, r, bridges) {
    c.fillStyle = 'rgba(214,200,160,.28)'; c.fillRect(0, 0, TW, TH);
    c.fillStyle = wash(c, [[0, 'rgba(52,92,94,.6)'], [1, 'rgba(120,160,158,.04)']], 110, G);
    poly(c, [[0, G], [0, 230], [34, 196], [72, 150], [112, 212], [152, 118], [204, 192], [252, 140], [TW, 224], [TW, G]]); c.fill();
    c.fillStyle = wash(c, [[0, 'rgba(22,60,62,.8)'], [1, 'rgba(60,100,100,.08)']], 210, G);
    poly(c, [[0, G], [0, 286], [44, 258], [92, 216], [142, 270], [192, 240], [242, 292], [TW, 268], [TW, G]]); c.fill();
    c.strokeStyle = 'rgba(20,60,62,.42)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = 20 + r() * 220, y = G - 8 - r() * 26; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 24 + r() * 30, y); c.stroke(); }
    // 먹다리: 손놀이에서 실제로 그은 선을 그대로 옮긴다.
    c.strokeStyle = 'rgba(8,28,30,.82)'; c.lineWidth = 4.5; c.lineJoin = 'round';
    for (const b of bridges) { c.beginPath(); b.forEach((p, i) => { const x = 16 + p[0] * 280, y = 236 + p[1] * 92; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
    c.strokeStyle = '#3a2a1c'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(244, G - 2); c.quadraticCurveTo(250, G - 46, 226, G - 78); c.stroke();
    for (let i = 0; i < 30; i++) { c.fillStyle = ['#eda325', '#f6c653', '#d98a1c'][i % 3]; c.globalAlpha = .9; c.beginPath(); c.arc(216 + (r() - .5) * 96, G - 100 + (r() - .5) * 52, 6 + r() * 7, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    c.fillStyle = '#8a5a2c'; c.fillRect(74, G - 9, 52, 6);
    c.strokeStyle = '#5d3b1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(118, G - 9); c.lineTo(118, G - 30); c.stroke();
    const g = c.createRadialGradient(118, G - 34, 1, 118, G - 34, 20);
    g.addColorStop(0, 'rgba(255,190,90,.95)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(118, G - 34, 20, 0, TAU); c.fill();
  },
  oil(c, r) {
    c.fillStyle = wash(c, [[0, '#1b2c68'], [.6, '#35589f'], [.86, '#d9963c'], [1, '#e9b04a']]); c.fillRect(0, 0, TW, TH);
    c.lineCap = 'round'; c.lineWidth = 4.2;
    for (const [cx, cy] of [[92, 104], [224, 150], [150, 220]]) for (let i = 0; i < 20; i++) {
      const rad = 14 + r() * 62, a = r() * TAU;
      c.strokeStyle = ['#7fb0dc', '#f3d06a', '#2b4a9a', '#cfe0f5'][i % 4]; c.globalAlpha = .78;
      c.beginPath(); c.arc(cx, cy, rad, a, a + .5 + r() * .5); c.stroke();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      const x = 30 + r() * 250, y = 40 + r() * 150, g = c.createRadialGradient(x, y, 1, x, y, 20);
      g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(1, 'rgba(255,225,120,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 20, 0, TAU); c.fill();
      c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill();
    }
    c.fillStyle = '#1f3f5c'; c.beginPath(); c.ellipse(150, G + 26, 190, 76, 0, 0, TAU); c.fill();
    c.fillStyle = '#17503f';
    for (const [x, h] of [[54, 130], [266, 96]]) { c.beginPath(); c.moveTo(x - 15, G - 18); c.quadraticCurveTo(x - 20, G - h * .5, x, G - h); c.quadraticCurveTo(x + 20, G - h * .5, x + 15, G - 18); c.fill(); }
    c.fillStyle = '#efe3c8'; poly(c, [[168, G - 30], [176, G - 82], [196, G - 82], [204, G - 30]]); c.fill();
    c.strokeStyle = '#f7ecd2'; c.lineWidth = 3;
    for (const a of [.5, 2.07, 3.64, 5.21]) { c.beginPath(); c.moveTo(186, G - 84); c.lineTo(186 + Math.cos(a) * 34, G - 84 + Math.sin(a) * 34); c.stroke(); }
    for (let i = 0; i < 9; i++) { const x = 30 + i * 28 + r() * 10, y = G - 14 - r() * 20; c.fillStyle = '#f1bb24'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.fillStyle = '#6b3d14'; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
  },
  reef(c, r) {
    c.fillStyle = wash(c, [[0, '#2aa39d'], [1, '#0c5460']]); c.fillRect(0, 0, TW, TH);
    c.fillStyle = 'rgba(255,255,255,.08)';
    for (const x of [30, 110, 196]) { poly(c, [[x, 0], [x + 46, 0], [x - 14, G], [x - 70, G]]); c.fill(); }
    c.strokeStyle = 'rgba(230,255,250,.72)'; c.lineWidth = 2;
    c.beginPath(); c.arc(156, G, 122, Math.PI, 0); c.stroke();
    for (const k of [.36, .72]) { c.beginPath(); c.ellipse(156, G, 122 * k, 122, 0, Math.PI, 0); c.stroke(); }
    for (const k of [.45, .8]) { const y = G - 122 * k, half = 122 * Math.sqrt(1 - k * k); c.beginPath(); c.moveTo(156 - half, y); c.quadraticCurveTo(156, y + 12, 156 + half, y); c.stroke(); }
    c.lineCap = 'round'; c.lineWidth = 6;
    for (let i = 0; i < 6; i++) {
      const x = 22 + i * 52 + r() * 16, h = 60 + r() * 80;
      c.strokeStyle = i % 2 ? '#2fbf8f' : '#187a62';
      c.beginPath(); c.moveTo(x, G); c.bezierCurveTo(x - 16, G - h * .35, x + 18, G - h * .65, x - 4, G - h); c.stroke();
    }
    c.strokeStyle = 'rgba(232,255,250,.85)'; c.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(20 + r() * 270, 50 + r() * 240, 3 + r() * 7, 0, TAU); c.stroke(); }
    c.fillStyle = '#f39a7a'; c.beginPath(); c.arc(232, 96, 22, 0, TAU); c.fill();
    c.fillStyle = '#23978f'; c.beginPath(); c.arc(242, 88, 20, 0, TAU); c.fill();
  },
  rain(c, r) {
    c.fillStyle = wash(c, [[0, '#33294f'], [.62, '#6a567c'], [1, '#b47a6a']]); c.fillRect(0, 0, TW, TH);
    let x = 4;
    for (let i = 0; i < 6; i++) {
      const w = 40 + r() * 22, h = 110 + r() * 110;
      c.fillStyle = ['#2a2746', '#34305a', '#231f3d'][i % 3]; c.fillRect(x, G - h, w, h);
      poly(c, [[x - 3, G - h], [x + w / 2, G - h - 22], [x + w + 3, G - h]]); c.fill();
      c.fillStyle = '#f6c453';
      for (let k = 0; k < 4; k++) if (r() > .32) c.fillRect(x + 8 + (k % 2) * (w - 26), G - h + 22 + Math.floor(k / 2) * 40, 10, 15);
      x += w + 4;
    }
    c.strokeStyle = '#1b1830'; c.lineWidth = 3; c.beginPath(); c.moveTo(214, G); c.lineTo(214, G - 70); c.stroke();
    const g = c.createRadialGradient(214, G - 76, 1, 214, G - 76, 30);
    g.addColorStop(0, 'rgba(255,214,130,.95)'); g.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = g; c.beginPath(); c.arc(214, G - 76, 30, 0, TAU); c.fill();
    c.fillStyle = '#f2b632'; c.beginPath(); c.moveTo(66, G - 34); c.bezierCurveTo(66, G - 70, 130, G - 70, 130, G - 34); c.closePath(); c.fill();
    c.strokeStyle = '#6d4520'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(98, G - 36); c.lineTo(98, G - 6); c.stroke();
    c.strokeStyle = 'rgba(222,228,250,.5)'; c.lineWidth = 1.5; c.lineCap = 'round';
    for (let i = 0; i < 34; i++) { const rx = r() * TW + 20, ry = r() * (G - 20); c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 6, ry + 30); c.stroke(); }
  },
  snow(c, r) {
    c.fillStyle = wash(c, [[0, '#22396a'], [.6, '#5f86b0'], [1, '#d3e6ec']]); c.fillRect(0, 0, TW, TH);
    for (let k = 0; k < 3; k++) for (let x = 0; x < TW; x += 6) {
      const top = 34 + k * 30 + Math.sin(x * .03 + k * 2) * 22, tall = 70 + Math.sin(x * .05 + k) * 26;
      const g = c.createLinearGradient(0, top, 0, top + tall);
      g.addColorStop(0, 'rgba(120,255,205,0)'); g.addColorStop(.3, 'rgba(120,255,205,' + (.34 - k * .07) + ')'); g.addColorStop(1, 'rgba(150,120,255,0)');
      c.fillStyle = g; c.fillRect(x, top, 7, tall);
    }
    for (const [mx, mh, mw] of [[70, 150, 90], [176, 190, 110], [270, 130, 80]]) {
      c.fillStyle = '#eaf3f7'; poly(c, [[mx - mw, G], [mx, G - mh], [mx + mw, G]]); c.fill();
      c.fillStyle = '#a9c6dc'; poly(c, [[mx, G - mh], [mx + mw, G], [mx + mw * .25, G]]); c.fill();
    }
    c.fillStyle = '#1f3b5c';
    for (let i = 0; i < 6; i++) { const px = 16 + i * 54 + r() * 14, ph = 34 + r() * 22; for (let k = 0; k < 3; k++) { poly(c, [[px - 13 + k * 3, G - k * ph * .3], [px, G - ph * (.5 + k * .25)], [px + 13 - k * 3, G - k * ph * .3]]); c.fill(); } }
    c.fillStyle = 'rgba(200,232,242,.7)'; c.fillRect(0, G - 12, TW, 12);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(40, G - 4); c.quadraticCurveTo(150, G - 22, 262, G - 5); c.stroke();
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + .3, R = 26, fx = 238, fy = 92;
      c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * R, fy + Math.sin(a) * R);
      for (const side of [-1, 1]) { const bx = fx + Math.cos(a) * R * .55, by = fy + Math.sin(a) * R * .55; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + side) * R * .32, by + Math.sin(a + side) * R * .32); }
    }
    c.stroke();
  }
};

export function initCard(lands) {
  const cv = $('card'), c = cv.getContext('2d');
  const temp = document.createElement('canvas'), t = temp.getContext('2d');
  temp.width = TW; temp.height = TH;
  const seal = new Image(); seal.src = 'seal.svg';
  const sheets = {};
  let dirty = true, near = false, drawing = false, again = false;

  function patch(i, x) {
    const id = chapters[i].id;
    t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; t.globalCompositeOperation = 'source-over';
    t.clearRect(0, 0, TW, TH);
    scenes[id](t, rng(11 + i * 97), id === 'ink' ? lands.bridges : null);
    // 수채화처럼 가장자리를 풀어 준다.
    t.globalCompositeOperation = 'destination-in';
    let g = t.createLinearGradient(0, 0, TW, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.14, '#000'); g.addColorStop(.86, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = g; t.fillRect(0, 0, TW, TH);
    g = t.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.2, '#000'); g.addColorStop(G / TH, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = g; t.fillRect(0, 0, TW, TH);
    c.drawImage(temp, x - 30, BASE - G);
  }

  async function draw() {
    if (drawing) { again = true; return; }
    drawing = true;
    const walked = chapters.map(ch => lands.visited.has(ch.id)), count = walked.filter(Boolean).length;
    const lit = chapters.reduce((n, ch) => n + (lands.lights[ch.id] || 0), 0);
    const line = count === 5 ? '걸어온 길이 한 폭의 풍경이 되었습니다.' : count ? '걸은 자리는 그림이 되고, 걷지 않은 곳은 아직 종이입니다.' : '아무도 걷지 않은 곳은 아직 종이다.';
    const day = new Date(), date = day.getFullYear() + '. ' + (day.getMonth() + 1) + '. ' + day.getDate() + '.';
    const tally = '걸은 그림 ' + count + ' / 5　·　밝힌 빛 ' + lit + ' / 15';
    const words = '다섯 그림을 걷는 여울' + line + tally + chapters.map(ch => ch.title).join('') + '아직 종이편지';
    try { await Promise.all([document.fonts.load('500 28px ' + BOOK, words), document.fonts.load('600 60px Cormorant', 'NOWHERE')]); } catch {}
    const last = lands.visited.has(chapters[lands.world].id) ? lands.world : walked.lastIndexOf(true);
    if (last >= 0) {
      const id = chapters[last].id;
      if (!sheets[id]) { sheets[id] = new Image(); sheets[id].src = 'media/yeoul/' + id + '.webp'; }
      if (!sheets[id].complete) await new Promise(r => { sheets[id].onload = sheets[id].onerror = r; });
    }
    if (!seal.complete) await new Promise(r => { seal.onload = seal.onerror = r; });

    const r = rng(7);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    c.fillStyle = '#f7efd9'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() > .5 ? 'rgba(120,96,52,.05)' : 'rgba(255,255,255,.09)'; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    const edge = c.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 950);
    edge.addColorStop(0, 'rgba(158,129,77,0)'); edge.addColorStop(1, 'rgba(158,129,77,.2)');
    c.fillStyle = edge; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(158,129,77,.6)'; c.lineWidth = 1.5; c.strokeRect(36, 36, W - 72, H - 72);
    c.lineWidth = .8; c.strokeRect(46, 46, W - 92, H - 92);

    c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.font = '600 62px Cormorant, Georgia, serif';
    if ('letterSpacing' in c) c.letterSpacing = '11px';
    c.fillText('NOWHERE', X0, 164);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.font = '500 28px ' + BOOK; c.fillText('다섯 그림을 걷는 여울', X0 + 2, 214);
    c.textAlign = 'right';
    c.font = '24px Georgia, serif'; c.fillText(date, W - X0, 150);
    c.font = '500 22px ' + BOOK; c.fillStyle = '#975030'; c.fillText(tally, W - X0, 192);

    walked.forEach((yes, i) => { if (yes) patch(i, X0 + i * SEG); });

    // 걸어온 먹선: 걸은 세계까지만 진하게, 그 뒤는 점선
    const reach = walked.lastIndexOf(true), endX = reach < 0 ? X0 + 40 : X0 + (reach + 1) * SEG - 26;
    c.lineCap = 'round'; c.strokeStyle = INK;
    let px = X0 - 34, py = BASE;
    for (let x = X0 - 34; x <= endX; x += 14) {
      const y = BASE + Math.sin(x * .011) * 5 + Math.sin(x * .037) * 2.2;
      c.lineWidth = 3 + Math.sin(x * .05) * 1.4 + r() * 1.2;
      c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
      px = x; py = y;
    }
    c.fillStyle = 'rgba(20,51,53,.34)';
    for (let x = endX + 22; x < W - X0 + 30; x += 22) { c.beginPath(); c.arc(x, BASE + Math.sin(x * .011) * 5, 2, 0, TAU); c.fill(); }
    if (last >= 0) {
      const size = 150, sx = X0 + last * SEG + SEG * .5 - size / 2;
      c.fillStyle = 'rgba(20,51,53,.2)'; c.beginPath(); c.ellipse(sx + size / 2, BASE + 3, 44, 7, 0, 0, TAU); c.fill();
      c.drawImage(sheets[chapters[last].id], 0, 0, 160, 160, sx, BASE - size * .9, size, size);
    }

    c.textAlign = 'center';
    chapters.forEach((ch, i) => {
      const cx = X0 + i * SEG + SEG / 2;
      c.font = '500 25px ' + BOOK;
      c.fillStyle = walked[i] ? INK : 'rgba(20,51,53,.38)';
      c.fillText(walked[i] ? ch.title : '아직 종이', cx, BASE + 64);
      const n = lands.lights[ch.id] || 0;
      for (let k = 0; k < 3; k++) {
        c.save(); c.translate(cx + (k - 1) * 26, BASE + 98); c.rotate(Math.PI / 4);
        if (k < n) { c.fillStyle = '#c9922e'; c.fillRect(-6, -6, 12, 12); }
        else { c.strokeStyle = 'rgba(158,129,77,.7)'; c.lineWidth = 1.2; c.strokeRect(-5.5, -5.5, 11, 11); }
        c.restore();
      }
    });

    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = '500 30px ' + BOOK; c.fillText(line, X0, 884);
    c.font = '18px Georgia, serif'; c.fillStyle = 'rgba(20,51,53,.55)'; c.fillText('hapre0701.github.io/nowhere-demo', X0 + 2, 926);
    if (memo.get('letter', false)) {
      // 단추의 편지를 받았다면 소인이 찍힌다.
      c.save(); c.translate(1150, 872); c.rotate(-.16);
      c.strokeStyle = 'rgba(171,56,35,.62)'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 37, 0, TAU); c.stroke();
      for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(52, k * 13); c.bezierCurveTo(72, k * 13 - 8, 92, k * 13 + 8, 116, k * 13); c.stroke(); }
      c.fillStyle = 'rgba(171,56,35,.8)'; c.textAlign = 'center'; c.font = '600 21px ' + BOOK; c.fillText('편지', 0, 8);
      c.restore();
    }
    if (seal.naturalWidth) { c.save(); c.translate(1332, 872); c.rotate(-.09); c.drawImage(seal, -48, -48, 96, 96); c.restore(); }

    $('cardline').textContent = '다섯 그림 중 ' + count + '곳을 걸었고, 빛 ' + lit + '개를 밝혔어요.' + (count === 5 ? ' 길이 모두 이어졌습니다.' : ' 걷지 않은 곳은 아직 빈 종이로 남아 있어요.');
    drawing = false;
    if (again) { again = false; return draw(); }
    dirty = false;
  }
  const refresh = () => { dirty = true; if (near) draw(); };
  listen('walked', refresh);
  listen('world', refresh);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && dirty) draw(); }, { rootMargin: '60% 0px' }).observe($('demo'));

  $('keep').onclick = async () => {
    await draw();
    cv.toBlob(blob => {
      if (!blob) { toast('엽서를 만들지 못했어요. 다시 한 번 눌러 주세요.'); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'NOWHERE_postcard.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      sound.play('seal');
      toast('엽서를 내려받았어요. 오늘 걸은 길이 담겨 있습니다.');
    }, 'image/png');
  };
}
