// Mặt nước cách điệu: màu nông/sâu theo độ sâu thật, bọt trắng ở mép bờ, sóng nhấp nhô, chấm bi kiểu Lyo.

import * as THREE from 'three';
import { shared, fogPars } from '../render/style.js';
import { WORLD } from './layout.js';

export class Water {
  constructor(terrain, props) {
    this.props = props; // { colors:{foam,shallow,deep}, depthSoftness, foamWidth, foamScale, foamSpeed, waveFreq, waveAmp, waveSpeed }
    this.uniforms = {
      ...shared,
      uHeightTex: { value: terrain.heightTexture },
      uTerrainSize: { value: terrain.size },
      uFoam: { value: props.colors.foam },
      uShallow: { value: props.colors.shallow },
      uDeep: { value: props.colors.deep },
      uDepthSoft: { value: 0 },
      uFoamWidth: { value: 0 },
      uFoamScale: { value: 0 },
      uFoamSpeed: { value: 0 },
      uWaveFreq: { value: 0 },
      uWaveAmp: { value: 0 },
      uWaveSpeed: { value: 0 },
      uLight: { value: 1 },
      uSeaFloor: { value: WORLD.seaFloor },
    };
    this.syncProps();

    const geo = new THREE.PlaneGeometry(1400, 1400, 200, 200);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        uniform float uTime, uWaveFreq, uWaveAmp, uWaveSpeed, uWaterLevel;
        varying vec3 vLyoWPos;
        varying float vWave;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float t = uTime * uWaveSpeed;
          float w = sin(wp.x * uWaveFreq * 0.35 + t) * 0.5 + sin(wp.z * uWaveFreq * 0.27 - t * 1.3) * 0.35
                  + sin((wp.x + wp.z) * uWaveFreq * 0.6 + t * 0.7) * 0.15;
          // sóng nhỏ lại ở gần tâm đảo (sông) để không tràn bờ
          float far = smoothstep(120.0, 220.0, length(wp.xz));
          wp.y = uWaterLevel + w * uWaveAmp * mix(0.3, 1.0, far);
          vWave = w;
          vLyoWPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uHeightTex;
        uniform float uTerrainSize, uTime, uDepthSoft, uFoamWidth, uFoamScale, uFoamSpeed, uLight, uSeaFloor;
        uniform vec3 uFoam, uShallow, uDeep, uDotTint;
        uniform float uDotScale, uPixelRatio;
        varying vec3 vLyoWPos;
        varying float vWave;
        ${fogPars}

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
        }

        void main() {
          vec2 uv = vLyoWPos.xz / uTerrainSize + 0.5;
          float ground = (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) ? uSeaFloor : texture2D(uHeightTex, uv).r;
          float depth = max(uWaterLevel - ground, 0.0);

          // Màu theo 3 bậc độ sâu (tô bậc, không chuyển mượt)
          float d = clamp(depth / max(uDepthSoft, 0.01), 0.0, 1.0);
          float band = floor(d * 3.0 + 0.5) / 3.0;
          vec3 col = mix(uShallow, uDeep, band);

          // Bọt trắng ở mép bờ, lăn tăn theo thời gian
          float n = vnoise(vLyoWPos.xz * uFoamScale * 0.12 + vec2(uTime * uFoamSpeed, -uTime * uFoamSpeed * 0.7));
          float n2 = vnoise(vLyoWPos.xz * uFoamScale * 0.3 - uTime * uFoamSpeed * 1.4);
          float edge = uFoamWidth * (0.55 + 0.6 * n);
          float foam = step(depth, edge);
          // vệt bọt rời rạc ngoài khơi gần
          float streak = step(0.82, n2) * step(depth, edge * 3.5) * step(edge, depth);
          foam = max(foam, streak);
          // đường viền đen mảnh quanh vùng bọt (kiểu truyện tranh)
          float ink = step(depth, edge * 1.18) * (1.0 - foam);
          col = mix(col, uDotTint * 0.6, ink * 0.55);
          col = mix(col, uFoam, foam);

          // Chấm bi trên vùng nước sâu
          vec2 frag = gl_FragCoord.xy / uPixelRatio;
          vec2 rp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * frag / uDotScale;
          float r = 0.22 * band;
          float dots = 1.0 - smoothstep(r - 0.06, r + 0.06, length(fract(rp) - 0.5));
          col = mix(col, col * 0.78, dots * (1.0 - foam));

          // Gợn sáng trên đỉnh sóng
          col += step(0.82, vWave) * 0.08 * (1.0 - foam);

          col *= uLight;
          col = lyoApplyFog(col, vLyoWPos);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'water';
    this.mesh.frustumCulled = false;
  }

  syncProps() {
    const p = this.props, u = this.uniforms;
    u.uDepthSoft.value = p.depthSoftness;
    u.uFoamWidth.value = p.foamWidth;
    u.uFoamScale.value = p.foamScale;
    u.uFoamSpeed.value = p.foamSpeed;
    u.uWaveFreq.value = p.waveFreq;
    u.uWaveAmp.value = p.waveAmp;
    u.uWaveSpeed.value = p.waveSpeed;
  }

  /** Độ cao mặt nước tại một điểm (xấp xỉ, dùng cho nhân vật bơi) */
  surfaceAt(x, z, time) {
    const p = this.props;
    const t = time * p.waveSpeed;
    const w = Math.sin(x * p.waveFreq * 0.35 + t) * 0.5 + Math.sin(z * p.waveFreq * 0.27 - t * 1.3) * 0.35
      + Math.sin((x + z) * p.waveFreq * 0.6 + t * 0.7) * 0.15;
    const far = Math.min(Math.max((Math.hypot(x, z) - 120) / 100, 0), 1);
    return WORLD.waterLevel + w * p.waveAmp * (0.3 + 0.7 * far * far * (3 - 2 * far));
  }
}
