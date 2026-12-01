// Hướng dẫn lần đầu (chỉ trên máy tính, chỉ lần đầu vào game):
//   Di chuyển → (bấm W/A/S/D) → Chạy nhanh → (bấm Shift) → Nhảy → (bấm Cách) → xong.
// Và popup hỏi có muốn thử bản Halloween không.

import { settings, isTouchDevice } from '../core/settings.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';

const show = (id) => document.getElementById(id)?.classList.add('visible');
const hide = (id) => document.getElementById(id)?.classList.remove('visible');

export function startTutorial() {
  if (isTouchDevice() || !settings.isFirstVisit()) return;
  settings.markVisited();
  show('tut-move');

  const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const onMove = () => {
    moveKeys.forEach((k) => input.offKey(k, onMove));
    hide('tut-move');
    setTimeout(() => {
      ['ShiftLeft', 'ShiftRight'].forEach((k) => input.onKey(k, onSprint));
      show('tut-sprint');
    }, 1000);
  };
  const onSprint = () => {
    ['ShiftLeft', 'ShiftRight'].forEach((k) => input.offKey(k, onSprint));
    hide('tut-sprint');
    setTimeout(() => { input.onKey('Space', onJump); show('tut-jump'); }, 1000);
  };
  const onJump = () => { input.offKey('Space', onJump); hide('tut-jump'); };
  moveKeys.forEach((k) => input.onKey(k, onMove));
}

/** Hỏi có muốn bật Halloween không. Gọi onDone sau khi người chơi chọn. */
export function askSeason(onDone) {
  const pop = document.getElementById('season-pop');
  pop.classList.add('show');
  const close = () => {
    pop.classList.remove('show');
    setTimeout(() => { pop.remove(); onDone?.(); }, 450);
  };
  document.getElementById('btn-halloween').addEventListener('click', () => {
    audio.click(); close(); settings.setHalloween(true);
  }, { once: true });
  document.getElementById('btn-normal').addEventListener('click', () => {
    audio.click(); close();
  }, { once: true });
}
