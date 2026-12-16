// A print shares its place with the in-game map and has a stable URL.
// Loading a full-size still is always an explicit choice or a shared link.
import { $, two, mod, choice, mark, emit } from './kit.js';
import { chapters } from './data.js';
import { openFilm, busy } from './ui.js?v=0100';

export function initPrints(leaves, here, select) {
  const shelf = $('landscape'), frame = $('printFrame'), large = $('print');
  const nav = choice($('printIndex'), chapters.map(c => c.title), i => turn(i * 3));
  nav.forEach((button, n) => {
    button.style.setProperty('--world', 'url("media/' + chapters[n].id + '.webp")');
    button.title = chapters[n].title;
  });
  const photos = leaves.flat();
  let index = 0, generation = 0, copyTimer = 0, finger = null;
  const anchor = () => '#scene/' + chapters[Math.floor(index / 3)].id + '/' + 'abc'[index % 3];
  const atPhoto = () => /^#scene\/[a-z]+\/[abc]$/.test(location.hash);

  function turn(to, quiet = false) {
    const id = ++generation;
    index = mod(to, photos.length);
    const n = Math.floor(index / 3), k = index % 3;
    const item = photos[index], chapter = chapters[n];
    if (!quiet) history.replaceState(history.state, '', anchor());
    clearTimeout(copyTimer);
    $('copyLabel').textContent = '주소 복사';
    $('manualCopy').hidden = true;
    mark(nav, n);
    // Keep the same picture and markers selected on returning to the page.
    select(n, k);
    $('printSite').textContent = chapter.title + '　/　' + item.name;
    $('printTitle').textContent = item.title;
    $('printNumber').textContent = two(index + 1) + ' ／ ' + two(photos.length);
    $('printSmall').src = 'media/notebook/view-' + item.view + '.webp';
    shelf.style.setProperty('--photo', 'url("media/notebook/view-' + item.view + '.webp")');
    large.alt = item.alt;
    frame.classList.remove('clear');
    large.onload = async () => {
      if (large.decode) try { await large.decode(); } catch {}
      if (id === generation && large.naturalWidth) frame.classList.add('clear');
    };
    large.src = 'media/notebook/print-' + item.view + '.webp';
    emit('dialog');
  }
  function open(n, k, linked) {
    if (!shelf.open) {
      if (busy()) return;
      shelf.showModal();
      $('printNext').focus({ preventScroll: true });
    }
    turn(3 * n + k, linked);
  }
  $('unfold').onclick = () => {
    const [n, k] = here();
    // A single history entry, however many photos the reader leafs through.
    history.pushState(null, '', '#scene/' + chapters[n].id + '/' + 'abc'[k]);
    open(n, k, true);
  };
  $('printBack').onclick = () => turn(index - 1);
  $('printNext').onclick = () => turn(index + 1);
  $('printPlay').onclick = () => {
    shelf.close();
    openFilm(true, photos[index].time);
  };
  $('printCopy').onclick = async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = anchor();
    const id = generation;
    try {
      await navigator.clipboard.writeText(url.href);
      if (id !== generation) return;
      $('copyLabel').textContent = '복사했어요';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { $('copyLabel').textContent = '주소 복사'; }, 2100);
    } catch {
      if (id !== generation) return;
      const input = $('manualCopy');
      input.hidden = false;
      input.value = url.href;
      input.focus();
      input.select();
    }
  };
  shelf.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target.tagName === 'INPUT') return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    turn(index + (e.key === 'ArrowRight' ? 1 : -1));
  });
  // Only claim a horizontal swipe. Keep zoom, panning and text selection native.
  frame.addEventListener('touchstart', e => { finger = e.touches.length === 1 ? e.touches[0] : null; }, { passive:true });
  frame.addEventListener('touchcancel', () => { finger = null; }, { passive:true });
  frame.addEventListener('touchend', e => {
    if (!finger || e.touches.length || window.visualViewport?.scale > 1.01) return;
    const dx = e.changedTouches[0].clientX - finger.clientX;
    const dy = e.changedTouches[0].clientY - finger.clientY;
    finger = null;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.8)) turn(index + (dx < 0 ? 1 : -1));
  }, { passive:true });

  shelf.addEventListener('close', () => {
    if (shelf.open) return;
    generation++;
    if (atPhoto()) history.replaceState(history.state, '', '#paths');
    large.onload = null;
    shelf.style.removeProperty('--photo');
    large.removeAttribute('src');
    $('printSmall').removeAttribute('src');
    if (!busy() && location.hash === '#paths') $('unfold').focus({ preventScroll:true });
  });
  function linked() {
    if (!atPhoto()) {
      if (shelf.open) shelf.close();
      return;
    }
    const [, id, letter] = location.hash.split('/');
    const n = chapters.findIndex(c => c.id === id);
    if (n === -1) return;
    if (!shelf.open) $('paths').scrollIntoView({behavior:'instant',block:'start'});
    open(n, 'abc'.indexOf(letter), true);
  }
  window.addEventListener('hashchange', linked);
  queueMicrotask(linked);
}
