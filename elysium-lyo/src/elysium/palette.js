// Preset màu Long Hoang. Chỉ thay màu mặc định; không đổi thời gian, hướng nắng,
// độ dày sương, sóng, tốc độ gió hoặc schema lưu của Nature Manager.
export const GRASS_PALETTE = {
  base: ['1b3f1b', '1b6e1e'], tip1: ['52a752', '75d424'], tip2: ['285328', 'd1f542'],
};
const SKY = {
  dawn: { up: ['f2f2f2', 'b8dce9'], mid: ['d1e8e2', 'e3efcb'], down: ['efd2c2', 'ffe4ae'] },
  noon: { up: ['80caff', '82cbea'], mid: ['8ae8ff', 'c5eaf0'], down: ['f2f2f2', 'f7f2d8'] },
  dusk: { up: ['5f6fa2', '9bcde6'], mid: ['e09fd5', 'dae7c2'], down: ['ffdac1', 'ffe6aa'] },
};
const FOG = {
  dawn: { near: ['1be5dd', 'cae09e'], mid: ['f9df9a', 'e5edbd'], far: ['f9d8a7', 'f8edce'] },
  noon: { near: ['ddd632', 'bddc91'], mid: ['ffffff', 'e2efd0'], far: ['ffffff', 'f5f0d7'] },
  dusk: { near: ['d98c32', 'b8d894'], mid: ['f9d8a7', 'e3e9b9'], far: ['f9d8a7', 'f8edcf'] },
};
const TERRAIN = { grass: [['1b3f1b', '75a940', '4e7d32'], '3d8f25'], beach: [['d6a13c', 'e6c678', 'bda65e'], 'b98545'], rock: [['dddddd', 'b9bdad'], '9ba58a'] };

export function applyColorDefaults(colors, palette) {
  for (const [key, value] of Object.entries(palette)) {
    if (Array.isArray(value)) {
      const defaults = Array.isArray(value[0]) ? value[0] : [value[0]];
      if (defaults.includes(colors[key]?.getHexString())) colors[key].set('#' + value[1]);
    } else if (colors[key]) applyColorDefaults(colors[key], value);
  }
}

export class WorldPalette {
  constructor() { this.initialized = false; this.treeMaterials = new WeakSet(); this.colorBindings = []; }

  apply(game) {
    const nature = game.nature;
    if (!nature || this.initialized) return;
    if (!this.colorBindings.length) {
      for (const period of ['dawn', 'noon', 'dusk', 'night']) {
        this.colorBindings.push(['skyColors', period, nature.skyColors[period]], ['fogColors', period, nature.fogColors[period]]);
      }
      this.colorBindings.push(['terrainProps', 'grass', nature.terrainProps.grass], ['terrainProps', 'terrain', nature.terrainProps.terrain]);
    }
    applyColorDefaults(nature.skyColors, SKY);
    applyColorDefaults(nature.fogColors, FOG);
    applyColorDefaults(nature.terrainProps.grass, GRASS_PALETTE);
    applyColorDefaults(nature.terrainProps.terrain, TERRAIN);
    this.syncColorInputs(nature);
    this.initialized = true;
  }

  syncColorInputs(nature) {
    const sets = [['grassColors', nature.terrainProps.grass], ['terrainColors', nature.terrainProps.terrain]];
    for (const period of ['dawn', 'noon', 'dusk', 'night']) {
      sets.push([period + 'SkyColors', nature.skyColors[period]], [period + 'FogColors', nature.fogColors[period]]);
    }
    for (const [id, colors] of sets) {
      for (const input of document.querySelectorAll(`#${id} input[type="color"]`)) {
        if (colors[input.id]?.getHexString) input.value = '#' + colors[input.id].getHexString();
      }
    }
  }

  applyTrees(game) {
    const tree = game.trees;
    if (!tree) return;
    for (const [key, color] of [['BirchLeafMat', '#67b62e'], ['BirchLeafMat2', '#419629'], ['pineLeafMat', '#378328'],
      ['birchTrunkMat', '#c9bea0'], ['pineTrunkMat', '#6b5035'], ['rocksMat', '#9ba58a']]) {
      const material = tree[key];
      if (material && !this.treeMaterials.has(material)) {
        material.color.set(color);
        if (key.includes('LeafMat')) {
          const originalCompile = material.onBeforeCompile, originalKey = material.customProgramCacheKey();
          material.onBeforeCompile = function (shader, renderer) {
            originalCompile.call(this, shader, renderer);
            shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
              'diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.35));\n#include <emissivemap_fragment>');
          };
          material.customProgramCacheKey = () => originalKey + ':lyo-leaf-color-v2';
          material.needsUpdate = true;
        }
        this.treeMaterials.add(material);
      }
    }
  }

  bindReset(getGame) {
    document.getElementById('resetButton').addEventListener('click', () => {
      // Runtime thực hiện Reset trước; sau đó preset chỉ cập nhật phần màu.
      queueMicrotask(() => {
        this.initialized = false;
        const game = getGame();
        // Reset gốc tạo Color mới, trong khi spline/editor còn giữ Color cũ.
        // Nối lại riêng các màu của skin để Reset hiển thị và chỉnh tiếp đúng.
        for (const [group, key, bound] of this.colorBindings) {
          const fresh = game.nature[group][key];
          for (const [name, color] of Object.entries(bound)) {
            if (!color?.isColor) continue;
            color.copy(fresh[name]);
            fresh[name] = color;
          }
        }
        this.apply(game);
        game.nature.saveSettings();
      });
    });
  }
}
