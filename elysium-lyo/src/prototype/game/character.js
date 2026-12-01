// Model Boy và animation từ bản Elysium local do người dùng cung cấp.
// Tọa độ game/vật lý do Player quản lý; skeleton chỉ điều khiển dáng nhân vật.
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { toonMaterial } from '../render/style.js';

const STATES = ['idle', 'walk', 'run', 'jump', 'fall', 'swim'];
const HEIGHT = 1.85;

export class ElysiumCharacter {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'elysium-character';
    this.actions = {};
    this.state = null;
  }

  async load() {
    const loader = new FBXLoader();
    const base = `${import.meta.env.BASE_URL}character/elysium/`;
    const [model, ...animations] = await Promise.all([
      loader.loadAsync(base + 'boy.fbx'),
      ...STATES.map(state => loader.loadAsync(base + state + '.fbx')),
    ]);
    this.model = model;
    model.name = 'elysium-boy';
    const material = toonMaterial({ color: '#e6be8a', halftone: 0.12, cacheKey: '-elysium-character' });
    model.traverse(node => {
      if (!node.isMesh) return;
      const oldMaterials = Array.isArray(node.material) ? node.material : [node.material];
      oldMaterials.forEach(m => m.dispose());
      node.material = material;
      node.castShadow = node.receiveShadow = true;
      // FBX có animation: rest-pose bounds không bao quát được tay/chân ở mọi dáng.
      node.frustumCulled = false;
    });
    this.root.add(model);
    this.mixer = new THREE.AnimationMixer(model);
    STATES.forEach((state, i) => {
      const clip = animations[i].animations[0].clone();
      clip.name = state;
      // Giữ nhún theo trục Y, bỏ root motion X/Z để không lệch khỏi collider game.
      for (const track of clip.tracks) {
        if (!track.name.endsWith('Hips.position')) continue;
        for (let j = 0; j < track.values.length; j += 3) {
          track.values[j] = 0;
          track.values[j + 2] = 0;
        }
      }
      const action = this.mixer.clipAction(clip);
      if (state === 'jump') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
      this.actions[state] = action;
    });
    this.setState('idle', 0);
    this.mixer.update(0);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const scale = HEIGHT / (bounds.max.y - bounds.min.y);
    model.scale.setScalar(scale);
    model.position.y = -bounds.min.y * scale;
  }

  setState(state, blend = 0.16) {
    if (state === this.state) return;
    const next = this.actions[state];
    if (!next) return;
    const previous = this.actions[this.state];
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
    if (previous && blend > 0) next.crossFadeFrom(previous, blend, false);
    else previous?.stop();
    this.state = state;
  }

  update(dt, player, speed, preview = false) {
    if (!this.mixer) return;
    const state = preview ? 'idle' : player.swimming ? 'swim' : !player.grounded
      ? (player.velocity.y > 0 ? 'jump' : 'fall') : speed > 7 ? 'run' : speed > 0.3 ? 'walk' : 'idle';
    this.setState(state);
    if (state === 'walk') this.actions.walk.setEffectiveTimeScale(THREE.MathUtils.clamp(speed / 3.5, 0.6, 1.8));
    if (state === 'run') this.actions.run.setEffectiveTimeScale(THREE.MathUtils.clamp(speed / 6.5, 0.8, 1.8));
    this.mixer.update(dt);
  }
}
