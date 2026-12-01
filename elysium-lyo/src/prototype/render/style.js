// "Cách vẽ" 3D theo phong cách Longhoang:
//  • Tô màu theo bậc (cel-shading) thay vì chuyển màu mượt
//  • Chấm bi (halftone) và nét gạch chéo xuất hiện trong vùng tối
//  • Viền đen dày quanh vật thể (kỹ thuật "vỏ lộn ngược")
//  • Sương mù chuyển 3 màu (gần → giữa → xa) dùng chung cho mọi vật liệu

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const INK = new THREE.Color('#11121a');

/** Các giá trị dùng chung cho mọi shader — đổi một chỗ, cả thế giới đổi theo */
export const shared = {
  uTime: { value: 0 },
  uFogNear: { value: new THREE.Color('#e9e4da') },
  uFogMid: { value: new THREE.Color('#e6eef0') },
  uFogFar: { value: new THREE.Color('#f3eee4') },
  uFogDensity: { value: 0.0045 },
  uFogHeight: { value: 0.15 },
  uWaterLevel: { value: 0 },
  uSunIntensity: { value: 2.6 },
  uDotScale: { value: 6.0 },        // cỡ ô chấm bi (pixel)
  uDotStrength: { value: 0.55 },    // độ đậm chấm bi
  uDotTint: { value: new THREE.Color('#2b2850') }, // màu chấm bi (tím than kiểu Lyo)
  uInkColor: { value: INK.clone() },
  uPixelRatio: { value: 1 },
};

// ---------------------------------------------------------------------
// Đoạn mã sương mù (GLSL)
// ---------------------------------------------------------------------
export const fogPars = /* glsl */ `
uniform vec3 uFogNear;
uniform vec3 uFogMid;
uniform vec3 uFogFar;
uniform float uFogDensity;
uniform float uFogHeight;
uniform float uWaterLevel;
vec3 lyoApplyFog(vec3 col, vec3 wpos) {
  float d = length(wpos - cameraPosition);
  float f = 1.0 - exp(-uFogDensity * uFogDensity * d * d);
  // sương dày hơn ở sát mặt nước, mỏng dần khi lên cao
  float h = exp(-max(wpos.y - uWaterLevel, 0.0) * uFogHeight * 0.35);
  f *= mix(0.45, 1.0, h);
  f = clamp(f, 0.0, 1.0);
  vec3 fc = mix(uFogNear, uFogMid, smoothstep(0.0, 0.5, f));
  fc = mix(fc, uFogFar, smoothstep(0.5, 1.0, f));
  return mix(col, fc, f);
}
`;

const worldPosVertex = /* glsl */ `
  vec4 lyoWP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    lyoWP = instanceMatrix * lyoWP;
  #endif
  lyoWP = modelMatrix * lyoWP;
  vLyoWPos = lyoWP.xyz;
`;

/** Gắn uniform dùng chung vào shader */
function attachShared(shader, extra = {}) {
  Object.assign(shader.uniforms, shared, extra);
}

/** Thêm sương mù 3 màu vào một vật liệu có sẵn của three.js */
function patchFog(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLyoWPos;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n' + worldPosVertex);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLyoWPos;\n' + fogPars)
    .replace('#include <fog_fragment>', 'gl_FragColor.rgb = lyoApplyFog(gl_FragColor.rgb, vLyoWPos);');
}

