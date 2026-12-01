// Bầu trời cách điệu: 3 dải màu (dưới – giữa – trên) với ranh giới sắc nét, mặt trời / mặt trăng phẳng,
// sao ban đêm và vài đám mây low-poly có viền đen.

import * as THREE from 'three';
import { shared, toonMaterial, addOutline } from '../render/style.js';
import { mulberry32 } from '../core/noise.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export class Sky {
  constructor() {
    this.group = new THREE.Group();
    this.uniforms = {
      uDown: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uUp: { value: new THREE.Color() },
      uStep1: { value: 0.12 },
      uStep2: { value: 0.45 },
      uSoft1: { value: 0.3 },
      uSoft2: { value: 0.5 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: new THREE.Color('#fff4d6') },
      uNight: { value: 0 },
      uDotScale: shared.uDotScale,
      uPixelRatio: shared.uPixelRatio,
      uDotTint: shared.uDotTint,
    };

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(900, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww; // luôn nằm ở xa nhất
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uDown, uMid, uUp, uSunDir, uSunColor, uDotTint;
          uniform float uStep1, uStep2, uSoft1, uSoft2, uNight, uDotScale, uPixelRatio;
          varying vec3 vDir;
          void main() {
            vec3 dir = normalize(vDir);
            float t = clamp(dir.y, 0.0, 1.0);
            float s1 = uSoft1 * 0.25 + 0.002, s2 = uSoft2 * 0.25 + 0.002;
            vec3 col = mix(uDown, uMid, smoothstep(uStep1 - s1, uStep1 + s1, t));
            col = mix(col, uUp, smoothstep(uStep2 - s2, uStep2 + s2, t));

            // Chấm bi mờ ở dải sát chân trời
            vec2 frag = gl_FragCoord.xy / uPixelRatio;
            vec2 rp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * frag / (uDotScale * 1.4);
            float r = 0.32 * (1.0 - smoothstep(0.0, uStep1 + 0.08, t));
            float dots = 1.0 - smoothstep(r - 0.06, r + 0.06, length(fract(rp) - 0.5));
            col = mix(col, col * 0.9, dots);

            // Mặt trời (ban ngày) / mặt trăng (ban đêm): hình tròn phẳng có viền đen
            vec3 sd = normalize(uSunDir);
            vec3 md = -sd;
            float sun = dot(dir, sd);
            float moon = dot(dir, md);
            float sunDisc = smoothstep(0.9975, 0.9978, sun);
            float sunRing = smoothstep(0.9965, 0.9968, sun) - sunDisc;
            float glow = smoothstep(0.97, 0.9965, sun) * 0.25;
            col = mix(col, uSunColor, glow * (1.0 - uNight));
            col = mix(col, vec3(0.04), sunRing * (1.0 - uNight));
            col = mix(col, uSunColor, sunDisc * (1.0 - uNight));
            float moonDisc = smoothstep(0.9982, 0.9985, moon);
            float moonRing = smoothstep(0.9975, 0.9978, moon) - moonDisc;
            float bite = smoothstep(0.9985, 0.9988, dot(dir, normalize(md + vec3(0.03, 0.02, 0.0))));
            col = mix(col, vec3(0.04), moonRing * uNight);
            col = mix(col, vec3(0.95, 0.94, 0.85), moonDisc * (1.0 - bite) * uNight);
            gl_FragColor = vec4(col, 1.0);
          }`,
      })
    );
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    this.dome = dome;
    this.group.add(dome);

    this.buildStars();
    this.buildClouds();
  }

  buildStars() {
    const rnd = mulberry32(5);
    const n = 700;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = rnd() * Math.PI * 2;
      const y = 0.08 + rnd() * 0.92;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(th) * r * 850, y * 850, Math.sin(th) * r * 850], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xfff6d8, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
    this.stars = new THREE.Points(geo, this.starMat);
    this.stars.frustumCulled = false;
    this.group.add(this.stars);
  }

  buildClouds() {
    const rnd = mulberry32(12);
    this.cloudMat = toonMaterial({ color: '#ffffff', halftone: 0.6 });
    this.clouds = new THREE.Group();
    for (let c = 0; c < 14; c++) {
      // gộp các cụm mây thành 1 khối → ít lệnh vẽ hơn
      const puffs = [];
      const count = 3 + Math.floor(rnd() * 3);
      for (let p = 0; p < count; p++) {
        const g = new THREE.IcosahedronGeometry(4 + rnd() * 4, 0);
        g.scale(1, 0.6, 1);
        g.translate((p - count / 2) * 5.5 + rnd() * 2, rnd() * 2, rnd() * 4 - 2);
        puffs.push(g);
      }
      const cloud = new THREE.Mesh(mergeGeometries(puffs), this.cloudMat);
      cloud.castShadow = true;
      addOutline(cloud, 0.35);
      const ang = rnd() * Math.PI * 2;
      const rad = 60 + rnd() * 260;
      cloud.position.set(Math.cos(ang) * rad, 70 + rnd() * 30, Math.sin(ang) * rad);
      cloud.userData.speed = 0.6 + rnd() * 1.2;
      this.clouds.add(cloud);
    }
    this.group.add(this.clouds);
  }

  update(dt, camera) {
    this.dome.position.copy(camera.position);
    this.stars.position.copy(camera.position);
    for (const c of this.clouds.children) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 340) c.position.x = -340;
    }
  }
}
