// Entry chính: chạy nguyên runtime Elysium, sau đó chỉ áp dụng lớp trình bày Lyo.
import '@fontsource/paytone-one/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import './longhoang.css';
import { localize } from './localize.js';
import { applySurfaceStyle } from './surface-style.js';
import { applyGrassStyle } from './grass-style.js';
import { WorldPalette } from './palette.js';
import { applyCharacterStyle } from './character-style.js';
import { FishSchools } from './fish.js';
import { applyTerrainStyle } from './terrain-style.js';

localize();

// Giữ nguyên thẻ #logo để runtime gốc gắn click/đổi mùa; chỉ thêm nhãn bên dưới.
const logo = document.getElementById('logo');
const logoFrame = document.createElement('div');
logoFrame.className = 'lyo-logo';
logoFrame.innerHTML = '<strong>ELYSIUM</strong><span>KHÁM PHÁ TỰ DO</span>';
logo.before(logoFrame);
logoFrame.append(logo);
logo.title = 'Bấm để đổi mùa';
const seasonLabel = logoFrame.querySelector('span');

async function boot() {
  try {
    const url = new URL(`${import.meta.env.BASE_URL}assets/2bfa3222.js`, document.baseURI);
    const { getElysium } = await import(/* @vite-ignore */ url.href);
    if (new URLSearchParams(location.search).has('debug')) window.__elysium = getElysium;
    const palette = new WorldPalette();
    const fish = new FishSchools();
    palette.apply(getElysium());
    palette.bindReset(getElysium);
    // Chỉ theo dõi tài nguyên mới và thay shader hiển thị. Không wrap/update camera,
    // player, mixer, thời gian, nước, input, physics hay vòng lặp của runtime gốc.
    const presentation = () => {
      const game = getElysium();
      applyGrassStyle(game);
      applyCharacterStyle(game);
      palette.applyTrees(game);
      fish.apply(game);
      applyTerrainStyle(game);
      if (game.scene) applySurfaceStyle(game.scene, [game.grass?.material, game.water?.material, game.sky?.skyMat]);
      const season = game.settings.halloweenMode ? 'HALLOWEEN' : 'KHÁM PHÁ TỰ DO';
      if (seasonLabel.textContent !== season) seasonLabel.textContent = season;
    };
    presentation();
    setInterval(presentation, 500);
  } catch (error) {
    console.error(error);
    const label = document.querySelector('.loadingTextItem');
    if (label) {
      label.textContent = 'Không tải được game. Hãy mở bằng Mở game.command rồi tải lại trang.';
      label.style.opacity = '1';
    }
  }
}
boot();
