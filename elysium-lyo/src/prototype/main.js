// =====================================================================
//  ELYSIUM · ĐẢO BÍ ẨN
//  Chức năng theo Elysium, phong cách theo Longhoang (Lyo). Viết lại từ đầu.
//  File này ghép mọi phần lại với nhau và chạy vòng lặp của game.
// =====================================================================

import '@fontsource/paytone-one/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import './ui/ui.css';

import * as THREE from 'three';
import { settings, Quality } from './core/settings.js';
import { input } from './core/input.js';
import { audio } from './core/audio.js';
import { shared } from './render/style.js';
import { Post } from './render/post.js';
import { Nature } from './world/nature.js';
import { Terrain } from './world/terrain.js';
import { Water } from './world/water.js';
import { Sky } from './world/sky.js';
import { Vegetation } from './world/vegetation.js';
import { Bridges, HalloweenProps } from './world/props.js';
import { Player } from './game/player.js';
import { CameraRig } from './game/camera.js';
import { PowerUps } from './game/powers.js';
import { Loader } from './ui/loader.js';
import { Hud } from './ui/hud.js';
import { SettingsPanel } from './ui/settingsPanel.js';
import { NatureManager } from './ui/natureManager.js';
import { startTutorial, askSeason } from './ui/onboarding.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Dùng cho việc kiểm tra tự động (không ảnh hưởng khi chơi)
const debug = new URLSearchParams(location.search).has('debug');

