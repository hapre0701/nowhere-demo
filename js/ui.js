// 종이 창과 영상관. 영상 파일은 사용자가 선택한 뒤에만 불러온다.
import { $, emit, lite } from './kit.js';
import { sound } from './sound.js?v=0100';

export const film = $('film'), trailer = $('trailer'), paper = $('paper');
const screening = {
  lanterns: { file: 'nowhere', poster: 0, name: 'NOWHERE 공식 트레일러, 3분 52초' },
  play: { file: 'play', poster: 4, name: 'NOWHERE 플레이 하이라이트, 1분' }
};
const cuts = [...$('versions').querySelectorAll('button')];
const end = $('afterFilm');
const filmHash = () => ['#trailer', '#play'].includes(location.hash);
let generation = 0, current = '';

export function showPaper(title, html) {
  if (film.open) return;
  $('content').innerHTML = '<h2 id="paperTitle">' + title + '</h2>' + html;
  $('content').scrollTop = 0;
  if (!paper.open) paper.showModal();
  sound.play('page');
  emit('dialog');
}
function start(cut, from, autoplay, fallback = false) {
  const token = ++generation;
  const item = screening[cut];
  current = cut;
  const file = 'media/' + item.file + ((lite() || fallback) ? '-s' : '') + '.mp4?v=0100';
  for (const btn of cuts) btn.setAttribute('aria-pressed', btn.dataset.cut === cut);
  $('fileLink').href = file;
  $('filmError').hidden = true;
  end.hidden = true;
  trailer.pause();
  trailer.setAttribute('aria-label', item.name);
  trailer.poster = 'media/notebook/view-' + item.poster + '.webp';
  trailer.onerror = () => {
    if (!film.open || token !== generation) return;
    if (!file.includes('-s.mp4')) { start(cut, from, autoplay, true); return; }
    $('filmError').hidden = false;
  };
  // Set the seek before playback as well as on metadata for browsers which
  // cannot apply a time until the stream is ready. Stay inside the click
  // handler so that a phone can start playback with sound.
  function land() {
    if (token !== generation || !film.open) return;
    if (Number.isFinite(trailer.duration)) trailer.currentTime = Math.min(from, Math.max(0, trailer.duration - .12));
  }
  if (trailer.getAttribute('src') !== file || trailer.error) {
    trailer.src = file;
    trailer.preload = autoplay ? 'auto' : 'metadata';
    trailer.load();
  }
  if (trailer.readyState >= 1) land();
  else {
    trailer.addEventListener('loadedmetadata', land, { once: true });
    try { trailer.currentTime = from; } catch {}
  }
  if (autoplay) trailer.play().catch(() => {
    if (film.open && token === generation) trailer.focus({ preventScroll: true });
  });
}
export function openFilm(autoplay, from = 0, cut = 'lanterns') {
  if (paper.open) paper.close();
  if (!film.open) film.showModal();
  emit('dialog');
  start(cut, from, autoplay);
}
export const busy = () => film.open || paper.open || $('landscape').open;

for (const btn of cuts) btn.onclick = () => {
  if (filmHash()) history.replaceState(null, '', btn.dataset.cut === 'play' ? '#play' : '#trailer');
  start(btn.dataset.cut, 0, true);
};
trailer.onplaying = () => { end.hidden = true; $('filmError').hidden = true; };
trailer.onended = () => {
  if (!film.open) return;
  end.hidden = false;
  if (!document.fullscreenElement) $('afterPlay').focus({ preventScroll: true });
};
$('again').onclick = () => { start(current, 0, true); trailer.focus({ preventScroll: true }); };
$('afterPlay').onclick = e => {
  e.preventDefault();
  film.close();
  // A native fragment jump would move keyboard focus off the download link.
  if (filmHash()) history.replaceState(null, '', '#demo');
  else if (location.hash !== '#demo') history.pushState(null, '', '#demo');
  $('demo').scrollIntoView({ block: 'start', behavior: 'instant' });
  document.querySelector('#demo .paintBtn').focus({ preventScroll: true });
};
document.querySelectorAll('[data-film]').forEach(b => {
  b.onclick = () => openFilm(true, 0, b.dataset.film || 'lanterns');
});
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
for (const dialog of [paper, film, $('landscape')]) {
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog === film && !film.open) {
      ++generation;
      trailer.pause();
      trailer.onerror = null;
      trailer.removeAttribute('src');
      trailer.preload = 'none';
      trailer.load();
      end.hidden = true;
      if (filmHash()) history.replaceState(null, '', '#top');
    }
    emit('dialog');
  });
}
function filmLink() {
  if (filmHash()) openFilm(false, 0, location.hash === '#play' ? 'play' : 'lanterns');
  else if (film.open) film.close();
}
window.addEventListener('hashchange', filmLink);
export const initUi = filmLink;
