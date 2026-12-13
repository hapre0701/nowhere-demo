// 소리: 세계별 주제곡(파일)과 효과음(브라우저에서 바로 합성, 녹음 파일 없음).
// 볼륨은 Web Audio의 gain으로 조절한다. iOS는 <audio>의 volume을 바꿀 수 없기 때문이다.
import { memo, emit } from './kit.js';

const AC = window.AudioContext || window.webkitAudioContext;
const MUSIC = .5, SFX = .5;
// 곡마다 잰 크기(LUFS)를 -16.2에 맞추는 보정값.
const trim = { ink: .94, oil: 1.06, reef: .96, rain: 1.02, snow: .94 };
const tracks = new Map();
let ctx = null, musicBus = null, sfxBus = null, noise = null;
let on = false, hushed = false, wanted = '', armed = 0;

function boot() {
  if (ctx || !AC) return;
  ctx = new AC();
  musicBus = ctx.createGain(); musicBus.gain.value = MUSIC; musicBus.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = SFX; sfxBus.connect(ctx.destination);
  const length = Math.floor(ctx.sampleRate * 1.5);
  noise = ctx.createBuffer(1, length, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < length; i++) d[i] = Math.random() * 2 - 1;
}
function track(id) {
  let t = tracks.get(id);
  if (!t) {
    const el = new Audio();
    el.preload = 'none';
    el.loop = true;
    el.src = 'media/' + id + '.mp3';
    const gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(el).connect(gain);
    gain.connect(musicBus);
    t = { el, gain, timer: 0 };
    tracks.set(id, t);
  }
  return t;
}
function fade(t, to, seconds) {
  const g = t.gain.gain, now = ctx.currentTime;
  if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now);
  else { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); }
  g.linearRampToValueAtTime(to, now + seconds);
  clearTimeout(t.timer);
  if (!to) t.timer = setTimeout(() => t.el.pause(), seconds * 1000 + 80);
}
function mix() {
  if (!ctx) return;
  const want = on && !hushed ? wanted : '';
  for (const [id, t] of tracks) if (id !== want && !t.el.paused) fade(t, 0, hushed || !on ? .3 : 1.3);
  if (!want) return;
  const t = track(want);
  clearTimeout(t.timer);
  if (t.el.paused) {
    t.el.play().catch(() => {
      // 브라우저가 재생을 막았다면 꺼진 상태로 되돌리고 다시 누르게 한다.
      if (wanted === want && t.el.paused && on) { on = false; emit('sound', { on, blocked: true }); mix(); }
    });
  }
  fade(t, trim[want] || 1, 1.5);
}

