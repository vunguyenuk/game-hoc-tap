// Hậu kỳ (xử lý ảnh sau khi vẽ xong cảnh 3D), giống "cảm giác" của Longhoang:
//  • Viền mực theo chiều sâu (đường bao quanh đồi, vật thể)
//  • Lệch màu nhẹ ở mép màn hình (chromatic aberration)
//  • Hạt nhiễu kiểu giấy in + tối nhẹ 4 góc

import * as THREE from 'three';
import { INK } from './style.js';

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = true;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());

    this.target = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples: 4,
      depthTexture: new THREE.DepthTexture(size.x, size.y),
    });

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.target.texture },
        tDepth: { value: this.target.depthTexture },
        uResolution: { value: size.clone() },
        uNear: { value: 0.1 },
        uFar: { value: 2000 },
        uCA: { value: 1 },
        uEdge: { value: 1 },
        uEdgeWidth: { value: 1 },
        uGrain: { value: 0.035 },
        uTime: { value: 0 },
        uInk: { value: INK.clone() },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor, tDepth;
        uniform vec2 uResolution;
        uniform float uNear, uFar, uCA, uEdge, uEdgeWidth, uGrain, uTime;
        uniform vec3 uInk;
        varying vec2 vUv;

        float linearDepth(float d) {
          float z = d * 2.0 - 1.0;
          return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
        }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

        void main() {
          vec2 c = vUv - 0.5;
          float dist = length(c);

          // Lệch màu: đỏ và xanh dương trượt nhẹ ra hai phía, mạnh dần về mép
          vec2 off = c * dist * 0.014 * uCA;
          vec3 col;
          col.r = texture2D(tColor, vUv + off).r;
          col.g = texture2D(tColor, vUv).g;
          col.b = texture2D(tColor, vUv - off).b;

          // Viền mực theo độ chênh chiều sâu
          if (uEdge > 0.0) {
            vec2 px = uEdgeWidth / uResolution;
            float dc = linearDepth(texture2D(tDepth, vUv).r);
            float dl = linearDepth(texture2D(tDepth, vUv - vec2(px.x, 0.0)).r);
            float dr = linearDepth(texture2D(tDepth, vUv + vec2(px.x, 0.0)).r);
            float du = linearDepth(texture2D(tDepth, vUv + vec2(0.0, px.y)).r);
            float dd = linearDepth(texture2D(tDepth, vUv - vec2(0.0, px.y)).r);
            // chỉ lấy cạnh nơi điểm bên cạnh nằm XA hơn (để nét nằm trên vật ở gần)
            float diff = max(max(dl - dc, dr - dc), max(du - dc, dd - dc)) / dc;
            float edge = smoothstep(0.08, 0.16, diff) * (1.0 - smoothstep(160.0, 420.0, dc));
            // Cỏ dùng alpha=0 trong target để giữ depth mà không phủ viền đen
            // lên hàng nghìn lá. Mọi pixel đầu ra của pass này vẫn opaque.
            float inkMask = smoothstep(0.65, 0.95, texture2D(tColor, vUv).a);
            col = mix(col, uInk, edge * uEdge * 0.9 * inkMask);
          }

          // Hạt nhiễu kiểu giấy in
          float g = hash(floor(vUv * uResolution / 1.5) + fract(uTime * 7.0) * 91.0) - 0.5;
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          col += g * uGrain * (0.25 + 0.75 * smoothstep(0.0, 0.5, lum));

          // Tối nhẹ các góc
          col *= 1.0 - smoothstep(0.45, 0.95, dist * 1.25) * 0.22;

          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  setQuality(q) {
    // 0: cực đại, 1: cân bằng, 2: hiệu năng
    this.target.samples = q === 0 ? 4 : q === 1 ? 2 : 0;
    this.material.uniforms.uCA.value = q === 2 ? 0 : 1;
    this.material.uniforms.uEdge.value = q === 2 ? 0.6 : 1;
    this.target.dispose(); // tạo lại bộ đệm với số mẫu khử răng cưa mới
  }

  setSize(w, h) {
    this.target.setSize(w, h);
    this.material.uniforms.uResolution.value.set(w, h);
    this.material.uniforms.uEdgeWidth.value = Math.max(1, Math.round(this.renderer.getPixelRatio()));
  }

  render(scene, camera, time) {
    const u = this.material.uniforms;
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    u.uTime.value = time;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }
}
