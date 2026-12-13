// 창 두 개(트레일러, 종이)와 그 여닫이.
import { $, emit } from './kit.js';
import { sound } from './sound.js';

export const film = $('film'), trailer = $('trailer'), paper = $('paper');

export function showPaper(title, html) {
  $('content').innerHTML = '<h2 id="paperTitle">' + title + '</h2>' + html;
  $('content').scrollTop = 0;
  if (!paper.open) paper.showModal();
  sound.play('page');
  emit('dialog');
}
export function openFilm(autoplay) {
  if (film.open) return;
  if (paper.open) paper.close();
  film.showModal();
  emit('dialog');
  trailer.currentTime = 0;
  if (autoplay) trailer.play().catch(() => { if (film.open) trailer.focus(); });
}
export const busy = () => film.open || paper.open;

trailer.onerror = () => { $('filmError').hidden = false; };
trailer.oncanplay = () => { $('filmError').hidden = true; };
document.querySelectorAll('[data-film]').forEach(b => { b.onclick = () => openFilm(true); });
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
for (const dialog of [paper, film]) {
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog === film) {
      trailer.pause();
      if (location.hash === '#trailer') history.replaceState(null, '', '#top');
    }
    emit('dialog');
  });
}
function filmLink() {
  if (location.hash === '#trailer') openFilm(false);
  else if (film.open) film.close();
}
window.addEventListener('hashchange', filmLink);
export const initUi = filmLink;
