// 5 sức mạnh ẩn trên đảo (giống bản gốc Elysium).
// Tìm theo câu đố → chạm vào quả cầu → mở khoá một mục trong Bảng Thiên Nhiên.

import * as THREE from 'three';
import { Emitter, load, save } from '../core/store.js';
import { settings } from '../core/settings.js';
import { toonMaterial, addOutline, shared } from '../render/style.js';
import { POWER_SPOTS } from '../world/layout.js';

export const POWERS = [
  {
    key: 'timer', name: 'Bậc Thầy Thời Gian', icon: 'i-p-time', color: '#fec83e', section: 'time',
    riddle: 'Giữa rừng thông, nơi mặt trời về nghỉ,<br>bí mật thời gian lặng lẽ đợi người tìm.',
    unlocked: 'Bấm để mở Bảng Thiên Nhiên và đổi giờ trong ngày.',
  },
  {
    key: 'water', name: 'Giả Kim Dòng Nước', icon: 'i-p-water', color: '#7fd6ff', section: 'water',
    riddle: 'Dưới gầm cầu, nơi dòng sông lặng chảy,<br>sức mạnh của nước đang say giấc nồng.',
    unlocked: 'Bấm để mở Bảng Thiên Nhiên và chỉnh mặt nước.',
  },
  {
    key: 'terrain', name: 'Sắc Màu Đất Đai', icon: 'i-p-terrain', color: '#c7ff72', section: 'terrain',
    riddle: 'Tìm bên tảng đá trên bãi cát vàng,<br>sức mạnh đất đai nằm ngay trong tầm tay.',
    unlocked: 'Bấm để mở Bảng Thiên Nhiên và đổi màu cỏ, cát, đá.',
  },
  {
    key: 'fog', name: 'Bàn Tay Dệt Sương', icon: 'i-p-fog', color: '#c9c3ff', section: 'fog',
    riddle: 'Nơi rìa đồng cỏ dưới ánh trăng soi,<br>sương mù huyền ảo chờ bạn đến lấy.',
    unlocked: 'Bấm để mở Bảng Thiên Nhiên và chỉnh sương mù.',
  },
  {
    key: 'sky', name: 'Họa Sĩ Bầu Trời', icon: 'i-p-sky', color: '#f6556d', section: 'sky',
    riddle: 'Giữa hòn đảo nhỏ chẳng một bóng cây,<br>sức mạnh ẩn mình dưới vầng thái dương.',
    unlocked: 'Bấm để mở Bảng Thiên Nhiên và đổi màu bầu trời.',
  },
];

/** Vẽ icon SVG (trong index.html) ra ảnh để dán lên mô hình 3D */
function iconTexture(symbolId, color = '#11121a') {
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  const sym = document.getElementById(symbolId);
  const inner = sym ? sym.innerHTML.replaceAll('currentColor', color) : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256">${inner}</svg>`;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(img, 0, 0, 256, 256);
    tex.image = c; tex.needsUpdate = true;
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return tex;
}

function bubbleMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uDotScale: shared.uDotScale, uPixelRatio: shared.uPixelRatio, uTime: shared.uTime },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uDotScale, uPixelRatio, uTime;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        // viền ngoài đậm + chấm bi mờ dần vào giữa (kiểu Lyo)
        vec2 frag = gl_FragCoord.xy / uPixelRatio;
        vec2 rp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * frag / (uDotScale * 0.9);
        float r = smoothstep(0.25, 1.0, rim) * 0.5;
        float dots = 1.0 - smoothstep(r - 0.08, r + 0.08, length(fract(rp) - 0.5));
        float ring = smoothstep(0.86, 0.9, rim);
        float a = max(dots * 0.85, ring);
        vec3 col = mix(uColor, vec3(0.067, 0.07, 0.1), ring * step(0.95, rim));
        gl_FragColor = vec4(col, a * (0.75 + 0.25 * sin(uTime * 3.0)));
        #include <colorspace_fragment>
      }`,
  });
}

export class PowerUps extends Emitter {
  constructor(scene, terrain) {
    super();
    this.scene = scene;
    this.state = load('abilities', null);
    this.hasSave = this.state !== null;
    this.state ||= { timer: false, water: false, terrain: false, fog: false, sky: false };
    this.orbs = [];
    this.collecting = null;

    POWER_SPOTS.forEach((spot) => {
      if (this.state[spot.key]) return;
      const def = POWERS.find((p) => p.key === spot.key);
      const y = spot.fixedY ?? terrain.heightAt(spot.x, spot.z) + spot.lift;
      const group = new THREE.Group();
      group.position.set(spot.x, y, spot.z);

      // Huy hiệu lục giác có icon hai mặt
      const badge = new THREE.Group();
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 6).rotateX(Math.PI / 2), toonMaterial({ color: def.color, halftone: 0.4 }));
      hex.castShadow = true;
      addOutline(hex, 0.05);
      badge.add(hex);
      const iconMat = new THREE.MeshBasicMaterial({ map: iconTexture(def.icon), transparent: true, alphaTest: 0.3 });
      [0.11, -0.11].forEach((z, i) => {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), iconMat);
        pl.position.z = z; if (i) pl.rotation.y = Math.PI;
        badge.add(pl);
      });
      group.add(badge);

      // Bong bóng bao quanh
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 16), bubbleMaterial(def.color));
      bubble.renderOrder = 5;
      group.add(bubble);

      scene.add(group);
      this.orbs.push({ key: spot.key, def, group, badge, bubble, baseY: y, phase: Math.random() * 6 });
    });

    settings.on('season', () => this.orbs.forEach((o) => { o.bubble.visible = !settings.halloween; }));
  }

  get anyUnlocked() { return Object.values(this.state).some(Boolean); }
  get count() { return Object.values(this.state).filter(Boolean).length; }
  has(key) { return !!this.state[key]; }

  update(dt, time, playerPos) {
    for (const o of this.orbs) {
      o.badge.rotation.y = time * 1.6 + o.phase;
      o.group.position.y = o.baseY + Math.sin(time * 2 + o.phase) * 0.18;
      if (!this.collecting && o.group.position.distanceToSquared(playerPos.clone().setY(playerPos.y + 0.9)) < 2.6 * 2.6) {
        this.collecting = o;
      }
    }
    // Hiệu ứng nhặt: bong bóng phồng to rồi biến mất (giống bản gốc)
    const c = this.collecting;
    if (c) {
      const s = c.bubble.scale.x;
      if (s < 5) {
        c.bubble.scale.setScalar(s + dt * 14);
        c.badge.scale.setScalar(Math.max(1 - (s - 1) / 4, 0.01));
      } else {
        this.scene.remove(c.group);
        this.orbs = this.orbs.filter((x) => x !== c);
        this.collecting = null;
        this.state[c.key] = true;
        save('abilities', this.state);
        this.emit('unlock', c.def);
      }
    }
  }
}
