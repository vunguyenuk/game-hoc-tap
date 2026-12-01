// HUD trong game: logo đổi mùa, nút âm thanh, nút cài đặt, thanh sức mạnh, thông báo mở khoá.

import gsap from 'gsap';
import { settings } from '../core/settings.js';
import { audio } from '../core/audio.js';
import { POWERS } from '../game/powers.js';

export class Hud {
  constructor({ powers, onOpenNature }) {
    this.el = document.getElementById('hud');
    this.powers = powers;
    this.onOpenNature = onOpenNature;

    this.setupLogo();
    this.setupSound();
    this.setupPowers();
    this.toastEl = document.getElementById('toast');
    this.hint = document.getElementById('hud-hint');
    this.refreshHint();
  }

  show() { this.el.classList.add('show'); }

  // ---------- Logo: bấm để đổi mùa (thu nhỏ rồi nảy lại) ----------
  setupLogo() {
    const logo = document.getElementById('logo');
    const chip = document.getElementById('season-chip');
    const sync = () => {
      chip.textContent = settings.halloween ? 'HALLOWEEN' : 'MÙA XUÂN';
      document.body.classList.toggle('halloween', settings.halloween);
    };
    this.bounceLogo = () => {
      gsap.timeline()
        .to(logo, { scale: 0, duration: 0.45, ease: 'power2.in', onComplete: sync })
        .to(logo, { scale: 1, duration: 0.6, ease: 'bounce.out', delay: 0.15 });
    };
    logo.addEventListener('click', () => {
      audio.click();
      settings.setHalloween(!settings.halloween);
    });
    settings.on('season', () => this.bounceLogo());
    sync();
  }

  // ---------- Âm thanh ----------
  setupSound() {
    const btn = document.getElementById('btn-sound');
    const icon = document.querySelector('#sound-icon use');
    const sync = (m) => {
      icon.setAttribute('href', m ? '#i-sound-off' : '#i-sound-on');
      btn.classList.toggle('active', m);
    };
    btn.addEventListener('click', () => { audio.toggle(); audio.click(); });
    audio.onMuteChange(sync);
    sync(audio.muted);
  }

  // ---------- Thanh sức mạnh ----------
  setupPowers() {
    const wrap = document.getElementById('powers');
    const bar = document.getElementById('powers-bar');
    this.countEl = document.getElementById('powers-count');
    document.getElementById('btn-powers').addEventListener('click', () => {
      audio.click();
      wrap.classList.toggle('open');
    });

    this.slots = {};
    POWERS.forEach((def, i) => {
      const slot = document.createElement('div');
      slot.className = 'power';
      slot.style.setProperty('--c', def.color);
      slot.style.setProperty('--i', i);
      slot.innerHTML = `
        <div class="tip" style="--c:${def.color}">
          <div class="tip__badge"><svg viewBox="0 0 24 24"><use href="#${def.icon}"/></svg></div>
          <h6>${def.name}</h6>
          <p class="tip__text">${def.riddle}</p>
        </div>
        <button class="power__btn" type="button" aria-label="${def.name}">
          <svg viewBox="0 0 24 24"><use href="#${def.icon}"/></svg>
          <span class="power__lock"><svg viewBox="0 0 24 24"><use href="#i-lock"/></svg></span>
        </button>`;
      slot.querySelector('.power__btn').addEventListener('click', () => {
        if (!this.powers.has(def.key)) return;
        audio.click();
        this.onOpenNature(def.section);
      });
      bar.appendChild(slot);
      this.slots[def.key] = slot;
      if (this.powers.has(def.key)) this.markUnlocked(def, false);
    });
    this.updateCount();
  }

  markUnlocked(def, justNow) {
    const slot = this.slots[def.key];
    slot.classList.add('unlocked');
    slot.querySelector('.tip__text').textContent = def.unlocked;
    if (!slot.querySelector('.hint')) {
      const hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = 'Phím tắt: N';
      slot.querySelector('.tip').appendChild(hint);
    }
    if (justNow) {
      slot.classList.add('just-unlocked');
      document.getElementById('powers').classList.add('open');
      setTimeout(() => slot.classList.remove('just-unlocked'), 3200);
    }
    this.updateCount();
    this.refreshHint();
  }

  updateCount() { this.countEl.textContent = `${this.powers.count}/5`; }

  refreshHint() { this.hint?.classList.toggle('show', this.powers.anyUnlocked); }

  toast(def) {
    document.getElementById('toast-title').textContent = def.name;
    document.getElementById('toast-text').textContent = def.unlocked;
    this.toastEl.style.setProperty('--c', def.color);
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 4200);
  }
}