// ---------------------------------------------------------------------
// Vật liệu tô màu bậc + chấm bi
// ---------------------------------------------------------------------
let gradientMap = null;
function getGradientMap() {
  if (gradientMap) return gradientMap;
  // 3 bậc sáng: tối – vừa – sáng
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradientMap = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

const halftoneFrag = /* glsl */ `
  {
    // Độ sáng trực tiếp tại điểm này (0 = trong bóng, 1 = được nắng chiếu)
    float baseLum = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.02);
    float dirLum = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
    float lit = clamp(dirLum / (baseLum * RECIPROCAL_PI * max(uSunIntensity, 0.001)), 0.0, 1.0);
    float shade = 1.0 - lit;

    // Lưới chấm bi xoay 45 độ, tính theo pixel màn hình
    vec2 frag = gl_FragCoord.xy / uPixelRatio;
    vec2 rp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * frag / uDotScale;
    vec2 cell = fract(rp) - 0.5;
    float radius = sqrt(clamp(shade * 0.95, 0.0, 1.0)) * 0.6;
    float dots = 1.0 - smoothstep(radius - 0.08, radius + 0.08, length(cell));

    // Nét gạch chéo chỉ có trong vùng thật tối
    float hatchLine = 1.0 - smoothstep(0.0, 0.16, abs(fract((frag.x - frag.y) / (uDotScale * 1.15)) - 0.5) * 2.0 - 0.0);
    float hatch = hatchLine * smoothstep(0.62, 0.8, shade);

    // chấm bi chỉ xuất hiện ở bậc tối và trong bóng đổ (bậc giữa để sạch như Lyo)
    float amount = clamp(dots * uDotStrength * smoothstep(0.45, 0.7, shade) + hatch * 0.35, 0.0, 0.85) * uHalftone;
    outgoingLight = mix(outgoingLight, outgoingLight * uDotTint * 1.6, amount);
  }
`;

/**
 * Tạo vật liệu tô màu bậc kiểu Lyo.
 * @param {object} opts  color, vertexColors, emissive, halftone (0..1), flatShading
 */
export function toonMaterial(opts = {}) {
  const mat = new THREE.MeshToonMaterial({
    color: opts.color ?? 0xffffff,
    vertexColors: !!opts.vertexColors,
    gradientMap: getGradientMap(),
    emissive: opts.emissive ?? 0x000000,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  const halftone = { value: opts.halftone ?? 1 };
  mat.userData.halftone = halftone;
  mat.onBeforeCompile = (shader) => {
    attachShared(shader, { uHalftone: halftone });
    patchFog(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uSunIntensity; uniform float uDotScale; uniform float uDotStrength;
        uniform vec3 uDotTint; uniform float uPixelRatio; uniform float uHalftone;`)
      .replace('#include <opaque_fragment>', halftoneFrag + '\n#include <opaque_fragment>');
    if (opts.onShader) opts.onShader(shader);
  };
  // Cho phép nhiều vật liệu dùng chung chương trình shader
  mat.customProgramCacheKey = () => 'lyo-toon' + (opts.cacheKey || '');
  return mat;
}

/** Vật liệu không chịu ánh sáng nhưng vẫn có sương mù (đèn lồng, mặt trời...) */
export function flatMaterial(opts = {}) {
  const mat = new THREE.MeshBasicMaterial({
    color: opts.color ?? 0xffffff,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true,
    blending: opts.blending ?? THREE.NormalBlending,
  });
  mat.onBeforeCompile = (shader) => { attachShared(shader); patchFog(shader); };
  mat.customProgramCacheKey = () => 'lyo-flat';
  return mat;
}

// ---------------------------------------------------------------------
// Viền đen dày ("vỏ lộn ngược": vẽ mặt sau, phồng ra theo pháp tuyến)
// ---------------------------------------------------------------------
const outlineMats = new Map();
export function outlineMaterial(thickness = 0.06) {
  if (outlineMats.has(thickness)) return outlineMats.get(thickness);
  const mat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const uThick = { value: thickness };
  mat.onBeforeCompile = (shader) => {
    attachShared(shader, { uThick });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uThick;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + normal * uThick;');
    patchFog(shader);
  };
  mat.customProgramCacheKey = () => 'lyo-outline';
  outlineMats.set(thickness, mat);
  return mat;
}

/** Tạo hình học cho viền: gộp đỉnh để pháp tuyến mượt, tránh viền bị nứt ở góc cạnh */
export function hullGeometry(geo) {
  const g = geo.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
  const merged = mergeVertices(g, 1e-3);
  merged.computeVertexNormals();
  return merged;
}

/** Gắn viền đen cho một Mesh (hoặc InstancedMesh) */
export function addOutline(mesh, thickness = 0.06) {
  const geo = hullGeometry(mesh.geometry);
  let hull;
  if (mesh.isInstancedMesh) {
    hull = new THREE.InstancedMesh(geo, outlineMaterial(thickness), mesh.count);
    hull.instanceMatrix = mesh.instanceMatrix; // dùng chung vị trí với vật thể gốc
  } else {
    hull = new THREE.Mesh(geo, outlineMaterial(thickness));
  }
  hull.castShadow = false;
  hull.receiveShadow = false;
  hull.frustumCulled = mesh.frustumCulled;
  hull.name = 'outline';
  mesh.add(hull);
  if (mesh.isInstancedMesh) {
    // Viền là con của InstancedMesh nên phải bù lại phép biến đổi
    hull.matrixAutoUpdate = false;
  }
  return hull;
}

/** Tô màu cho từng đỉnh của một hình (để gộp nhiều phần vào một mesh) */
export function paint(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
