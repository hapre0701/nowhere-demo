// 작은 도구 모음: 자주 쓰는 계산, 이 브라우저에 남기는 기록, 모듈 사이의 알림.
export const $ = id => document.getElementById(id);
export const two = n => String(n).padStart(2, '0');
export const mod = (n, length) => (n % length + length) % length;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const small = matchMedia('(max-width: 850px)');
export const coarse = matchMedia('(pointer: coarse)');
export const lite = () => small.matches || !!(navigator.connection && navigator.connection.saveData);

// 홈페이지에서 걸은 기록. 게임 데모의 저장과는 별개이고 이 브라우저에만 남는다.
const KEY = 'nowhere.site.walk.1';
let data = {}, persistent = true;
try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { persistent = false; }
export const memo = {
  get: (key, fallback) => (key in data ? data[key] : fallback),
  set(key, value) {
    data[key] = value;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { persistent = false; }
  },
  get persistent() { return persistent; }
};

const hub = new EventTarget();
export const emit = (type, detail) => hub.dispatchEvent(new CustomEvent(type, { detail }));
export const listen = (type, fn) => hub.addEventListener(type, e => fn(e.detail));

let toastTimer = 0;
export function toast(text, ms = 4200) {
  const el = $('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// 화면에 보일 때만 도는 그리기 반복.
export function ticker(fn) {
  let raf = 0, last = 0, on = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(50, now - last) : 16;
    last = now;
    fn(dt, now);
  }
  return {
    start() { if (!on) { on = true; last = 0; raf = requestAnimationFrame(loop); } },
    stop() { on = false; cancelAnimationFrame(raf); },
    set(run) { run ? this.start() : this.stop(); },
    get on() { return on; }
  };
}

// 버튼 묶음: 클릭과 좌우 방향키로 고른다.
export function choice(group, names, select) {
  return names.map((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.addEventListener('click', () => select(i));
    button.addEventListener('keydown', e => {
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: names.length - 1 }[e.key];
      if (next == null) return;
      e.preventDefault();
      const target = group.querySelectorAll('button')[mod(next, names.length)];
      target.focus({ preventScroll: true });
      target.click();
    });
    group.append(button);
    return button;
  });
}
export const mark = (buttons, selected) => buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === selected));

// 섹션이 화면을 지나가는 정도(0~1). 화면에 붙어 있는 무대의 진행률로 쓴다.
export function progress(section) {
  const span = section.offsetHeight - innerHeight;
  return span > 0 ? clamp(-section.getBoundingClientRect().top / span) : 0;
}
