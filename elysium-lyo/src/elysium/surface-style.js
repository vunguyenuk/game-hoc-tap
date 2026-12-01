// Lớp trình bày: giữ model, lights, shadows và toàn bộ uniforms của Elysium.
// Loại nước/cỏ/trời khỏi halftone; hình ảnh cỏ được xử lý riêng trong grass-style.js.
const styled = new WeakSet();
const ink = /* glsl */ `
  {
    float lyoLum = max(dot(outgoingLight, vec3(0.299, 0.587, 0.114)), 0.001);
    float lyoBand = floor(lyoLum * 4.0 + 0.5) / 4.0;
    outgoingLight = mix(outgoingLight, outgoingLight * lyoBand / lyoLum, 0.28);
    vec2 lyoScreen = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / 5.0;
    float lyoShade = 1.0 - smoothstep(0.12, 0.65, lyoLum);
    float lyoDot = 1.0 - smoothstep(0.20, 0.30, length(fract(lyoScreen) - 0.5));
    outgoingLight *= 1.0 - lyoDot * lyoShade * 0.20;
  }
`;

export function applySurfaceStyle(scene, excluded = []) {
  scene.traverse(object => {
    if (!object.isMesh || !object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (excluded.includes(material)) continue;
      if (material.userData?.lyoTerrain) continue;
      if (material.userData?.lyoCharacter) continue;
      if (styled.has(material)) continue;
      styled.add(material);
      if (!material.isMeshLambertMaterial && !material.isMeshStandardMaterial && !material.isMeshPhongMaterial) continue;
      const originalCompile = material.onBeforeCompile;
      const originalKey = material.customProgramCacheKey();
      material.onBeforeCompile = function (shader, renderer) {
        originalCompile.call(this, shader, renderer);
        // Bổ sung trước output, sau khi ánh sáng và shadow gốc đã được tính xong.
        shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', ink + '\n#include <output_fragment>');
      };
      material.customProgramCacheKey = () => originalKey + ':lyo-presentation-v1';
      material.needsUpdate = true;
    }
  });
}