// ---------- 효과음 합성 ----------
const pent = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.5];
function tone(type, t, f0, f1, glide, attack, decay, peak) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay);
  o.connect(g); g.connect(sfxBus);
  o.start(t); o.stop(t + attack + decay + .05);
}
function hiss(t, type, f0, f1, q, attack, decay, peak) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay);
  s.connect(f); f.connect(g); g.connect(sfxBus);
  s.start(t, Math.random()); s.stop(t + attack + decay + .05);
}
const fx = {
  // 물방울: 위로 휘는 짧은 사인파
  drop(t, p = .5) { tone('sine', t, 420 + 260 * p, 1150 + 520 * p, .07, .004, .22, .5); tone('sine', t + .09, 720 + 200 * p, 1500, .05, .003, .12, .16); },
  // 먹이 번지는 소리, 붓이 스치는 소리
  ink(t) { hiss(t, 'bandpass', 480, 1700, .7, .05, .42, .22); },
  brush(t) { hiss(t, 'bandpass', 950, 380, .9, .05, .34, .16); },
  // 등불: 부드러운 종
  lantern(t, n = 0) { const f = pent[5 + n] || pent[5]; tone('sine', t, f, f, .01, .008, 1.5, .28); tone('sine', t, f * 2.76, f * 2.76, .01, .005, .7, .06); tone('triangle', t, f / 2, f / 2, .01, .02, .9, .08); },
  wind(t) { hiss(t, 'bandpass', 260, 900, .6, .35, .8, .2); },
  // 조개: 마림바 같은 음
  note(t, n = 0) { const f = pent[3 + n] || pent[3]; tone('sine', t, f, f, .01, .004, .7, .34); tone('sine', t, f * 4, f * 4, .01, .003, .12, .07); },
  // 우산에 닿는 빗방울
  tick(t, p = .5) { const f = 1500 + 1700 * p; tone('sine', t, f, f * .7, .04, .002, .05, .09); hiss(t, 'highpass', 3000, 5200, .5, .002, .03, .05); },
  // 단추의 방울
  bell(t) { for (const k of [0, .09]) { tone('sine', t + k, 2093, 2093, .01, .002, .5, .15); tone('sine', t + k, 2645, 2645, .01, .002, .34, .12); tone('sine', t + k, 3136, 3136, .01, .002, .24, .06); } },
  // 얼음을 긋는 날
  ice(t) { hiss(t, 'bandpass', 5200, 3400, 6, .01, .16, .16); tone('sine', t + .02, 2349, 2349, .01, .003, .7, .09); },
  frost(t) { hiss(t, 'bandpass', 6000, 7600, 3, .2, .7, .06); tone('sine', t + .3, 2349, 2349, .01, .003, .9, .1); tone('sine', t + .42, 3520, 3520, .01, .003, .6, .06); },
  pop(t, p = .5) { tone('sine', t, 620 + 500 * p, 240, .06, .003, .07, .2); },
  bubbles(t) { for (let i = 0; i < 5; i++) fx.pop(t + i * .07 + Math.random() * .03, Math.random()); },
  hop(t) { tone('sine', t, 190, 95, .09, .004, .11, .3); },
  step(t) { tone('triangle', t, 330, 250, .03, .002, .04, .05); },
  // 도장, 달성, 종이
  seal(t) { tone('sine', t, 120, 58, .12, .004, .2, .5); hiss(t, 'lowpass', 900, 300, .5, .003, .07, .2); },
  chime(t) { [0, 2, 3, 5].forEach((n, i) => fx.lantern(t + i * .12, n)); },
  page(t) { hiss(t, 'lowpass', 2600, 700, .4, .01, .2, .12); },
  rain(t) { hiss(t, 'highpass', 2400, 3800, .4, .2, .9, .1); },
  hush(t) { tone('sine', t, 196, 98, .6, .05, .9, .26); hiss(t, 'lowpass', 500, 160, .5, .08, .8, .14); }
};
// 같은 소리가 너무 촘촘히 겹치지 않게 하는 최소 간격(ms).
const gap = { tick: 45, step: 110, pop: 80, wind: 900, ink: 150, brush: 220, ice: 160, drop: 60 };
const last = {};

export const sound = {
  get on() { return on; },
  get wish() { return memo.get('sound', null); },
  // 켤 때는 반드시 사용자의 클릭·키 입력 안에서 부른다.
  enable(value) {
    on = !!value;
    memo.set('sound', on);
    if (on) {
      boot();
      armed = performance.now();
      if (!ctx) on = false;
      else if (ctx.state !== 'running') ctx.resume();
    }
    emit('sound', { on });
    mix();
  },
  score(id) { if (wanted !== id) { wanted = id; mix(); } },
  hush(value) { if (hushed !== value) { hushed = value; mix(); } },
  play(name, a, b) {
    if (!on || hushed || !ctx || !fx[name]) return;
    const now = performance.now();
    // 막 켠 직후에는 아직 깨어나는 중일 수 있으니 잠깐은 예약을 허락한다.
    if (ctx.state !== 'running' && now - armed > 600) return;
    if (gap[name] && now - (last[name] || 0) < gap[name]) return;
    last[name] = now;
    fx[name](ctx.currentTime + .005, a, b);
  },
  stop() { for (const t of tracks.values()) { clearTimeout(t.timer); t.el.pause(); } }
};
