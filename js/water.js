// 표지 '새벽 나루'. 그림 속 물에 진짜 물결이 인다: 포인터가 스치면 파문이 퍼지고, 은행잎이 떨어진 자리에도 인다.
// 물결 계산은 작은 격자에서 CPU로 하고(확장 기능이 필요 없다), WebGL은 그 결과로 그림을 굴절시켜 그리기만 한다.
import { $, clamp, lerp, rand, reduced, lite, ticker } from './kit.js';
import { sound } from './sound.js?v=0100';

// 그림(가로·세로)마다 물이 시작되는 높이와, 물결이 닿지 않아야 할 뗏목·여울·등불·풀의 자리. 단위는 그림의 0~1.
const MASK = {
  wide: { top: [.695, .78], flat: 3.8, raft: [.672, .835, .17, .052], body: [.682, .73, .08, .12], post: [.778, .775, .04, .075], grass: [1, 1, 1.77], canopy: [.36, 1.02, .03, .42] },
  tall: { top: [.672, .745], flat: 2.6, raft: [.56, .772, .25, .034], body: [.56, .705, .11, .07], post: [.735, .732, .055, .045], grass: [.16, .5, .578], canopy: [.2, 1, .4, .56] }
};
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uImg,uRip;
uniform vec4 uFit,uRaft,uBody,uPost;
uniform vec2 uTop;
uniform vec3 uGrass;
uniform float uTime;
varying vec2 vUv;
float hole(vec2 uv,vec4 e){return smoothstep(.85,1.3,length((uv-e.xy)/e.zw));}
void main(){
  vec2 uv=vUv*uFit.xy+uFit.zw;
  float m=smoothstep(uTop.x,uTop.y,uv.y)*hole(uv,uRaft)*hole(uv,uBody)*hole(uv,uPost);
  m*=1.-smoothstep(-.02,.02,dot(uv,uGrass.xy)-uGrass.z);
  m*=step(0.,uv.x)*step(uv.x,1.)*step(uv.y,1.);
  if(m<.003){gl_FragColor=vec4(0.);return;}
  float depth=clamp((uv.y-uTop.x)/(1.-uTop.x),0.,1.);
  vec2 g=(texture2D(uRip,vec2(uv.x,pow(depth,.8))).rg-.5)*2.;
  float amb=sin(uv.x*70.+uTime*1.1+depth*9.)*sin(depth*46.-uTime*.8);
  vec2 off=g*vec2(.012,.02)+vec2(amb*.0007,amb*.0011)*(.4+depth);
  vec3 col=texture2D(uImg,uv+off*m).rgb;
  float lit=dot(g,vec2(-.45,-.9));
  col+=vec3(1.,.95,.78)*pow(max(lit,0.),1.4)*.85*m;
  col-=vec3(.06,.15,.16)*max(-lit,0.)*1.1*m;
  gl_FragColor=vec4(col*m,m);
}`;

export function initWater() {
  const cover = $('top'), img = $('dawn'), glc = $('water'), leafCanvas = $('breeze'), hint = $('waterHint');
  const brush = leafCanvas.getContext('2d');
  if (!brush) return;
  const leafShape = new Path2D('M0 3 Q-2 0 -8 -2 Q-6 -7 -3 -7 L-1 -8 L0 -5 L1 -8 Q6 -7 8 -2 Q2 0 0 3');
  let gl = null, uni = null, texImg = null, texRip = null, painted = '';
  let cw = 0, ch = 0, fit = [1, 1, 0, 0], mask = MASK.wide, ok = false;
  let GW = 0, GH = 0, a = null, b = null, pix = null, lively = 0, maxDpr = 1.5;
  let visible = false, last = null, nextBob = 2, slow = 0, frames = 0, touched = false;
  const leaves = [], rings = [];

  function setupGl() {
    try { gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); } catch { gl = null; }
    if (!gl) return;
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    uni = {};
    for (const n of ['uImg', 'uRip', 'uFit', 'uRaft', 'uBody', 'uPost', 'uTop', 'uGrass', 'uTime']) uni[n] = gl.getUniformLocation(prog, n);
    const texture = unit => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    texImg = texture(0); texRip = texture(1);
    gl.uniform1i(uni.uImg, 0); gl.uniform1i(uni.uRip, 1);
    gl.clearColor(0, 0, 0, 0);
    glc.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; glc.hidden = true; });
  }

  function layout() {
    cw = cover.clientWidth; ch = cover.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    leafCanvas.width = Math.floor(cw * dpr); leafCanvas.height = Math.floor(ch * dpr);
    brush.setTransform(dpr, 0, 0, dpr, 0, 0);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    ok = !!iw && !reduced.matches;
    if (!iw) return;
    mask = /mobile/.test(img.currentSrc) ? MASK.tall : MASK.wide;
    const pos = getComputedStyle(img).objectPosition.split(' ').map(v => { const n = parseFloat(v); return isNaN(n) ? .5 : n / 100; });
    const s = Math.max(cw / iw, ch / ih), dw = iw * s, dh = ih * s;
    fit = [cw / dw, ch / dh, -(cw - dw) * pos[0] / dw, -(ch - dh) * (pos[1] == null ? .5 : pos[1]) / dh];
    const gw = lite() ? 128 : 192, gh = clamp(Math.round(gw * (1 - mask.top[0]) * ih / iw * mask.flat), 48, 256);
    if (gw !== GW || gh !== GH) {
      GW = gw; GH = gh;
      a = new Float32Array(GW * GH); b = new Float32Array(GW * GH);
      pix = new Uint8Array(GW * GH * 4).fill(128);
      for (let i = 3; i < pix.length; i += 4) pix[i] = 255;
      lively = 2;
    }
    if (!leaves.length) for (let i = 0; i < (lite() ? 11 : 18); i++) leaves.push(spawn({}, true));
    if (!gl) return;
    glc.width = Math.floor(cw * dpr); glc.height = Math.floor(ch * dpr);
    gl.viewport(0, 0, glc.width, glc.height);
    if (painted !== img.currentSrc) {
      try {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texImg);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        painted = img.currentSrc;
      } catch { gl = null; glc.hidden = true; return; }
    }
    gl.uniform4fv(uni.uFit, fit);
    gl.uniform4fv(uni.uRaft, mask.raft); gl.uniform4fv(uni.uBody, mask.body); gl.uniform4fv(uni.uPost, mask.post);
    gl.uniform2fv(uni.uTop, mask.top); gl.uniform3fv(uni.uGrass, mask.grass);
  }

  // 화면 좌표 → 그림 좌표(0~1) → 물결 격자 좌표
  const toImage = (x, y) => { const r = cover.getBoundingClientRect(); return [(x - r.left) / cw * fit[0] + fit[2], (y - r.top) / ch * fit[1] + fit[3]]; };
  const toScreen = (u, v) => [(u - fit[2]) / fit[0] * cw, (v - fit[3]) / fit[1] * ch];
  function toGrid(u, v) {
    if (u < 0 || u > 1 || v > 1 || v <= mask.top[0]) return null;
    return [u * GW, Math.pow((v - mask.top[0]) / (1 - mask.top[0]), .8) * GH];
  }
  function poke(gx, gy, radius, amount) {
    const x0 = Math.max(1, Math.floor(gx - radius)), x1 = Math.min(GW - 2, Math.ceil(gx + radius));
    const y0 = Math.max(1, Math.floor(gy - radius)), y1 = Math.min(GH - 2, Math.ceil(gy + radius));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = ((x - gx) * (x - gx) + (y - gy) * (y - gy)) / (radius * radius);
      if (d < 1) a[y * GW + x] += amount * (1 - d) * (1 - d);
    }
    lively = 420;
  }
  function drop(u, v, radius, amount) {
    const g = toGrid(u, v);
    if (g) poke(g[0], g[1], radius, amount);
  }
  function step() {
    for (let y = 1; y < GH - 1; y++) {
      let i = y * GW + 1;
      for (let x = 1; x < GW - 1; x++, i++) b[i] = ((a[i - 1] + a[i + 1] + a[i - GW] + a[i + GW]) * .5 - b[i]) * .985;
    }
    const t = a; a = b; b = t;
  }
  function bake() {
    for (let y = 1; y < GH - 1; y++) {
      let i = y * GW + 1;
      for (let x = 1; x < GW - 1; x++, i++) {
        const o = i * 4;
        pix[o] = 128 + clamp((a[i + 1] - a[i - 1]) * 88, -127, 127);
        pix[o + 1] = 128 + clamp((a[i + GW] - a[i - GW]) * 88, -127, 127);
      }
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texRip);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, pix);
  }

  function spawn(l, anywhere) {
    const c = mask.canopy;
    l.u0 = rand(c[0], c[1]); l.v0 = rand(c[2], c[3]);
    l.u1 = l.u0 - rand(.03, .24); l.v1 = rand(mask.top[1] - .02, .985);
    l.q = anywhere ? rand() : 0; l.dur = rand(7, 13); l.sway = rand(1.5, 3.2); l.ph = rand(0, 6.28);
    l.size = rand(.45, 1); l.tone = Math.random() > .5 ? '#eda325' : '#ffdf79';
    l.spin = rand(.6, 1.4) * (Math.random() > .5 ? 1 : -1); l.rest = 0;
    return l;
  }
  function drawLeaves(dt, t) {
    brush.clearRect(0, 0, cw, ch);
    const narrow = cw < 600 ? .8 : 1;
    for (const l of leaves) {
      if (l.rest) { l.rest += dt / 1200; if (l.rest >= 1) { spawn(l); continue; } }
      else {
        l.q += dt / 1000 / l.dur;
        if (l.q >= 1) { l.q = 1; l.rest = .001; landed(l.u1, l.v1); }
      }
      const u = lerp(l.u0, l.u1, l.q) + (l.rest ? 0 : Math.sin(l.q * l.sway * 6.28 + l.ph) * .016);
      const [x, y] = toScreen(u, lerp(l.v0, l.v1, Math.pow(l.q, 1.2)));
      if (x < -20 || x > cw + 20 || y < -20 || y > ch + 20) continue;
      const near = lerp(.5, 1.15, clamp((lerp(l.v0, l.v1, l.q) - .3) / .7)) * l.size * narrow;
      brush.save();
      brush.translate(x, y);
      brush.globalAlpha = l.rest ? (1 - l.rest) * .8 : Math.min(1, l.q * 6) * .86;
      brush.rotate(l.rest ? l.ph : l.ph + t * l.spin);
      brush.scale(near, near * (l.rest ? .42 : .64 + .36 * Math.cos(t * 3 + l.ph)));
      brush.fillStyle = l.tone;
      brush.fill(leafShape);
      brush.restore();
    }
    // WebGL을 쓸 수 없을 때의 물결: 번지는 타원
    while (rings.length && t - rings[0].t > 2.2) rings.shift();
    for (const r of rings) {
      const s = (t - r.t) / 2.2;
      brush.beginPath(); brush.ellipse(r.x, r.y, 4 + 90 * s, 1 + 17 * s, 0, 0, 6.3);
      brush.strokeStyle = 'rgba(251,240,177,' + .76 * (1 - s) + ')'; brush.stroke();
      brush.beginPath(); brush.ellipse(r.x, r.y + 1, 3 + 79 * s, .9 + 15 * s, 0, 1.2, 4.25);
      brush.strokeStyle = 'rgba(28,77,79,' + .48 * (1 - s) + ')'; brush.stroke();
    }
  }
  function landed(u, v) {
    if (gl) drop(u, v, 1.7, -1);
    else { const [x, y] = toScreen(u, v); rings.push({ x, y, t: performance.now() / 1000 }); }
  }

  const loop = ticker((dt, now) => {
    const t = now / 1000;
    drawLeaves(dt, t);
    if (!gl || !ok) return;
    if (t > nextBob) {
      // 뗏목이 살짝 흔들리며 내는 잔물결
      nextBob = t + rand(3.2, 5.4);
      const r = mask.raft, side = Math.random() > .5 ? 1 : -1;
      drop(r[0] + side * r[2] * .98, r[1] + r[3] * .5, 2, -.75);
    }
    if (lively > 0) {
      lively--;
      step();
      if (!lite()) step();
      bake();
    }
    gl.uniform1f(uni.uTime, t % 1000);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 느린 기기에서는 해상도를 낮춘다.
    if (++frames > 40) { slow = slow * .95 + dt * .05; if (slow > 27 && maxDpr > 1) { maxDpr = 1; slow = 16; frames = 0; layout(); } }
    else slow = 16;
  });
  const wake = () => loop.set(visible && !document.hidden && !reduced.matches);

  function trace(e, press) {
    if (!visible || !ok || reduced.matches) return;
    const [u, v] = toImage(e.clientX, e.clientY), g = toGrid(u, v);
    if (g && !touched) { touched = true; hint.classList.remove('on'); }
    if (!gl) {
      if (g && (press || !last || e.timeStamp - last.t > 210)) { const r = cover.getBoundingClientRect(); rings.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() / 1000 }); last = { t: e.timeStamp }; }
      if (g && press) sound.play('drop', Math.random());
      return;
    }
    if (g && press) { poke(g[0], g[1], 3.4, -3.2); sound.play('drop', Math.random()); }
    else if (g && last && last.x != null && e.timeStamp - last.t < 140) {
      const dx = g[0] - last.x, dy = g[1] - last.y, d = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(d / 1.4));
      const amount = -clamp(.3 + d * .1, .3, 1) / Math.sqrt(n);
      for (let i = 1; i <= n; i++) poke(last.x + dx * i / n, last.y + dy * i / n, 2.1, amount);
    }
    last = g ? { x: g[0], y: g[1], t: e.timeStamp } : null;
  }
  cover.addEventListener('pointermove', e => trace(e, false), { passive: true });
  cover.addEventListener('pointerdown', e => trace(e, true), { passive: true });
  cover.addEventListener('pointerleave', () => { last = null; }, { passive: true });

  setupGl();
  if (img.complete && img.naturalWidth) layout();
  img.addEventListener('load', layout);
  new ResizeObserver(layout).observe(cover);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(cover);
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', () => { layout(); wake(); if (reduced.matches) { brush.clearRect(0, 0, cw, ch); if (gl) gl.clear(gl.COLOR_BUFFER_BIT); } });
  setTimeout(() => { if (!touched && visible && !reduced.matches) hint.classList.add('on'); }, 2600);
  setTimeout(() => hint.classList.remove('on'), 9000);
}
