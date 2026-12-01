// Màn tải: thanh tiến trình 5 khúc, câu đố gợi ý (ngẫu nhiên), nút "Khám phá" và "Khám phá không âm thanh".

import { POWERS } from '../game/powers.js';

export class Loader {
  constructor() {
    this.el = document.getElementById('loader');
    this.label = document.getElementById('loader-label');
    this.bar = document.getElementById('progress');
    this.segs = [...this.bar.querySelectorAll('i')];
    this.riddleEl = document.getElementById('riddle');
    this.startRiddles();
  }

  setProgress(p, text) {
    const v = Math.max(0, Math.min(1, p)) * this.segs.length;
    this.segs.forEach((s, i) => {
      s.classList.toggle('on', v >= i + 1);
      s.classList.toggle('half', v > i + 0.35 && v < i + 1);
    });
    this.bar.setAttribute('aria-valuenow', Math.round(p * 100));
    if (text) this.label.textContent = text;
  }

  /** Câu đố hiện lần lượt theo thứ tự ngẫu nhiên: hiện 2s → giữ 5s → ẩn 2s (giống bản gốc) */
  startRiddles() {
    const order = POWERS.map((_, i) => i).sort(() => Math.random() - 0.5);
    let k = 0;
    const next = () => {
      if (this.stopped) return;
      this.riddleEl.innerHTML = POWERS[order[k % order.length]].riddle;
      k++;
      this.riddleEl.classList.add('show');
      this.timer = setTimeout(() => {
        this.riddleEl.classList.remove('show');
        this.timer = setTimeout(next, 2000);
      }, 7000);
    };
    this.timer = setTimeout(next, 1200);
  }

  /** Hiện nút, chờ người chơi bấm. Trả về { muted } */
  ready() {
    this.setProgress(1, 'SẴN SÀNG!');
    this.el.dataset.state = 'ready';
    return new Promise((resolve) => {
      const go = (muted) => () => { this.el.dataset.state = 'leaving'; resolve({ muted }); };
      document.getElementById('btn-explore').addEventListener('click', go(false), { once: true });
      document.getElementById('btn-explore-mute').addEventListener('click', go(true), { once: true });
    });
  }

  hide() {
    this.stopped = true;
    clearTimeout(this.timer);
    this.el.remove();
  }
}
