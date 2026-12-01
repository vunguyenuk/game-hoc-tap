const styled = new WeakSet();

// Dùng đúng mask phân bố cỏ của Elysium: chỗ cỏ mọc xanh, khoảng trống thành đất ấm.
export function applyTerrainStyle(game) {
  const mask = game.visuals?.grassDensityMap;
  if (!mask || !game.scene) return;
  game.scene.traverse(object => {
    const material = object.material;
    if (!object.isMesh || !material || styled.has(material)) return;
    if (!material.onBeforeCompile.toString().includes('uniform vec3 grassColor;')) return;
    styled.add(material);
    material.userData.lyoTerrain = true;
    const originalCompile = material.onBeforeCompile, originalKey = material.customProgramCacheKey();
    material.onBeforeCompile = function (shader, renderer) {
      originalCompile.call(this, shader, renderer);
      shader.uniforms.lyoGrassMask = { value: mask };
      shader.vertexShader = 'varying vec2 lyoGroundUV;\nvarying vec3 lyoGroundPosition;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        lyoGroundUV = uv;
        lyoGroundPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `);
      shader.fragmentShader = `
        uniform sampler2D lyoGrassMask;
        varying vec2 lyoGroundUV;
        varying vec3 lyoGroundPosition;
        float lyoGroundNoise(vec2 p) {
          vec2 cell = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          vec4 n = fract(sin(vec4(dot(cell,vec2(127.1,311.7)), dot(cell+vec2(1,0),vec2(127.1,311.7)),
            dot(cell+vec2(0,1),vec2(127.1,311.7)), dot(cell+vec2(1,1),vec2(127.1,311.7)))) * 43758.5453);
          return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
        }
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        'diffuseColor.rgb *= mix(grassColor,beachColor,smoothstep(step1,step2,vColor.r));', `
        float lyoCoverage = texture2D(lyoGrassMask, vec2(lyoGroundUV.x, ${mask.flipY ? '1.0 - lyoGroundUV.y' : 'lyoGroundUV.y'})).g;
        float lyoMottle = lyoGroundNoise(lyoGroundPosition.xz * 0.035);
        float lyoClearing = smoothstep(0.53, 0.68, lyoCoverage + (lyoMottle - 0.5) * 0.045);
        float lyoShore = smoothstep(step1,step2,vColor.r);
        vec3 lyoGroundColor = mix(grassColor, beachColor, max(lyoClearing, lyoShore));
        lyoGroundColor = pow(lyoGroundColor, vec3(1.35));
        float lyoGrain = lyoGroundNoise(lyoGroundPosition.xz * 1.25);
        diffuseColor.rgb *= lyoGroundColor * (0.93 + lyoMottle * 0.10 + (lyoGrain - 0.5) * 0.035);
      `);
    };
    material.customProgramCacheKey = () => originalKey + ':lyo-ground-v2';
    material.needsUpdate = true;
  });
}