async function boot() {
  const loader = new Loader();
  loader.setProgress(0.04, 'ĐANG CHUẨN BỊ...');

  // ---------------- Trình vẽ ----------------
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor('#e9e4da');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
  camera.position.set(140, 110, 140);
  camera.lookAt(0, 0, 0);

  const post = new Post(renderer);

  // ---------------- Thế giới ----------------
  await nextFrame();
  const nature = new Nature();
  loader.setProgress(0.15, 'ĐANG ĐẮP ĐẢO...');
  await nextFrame();
  const terrain = new Terrain(nature.terrainProps.terrain);
  scene.add(terrain.mesh);

  loader.setProgress(0.32, 'ĐANG ĐỔ NƯỚC BIỂN...');
  await nextFrame();
  const water = new Water(terrain, nature.waterProps);
  scene.add(water.mesh);
  const sky = new Sky();
  scene.add(sky.group);

  loader.setProgress(0.5, 'ĐANG TRỒNG CÂY...');
  await nextFrame();
  const vegetation = new Vegetation(terrain, nature.terrainProps.grass);
  scene.add(vegetation.group);

  const bridges = new Bridges(terrain);
  scene.add(bridges.group);
  const halloween = new HalloweenProps(terrain, vegetation.treeSpots);
  scene.add(halloween.group);

  loader.setProgress(0.66, 'ĐANG TẢI NHÂN VẬT...');
  await nextFrame();
  const player = new Player({ terrain, bridges, water, colliders: vegetation.colliders });
  await player.loadCharacter();
  scene.add(player.root, player.blob);
  const rig = new CameraRig(camera, canvas, terrain);
  const powers = new PowerUps(scene, terrain);

  // ---------------- Ánh sáng ----------------
  const hemi = new THREE.HemisphereLight('#fff', '#6b5a4a', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3e0', 2.6);
  sun.castShadow = true;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -48;
  sun.shadow.camera.right = sun.shadow.camera.top = 48;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  // ---------------- Chất lượng hình ----------------
  const applyQuality = () => {
    const q = settings.quality;
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(q === Quality.Extreme ? Math.min(dpr, 2) : q === Quality.Optimal ? Math.min(dpr, 1.5) : 1);
    const map = q === Quality.Extreme ? 2048 : q === Quality.Optimal ? 1024 : 512;
    if (sun.shadow.mapSize.x !== map) {
      sun.shadow.mapSize.set(map, map);
      sun.shadow.map?.dispose(); sun.shadow.map = null;
    }
    vegetation.setGrassDensity(q === Quality.Extreme ? 1 : q === Quality.Optimal ? 0.8 : 0.4);
    post.setQuality(q);
    resize();
  };
  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    post.setSize(size.x, size.y);
    shared.uPixelRatio.value = renderer.getPixelRatio();
  };
  window.addEventListener('resize', resize);
  settings.on('quality', applyQuality);
  applyQuality();

  // ---------------- Giao diện ----------------
  let natureUI;
  const hud = new Hud({ powers, onOpenNature: (section) => natureUI.toggle(section) });
  new SettingsPanel();
  natureUI = new NatureManager({ nature, terrain, water, vegetation, powers, sky });

  // Đã có sức mạnh Thời gian từ lần chơi trước → ngày đêm tự chạy (giống bản gốc)
  if (powers.has('timer')) { nature.properties.dynamicDay = true; nature.properties.daySpeed = 600; natureUI.refreshAll(); }

  powers.on('unlock', (def) => {
    audio.collect();
    hud.markUnlocked(def, true);
    hud.toast(def);
    if (def.key === 'timer') { nature.properties.dynamicDay = true; nature.properties.daySpeed = 600; }
    natureUI.syncVisibility();
    natureUI.refreshAll();
  });

  settings.on('season', () => {
    halloween.group.visible = settings.halloween;
    sky.cloudMat.color.set(settings.halloween ? '#8a7aa0' : '#ffffff');
  });

  // ---------------- Vòng lặp ----------------
  let playing = false;
  let time = 0;
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    shared.uTime.value = time;

    nature.update(dt, camera.position.y);
    const cur = nature.current;

    // Bầu trời
    const su = sky.uniforms;
    su.uDown.value.copy(cur.sky.down); su.uMid.value.copy(cur.sky.mid); su.uUp.value.copy(cur.sky.up);
    su.uStep1.value = nature.skyProps.step1; su.uStep2.value = nature.skyProps.step2;
    su.uSoft1.value = nature.skyProps.sharpness1; su.uSoft2.value = nature.skyProps.sharpness2;
    su.uSunDir.value.copy(cur.sunDir);
    su.uNight.value = Math.max(cur.night, nature.halloweenBlend);
    sky.starMat.opacity = Math.max(cur.night, nature.halloweenBlend * 0.7);
    renderer.setClearColor(cur.fog.far);

    // Ánh sáng
    sun.intensity = cur.light;
    sun.color.copy(cur.lightColor);
    hemi.color.copy(cur.sky.mid).lerp(new THREE.Color('#ffffff'), 0.45);
    if (nature.halloweenBlend > 0.01) hemi.color.lerp(nature.halloweenAmbient, nature.halloweenBlend);
    hemi.intensity = 0.55 + 0.6 * (1 - cur.night);
    const amb = nature.ambientFactor * (1 - 0.45 * cur.night);
    water.uniforms.uLight.value = amb;
    vegetation.grassUniforms.uLight.value = amb;

    if (playing) {
      const move = input.getMove();
      // chia nhỏ bước vật lý cho ổn định
      const steps = 3;
      for (let i = 0; i < steps; i++) player.update(dt / steps, move, input.sprint, input.jump, rig.heading, time);
      // Chui dưới gầm cầu → camera hạ thấp để vẫn nhìn thấy nhân vật
      const deck = bridges.deckAt(player.position.x, player.position.z);
      rig.cover = !!deck && player.position.y < deck.y - 0.7;
      rig.update(dt, player);
      powers.update(dt, time, player.position);
      audio.update(dt, player.position.y, 0);
    } else {
      // Trước khi vào game: camera bay vòng chậm trên đảo
      const a = time * 0.05;
      camera.position.set(Math.cos(a) * 150, 95, Math.sin(a) * 150);
      camera.lookAt(0, 0, 0);
      player.animate(dt, 0, time, true);
    }

    // Bóng đổ đi theo người chơi
    tmp.copy(player.position);
    sun.target.position.copy(tmp);
    sun.position.copy(tmp).addScaledVector(cur.lightDir, 120);

    vegetation.update(dt, time, player, cur.lightDir);
    sky.update(dt, camera);
    halloween.update(time);
    natureUI.tick();

    post.render(scene, camera, time);
    requestAnimationFrame(frame);
  }

  // ---------------- Biên dịch shader trước ----------------
  loader.setProgress(0.82, 'ĐANG PHA MÀU...');
  await nextFrame();
  renderer.compile(scene, camera);
  requestAnimationFrame(frame);
  await wait(300);

  if (debug) window.__game = { renderer, scene, camera, player, rig, powers, nature, natureUI, hud, settings, terrain, input, audio, vegetation };

  // ---------------- Chờ người chơi bấm "Khám phá" ----------------
  const { muted } = await loader.ready();
  audio.setMuted(muted);
  audio.unlock();
  audio.click();

  const bars = document.querySelector('.cinebars');
  bars.classList.add('closed');
  await wait(650);
  loader.hide();
  playing = true;
  rig.enabled = true;
  rig.smoothTarget.copy(player.position);
  rig.playIntro(5);
  input.enable();
  hud.show();
  bars.classList.remove('closed');
  await wait(900);
  askSeason(startTutorial);
}

boot().catch((err) => {
  console.error(err);
  const label = document.getElementById('loader-label');
  if (label) label.textContent = /WebGL/i.test(err.message)
    ? 'LỖI: MÁY KHÔNG HỖ TRỢ WEBGL2' : 'KHÔNG TẢI ĐƯỢC GAME. HÃY THỬ TẢI LẠI.';
});
