// Website mix. All effects come from CC0 recordings. See media/sounds.txt.
// Web Audio gives separate volume controls on phones as well as desktop.
import { memo, emit, clamp } from './kit.js';
import { clips } from './field.js?v=0100';

const AC = window.AudioContext || window.webkitAudioContext;
const read = (key, standard) => {
  const n = memo.get(key, standard);
  return Number.isFinite(n) ? clamp(n, 0, 100) : standard;
};
const level = {music:read('musicLevel', 46), fx:read('fxLevel', 58)};
const tracks = new Map(), voices = new Set();
const trim = { ink: .94, oil: 1.06, reef: .96, rain: 1.02, snow: .94 };
let ctx, musicBus, sfxBus, bank, loading;
let on = false, hushed = false, wanted = '', epoch = 0;

function boot() {
  if (ctx || !AC) return;
  try {
    ctx = new AC();
    musicBus = ctx.createGain();
    musicBus.gain.value = level.music / 100;
    musicBus.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = level.fx / 100;
    sfxBus.connect(ctx.destination);
  } catch { ctx = null; }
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
  const want = on && !hushed && level.music > 0 ? wanted : '';
  for (const [id, t] of tracks) if (id !== want && !t.el.paused) fade(t, 0, hushed || !on ? .12 : 1.3);
  if (!want) return;
  const t = track(want);
  clearTimeout(t.timer);
  if (t.el.paused) {
    t.el.play().catch(() => {
      // 브라우저가 재생을 막았다면 꺼진 상태로 되돌리고 다시 누르게 한다.
      if (wanted === want && t.el.paused && on && !hushed) blocked();
    });
  }
  fade(t, trim[want] || 1, 1.5);
}

// Fetch once, and only when the listener asks for sound. Offsets are in
// source seconds, even when a music-box tine plays at a different pitch.
function prepare() {
  if (!loading) loading = fetch('media/field.wav?v=0100').then(response => {
    if (!response.ok) throw Error('Field recording unavailable');
    return response.arrayBuffer();
  }).then(data => ctx.decodeAudioData(data)).then(buffer => { bank = buffer; return buffer; })
    .catch(() => { loading = null; return null; });
  return loading;
}
function one(sample, speed = 1, gain = 1, wait = 0) {
  if (!bank || !on || hushed || !level.fx || voices.size >= 12) return;
  const [from, duration] = clips[sample];
  const voice = ctx.createBufferSource(), amp = ctx.createGain();
  voice.buffer = bank;
  voice.playbackRate.value = speed;
  amp.gain.value = gain;
  voice.connect(amp);
  amp.connect(sfxBus);
  voices.add(voice);
  voice.onended = () => { voices.delete(voice); voice.disconnect(); amp.disconnect(); };
  voice.start(ctx.currentTime + .005 + wait, from, duration);
}
function stopEffects() {
  epoch++;
  if (!ctx) return;
  const t = ctx.currentTime;
  sfxBus.gain.cancelScheduledValues(t);
  sfxBus.gain.setTargetAtTime(0, t, .006);
  for (const node of voices) node.stop(t + .035);
}
function blocked() {
  on = false;
  stopEffects();
  mix();
  emit('sound', { on, blocked: true });
}
function key(n, amp = 1, delay = 0) {
  const pitch = n > 78 ? 81 : 76;
  one('pin_' + pitch, Math.pow(2, (n - pitch) / 12), amp, delay);
}
const fx = {
  drop: (x = .5) => one('drop', .87 + .26 * x),
  ink: () => one('water', .95),
  brush: () => one('brush', 1, .82),
  lantern: (n = 0) => key([74, 76, 78, 81, 83][n] || 74),
  wind: () => one('leaf', .83),
  note: (n = 0) => key([69, 71, 74, 76, 78][n] || 69),
  tick: (x = .5) => one('tick', 1.1 + x * .58, .64),
  bell: () => one('jingle'),
  ice: () => one('skate1', 1.16),
  frost: () => { one('bed_frost'); key(86, .53, .12); key(90, .41, .26); },
  pop: (x = .5) => one(x > .5 ? 'bubble1' : 'bubble0', .8 + x * .54, .88),
  bubbles: () => { one('bubble0'); one('bubble1', 1.15, .8, .12); one('bubble0', 1.44, .61, .206); },
  hop: () => one('jump'),
  step: () => one('grass1', .92 + .15 * Math.random(), .52),
  seal: () => one('wood1', .92),
  chime: () => [74, 78, 81, 86].forEach((n, i) => key(n, .78, i * .14)),
  page: () => one('page'),
  rain: () => one('bed_rain'),
  hush: () => one('leaf', .72, .76),
  duckling: () => one('peep0'),
  mallard: () => one('mallard1')
};
const gap = { tick: 60, step: 120, pop: 90, wind: 900, ink: 240, brush: 220, ice: 180,
  drop: 90, page: 85, bell: 245, duckling: 355, mallard: 425, frost: 400, bubbles: 195 };
const last = {};

export const sound = {
  get on() { return on; },
  get wish() { return memo.get('sound', null); },
  get level() { return { ...level }; },
  volume(kind, amount) {
    if (!(kind === 'music' || kind === 'fx') || !Number.isFinite(amount)) return;
    const silent = level[kind] === 0;
    level[kind] = clamp(amount, 0, 100);
    memo.set(kind + 'Level', level[kind]);
    if (!ctx || !on) return;
    const bus = kind === 'music' ? musicBus : sfxBus;
    bus.gain.setTargetAtTime(level[kind] / 100, ctx.currentTime, .024);
    if (kind === 'music' && silent !== !level[kind]) mix();
    if (kind === 'fx' && silent && level.fx) prepare();
  },
  enable(value) {
    on = !!value;
    if (on) {
      boot();
      if (!ctx) { blocked(); return; }
      if (ctx.state !== 'running') ctx.resume().catch(() => { if (on) blocked(); });
      if (level.fx) prepare();
      sfxBus.gain.setTargetAtTime(level.fx / 100, ctx.currentTime, .02);
    } else stopEffects();
    memo.set('sound', on);
    emit('sound', { on });
    mix();
  },
  score(id) { if (wanted !== id) { wanted = id; mix(); } },
  hush(value) {
    if (hushed === value) return;
    hushed = value;
    if (hushed) stopEffects();
    else if (on && ctx) sfxBus.gain.setTargetAtTime(level.fx / 100, ctx.currentTime, .02);
    mix();
  },
  play(name, a) {
    if (!on || !level.fx || hushed || !ctx || !Object.hasOwn(fx, name)) return;
    const now = performance.now(), serial = epoch;
    if (gap[name] && now - (last[name] ?? -Infinity) < gap[name]) return;
    last[name] = now;
    if (bank) { fx[name](a); return; }
    // Avoid replaying stale gestures after a slow connection or on return
    // from a film. The first drop is the only sound that may wait a beat.
    prepare().then(data => {
      if (data && serial === epoch && last[name] === now &&
          performance.now() - now < (name === 'drop' ? 460 : 165)) fx[name](a);
    });
  },
  stop() { this.hush(true); for (const t of tracks.values()) { clearTimeout(t.timer); t.el.pause(); } }
};
