import { buildClothingGeometry } from './clothing-geometry.js';

const styled = new WeakSet();

export function bodyRegion(bone, y, z) {
  if (/Head/.test(bone)) return y > 236 || (y > 226 && z > 48) ? 'cap' : 'skin';
  if (/Foot|Toe/.test(bone)) return y < 3 ? 'sole' : 'shoe';
  return 'skin';
}

function addGarment(body, kind, game, nativeCompile) {
  const geometry = buildClothingGeometry(body.geometry, kind);
  const material = body.material.clone();
  material.color.set(kind === 'shirt' ? '#237e79' : '#293e58');
  material.vertexColors = false;
  material.userData.lyoCharacter = true;
  material.side = game.visuals.DoubleSide;
  const originalKey = nativeCompile.toString();
  const uniforms = { lyoClothTime: { value: 0 }, lyoClothMotion: { value: 0 } };
  material.onBeforeCompile = function (shader, renderer) {
    nativeCompile.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec2 lyoCloth; varying vec2 lyoFabricMask; varying vec3 lyoFabricPosition;
      uniform float lyoClothTime; uniform float lyoClothMotion;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      lyoFabricMask = lyoCloth; lyoFabricPosition = position;
      float lyoFlutter = sin(position.y * 0.12 + position.x * 0.08 + lyoClothTime * (2.0 + lyoClothMotion * 1.8));
      float lyoBreeze = sin(position.x * 0.1 + lyoClothTime * 1.4);
      // Lay ra ngoài bề mặt da, tránh lỗ lộ thân khi gấu vải co vào.
      float lyoLift = (lyoFlutter * 0.5 + 0.5) * (0.6 + lyoClothMotion * 1.7) + (lyoBreeze * 0.5 + 0.5) * 0.35;
      transformed += normal * lyoCloth.x * lyoLift;
    `);
    shader.fragmentShader = 'varying vec2 lyoFabricMask; varying vec3 lyoFabricPosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 lyoWeaveUV = lyoFabricPosition.xy * 4.5;
      float lyoWeave = sin(lyoWeaveUV.x) * sin(lyoWeaveUV.y);
      float lyoWeaveFade = 1.0 - smoothstep(0.4, 1.5, max(fwidth(lyoWeaveUV.x), fwidth(lyoWeaveUV.y)));
      diffuseColor.rgb *= (1.0 + lyoWeave * lyoWeaveFade * 0.045) * mix(1.0, 0.82, lyoFabricMask.y);
    `);
  };
  material.customProgramCacheKey = () => originalKey + ':lyo-tailored-fabric-v3';
  material.extensions = { ...material.extensions, derivatives: true };
  const shell = new body.constructor(geometry, material);
  shell.name = 'lyo-' + kind;
  shell.position.copy(body.position); shell.quaternion.copy(body.quaternion); shell.scale.copy(body.scale);
  shell.bindMode = body.bindMode;
  shell.bind(body.skeleton, body.bindMatrix);
  shell.castShadow = body.castShadow; shell.receiveShadow = body.receiveShadow;
  shell.frustumCulled = body.frustumCulled;
  shell.onBeforeRender = () => {
    uniforms.lyoClothTime.value = game.water.material.uniforms.uTime.value;
    uniforms.lyoClothMotion.value = game.player.currentAction === 2 ? 1 : game.player.currentAction === 1 ? 0.5 : 0;
  };
  shell.userData.lyoGarment = kind;
  shell.userData.lyoFabricUniforms = uniforms;
  body.parent.add(shell);
  return shell;
}

export function applyCharacterStyle(game) {
  const bodies = [];
  game.player?.characterFSM?.characterModel?.traverse(mesh => {
    if (mesh.isSkinnedMesh && mesh.name === 'Boy' && !styled.has(mesh)) bodies.push(mesh);
  });
  for (const body of bodies) {
    const geometry = body.geometry, attributes = geometry.attributes;
    const nativeCompile = body.material.onBeforeCompile;
    body.material.userData.lyoCharacter = true;
    const Color = body.material.color.constructor;
    const palette = Object.fromEntries(Object.entries({ skin: '#dda276', cap: '#df8b25', shoe: '#6b4231', sole: '#e5d5ae' })
      .map(([key, hex]) => [key, new Color(hex)]));
    const colors = new Float32Array(attributes.position.count * 3), regions = {};
    for (let i = 0; i < attributes.position.count; i++) {
      let dominant = 0;
      for (let k = 1; k < 4; k++) if (attributes.skinWeight.array[i * 4 + k] > attributes.skinWeight.array[i * 4 + dominant]) dominant = k;
      const bone = body.skeleton.bones[attributes.skinIndex.array[i * 4 + dominant]].name;
      const region = bodyRegion(bone, attributes.position.getY(i), attributes.position.getZ(i)), color = palette[region];
      colors.set([color.r, color.g, color.b], i * 3); regions[region] = (regions[region] || 0) + 1;
    }
    geometry.setAttribute('color', new attributes.position.constructor(colors, 3));
    body.material.color.set('#ffffff'); body.material.vertexColors = true; body.material.needsUpdate = true;
    for (const kind of ['shirt', 'shorts']) {
      const shell = addGarment(body, kind, game, nativeCompile);
      regions[kind] = shell.geometry.attributes.position.count;
    }
    body.userData.lyoClothing = regions;
    styled.add(body);
  }
}
