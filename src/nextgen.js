import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const canvas = document.querySelector('#renderCanvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eb6c4);
scene.environmentIntensity = 1.18;
scene.fog = new THREE.FogExp2(0x9eb6c4, 0.0028);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 650);
camera.position.set(0, 4.2, -9);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const hemi = new THREE.HemisphereLight(0xdcecff, 0x33343a, 1.25);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe4c2, 3.1);
sun.position.set(-65, 95, -35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -95; sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95; sun.shadow.camera.bottom = -95;
sun.shadow.bias = -0.00018;
sun.shadow.normalBias = 0.025;
scene.add(sun);
scene.add(sun.target);

const loader = new GLTFLoader();
const status = document.querySelector('#loading-status');
const progress = document.querySelector('#loading-progress');
const setStatus = (label, pct) => {
  if (status) status.textContent = label;
  if (progress) progress.style.width = Math.max(3, Math.min(100, pct)) + '%';
};

const ASSETS = {
  cityBlock: 'https://cdn.mint.gg/owned-artifacts/eeda57e53faeeb24ebe3029cb314513594bcfa10535a1046ba715446d9048263',
  apartmentTower: 'https://cdn.mint.gg/owned-artifacts/7fb990653cda8d88b941cb30e03141b28e8fd1c90cceb10ab01399bfac90972a',
  storefront: 'https://cdn.mint.gg/owned-artifacts/c50a50e3a3df5ddd1d2ea5a95c7147283b17b88644f43d9045376b93600f5e8f',
  cityBuilding: 'https://cdn.mint.gg/owned-artifacts/45dece1a5ddba598c2d931ff6c5715c9efe5457bd4642381aed5af4e02e15aed',
  taxi: 'https://cdn.mint.gg/owned-artifacts/ba29b4e7915f2f217cc8167fdc081b1a31bd33a219c5cbf4f1bf09e3f4d97264',
  dumpster: 'https://cdn.mint.gg/owned-artifacts/ff1b25abc37cfe440878de4a4a06695f2f9c311c59664eb63d0ebc66a59f9b96'
};

const asphaltCanvas = document.createElement('canvas');
asphaltCanvas.width = asphaltCanvas.height = 512;
const ac = asphaltCanvas.getContext('2d');
ac.fillStyle = '#30343a'; ac.fillRect(0, 0, 512, 512);
let seed = 9137;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < 22000; i++) {
  const v = Math.floor(35 + rand() * 55);
  ac.fillStyle = `rgba(${v},${v},${v},${0.05 + rand() * 0.12})`;
  const s = rand() * 2.2 + 0.3;
  ac.fillRect(rand() * 512, rand() * 512, s, s);
}
const asphaltTexture = new THREE.CanvasTexture(asphaltCanvas);
asphaltTexture.wrapS = asphaltTexture.wrapT = THREE.RepeatWrapping;
asphaltTexture.repeat.set(28, 28);
asphaltTexture.colorSpace = THREE.SRGBColorSpace;
const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTexture, color: 0x85888b, roughness: 0.94 });
const concrete = new THREE.MeshStandardMaterial({ color: 0xaaa9a3, roughness: 0.92 });
const paint = new THREE.MeshStandardMaterial({ color: 0xe6dfc8, roughness: 0.82 });
const darkGlass = new THREE.MeshPhysicalMaterial({ color: 0x172b3a, roughness: 0.22, metalness: 0.32, clearcoat: 0.6 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), asphalt);
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; scene.add(ground);

function slab(w, d, x, z, material, y = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), material);
  m.position.set(x, y - 0.12, z); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m;
}
function laneMark(x, z, w = 3.1, d = 0.13) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), paint);
  m.position.set(x, 0.012, z); scene.add(m);
}
// A broad Manhattan avenue and two cross streets. Geometry is limited to infrastructure;
// all recognizable architecture, vehicles and street props are loaded as authored GLBs.
slab(260, 7, 0, -13.1, concrete, 0.03);
slab(260, 7, 0, 13.1, concrete, 0.03);
slab(7, 260, -53, 0, concrete, 0.03);
slab(7, 260, 53, 0, concrete, 0.03);
for (let z = -118; z <= 118; z += 12) {
  laneMark(-4.7, z); laneMark(4.7, z);
}
for (let x = -118; x <= 118; x += 12) {
  laneMark(x, -53); laneMark(x, 53);
}
for (const x of [-8.8, 8.8]) {
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 260), paint);
  line.position.set(x, 0.015, 0); scene.add(line);
}

const colliders = [];
const assetGroups = {};
async function loadAsset(key) {
  const gltf = await loader.loadAsync(ASSETS[key]);
  const root = gltf.scene;
  root.traverse(o => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  assetGroups[key] = root;
  return root;
}
function placeAsset(key, position, targetHeight, rotation = 0, label = '') {
  const source = assetGroups[key];
  if (!source) return null;
  const object = source.clone(true);
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3(); box.getSize(size);
  const scale = targetHeight / Math.max(size.y, 0.01);
  object.scale.setScalar(scale);
  object.position.set(position[0], -box.min.y * scale, position[2]);
  object.rotation.y = rotation;
  object.updateMatrixWorld(true);
  scene.add(object);
  const bounds = new THREE.Box3().setFromObject(object);
  if (label) colliders.push({ minX: bounds.min.x - 0.8, maxX: bounds.max.x + 0.8, minZ: bounds.min.z - 0.8, maxZ: bounds.max.z + 0.8, label });
  return object;
}
function makeSign(text, x, y, z, width = 5.4) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#17252c'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#f5e7c4'; ctx.fillRect(12, 12, c.width - 24, c.height - 24);
  ctx.fillStyle = '#9c392d'; ctx.font = '900 118px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 132);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.25), mat);
  sign.position.set(x, y, z); scene.add(sign); return sign;
}

let player = null, playerMixer = null, locomotion = null, selectedCharacter = 'Jerry';
const npcs = [];
const npcDialogue = { Jerry: 'What is the deal with the weather today?', George: 'I was in the pool! It was cold!', Elaine: 'Get out! That is unbelievable.', Kramer: 'Giddy up!' };
let playerPosition = new THREE.Vector3(0, 0, 7);
let verticalVelocity = 0, onGround = true, yaw = 0, pitch = 0.24;
let taxi = null, inTaxi = false, taxiSpeed = 0;
const keys = new Set();
const clock = new THREE.Clock();
let started = false, worldReady = false, gameMode = 'on-foot';
const toast = document.querySelector('#toast');
let toastTimer = 0;
function notify(message) {
  if (!toast) return;
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
}

const cast = {
  Jerry: {
    params: { name: 'Jerry', seed: 1975, gender: 1, ageYears: 40, caucasian: 1, muscle: 0.48, weight: 0.42, height: 0.56, hair: 'crop_taper', hairTint: '#3b2b24', outfit: 'male_casualsuit01', outfitTint: '#e6e0d3', shoes: 'shoes01' },
    colors: { outfit: '#e5dfd2', shoes: '#34302b' }
  },
  George: {
    params: { name: 'George', seed: 1959, gender: 1, ageYears: 40, caucasian: 1, muscle: 0.32, weight: 0.82, height: 0.42, hair: 'skin_cut', facialHair: 'stubble', outfit: 'male_casualsuit02', outfitTint: '#5d6571', shoes: 'shoes02' },
    colors: { outfit: '#657184', shoes: '#28282a' }
  },
  Elaine: {
    params: { name: 'Elaine', seed: 1962, gender: 0, ageYears: 35, caucasian: 1, muscle: 0.42, weight: 0.48, height: 0.5, hair: 'bob01', hairTint: '#5a3927', outfit: 'female_casualsuit01', outfitTint: '#8b5a43', shoes: 'shoes05' },
    colors: { outfit: '#8b5a43', shoes: '#332b29' }
  },
  Kramer: {
    params: { name: 'Kramer', seed: 1959, gender: 1, ageYears: 40, caucasian: 1, muscle: 0.44, weight: 0.38, height: 0.62, hair: 'afro01', hairTint: '#8a6747', outfit: 'set_street_tee_jeans', shoes: 'sneakers' },
    colors: { outfit: '#4b5b66', shoes: '#d5d1c6' }
  }
};

async function buildCharacter(name, detail = 'high', animations = ['idle', 'walk', 'run', 'jump']) {
  const { createCharacter } = await import('ara3d');
  const spec = cast[name] || cast.Jerry;
  const actor = await createCharacter({ kind: 'ara-character', version: 1, params: spec.params }, {
    detail, animations, colors: spec.colors,
    onProgress: (label, fraction) => setStatus(`Building ${name.toUpperCase()} · ${label}`, 18 + fraction * 20)
  });
  return actor;
}
async function addPlayer(name) {
  if (player) { scene.remove(player); playerMixer?.stopAllAction(); player.dispose?.(); }
  const actor = await buildCharacter(name, 'high');
  player = actor.scene;
  player.scale.setScalar(1);
  player.position.copy(playerPosition);
  player.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(player);
  playerMixer = new THREE.AnimationMixer(player);
  locomotion = actor.locomotion(playerMixer);
  
  window.__NY_SHOWDOWN__.actor = actor;
  selectedCharacter = name;
  const select = document.querySelector('#character-select');
  if (select) select.value = name;
}

async function addNPC(name, position) {
  const actor = await buildCharacter(name, 'medium', ['idle', 'walk']);
  const model = actor.scene;
  model.position.set(position[0], 0, position[2]);
  model.rotation.y = position[3] ?? Math.PI;
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const idle = actor.clip('idle');
  if (idle) mixer.clipAction(idle).play();
  npcs.push({ name, actor, model, mixer, position: new THREE.Vector3(position[0], 0, position[2]) });
}
function nearestNpc() {
  if (!player || inTaxi) return null;
  let nearest = null, best = 3.8;
  for (const npc of npcs) {
    const d = playerPosition.distanceTo(npc.position);
    if (d < best) { nearest = npc; best = d; }
  }
  return nearest;
}

async function buildWorld() {
  setStatus('Loading authored New York assets', 10);
  const keysToLoad = ['cityBlock', 'apartmentTower', 'storefront', 'cityBuilding', 'taxi', 'dumpster'];
  const results = await Promise.allSettled(keysToLoad.map(loadAsset));
  const loaded = new Set(results.flatMap((r, i) => r.status === 'fulfilled' ? [keysToLoad[i]] : []));
  const required = ['storefront', 'cityBuilding', 'taxi', 'dumpster'];
  const missing = required.filter(key => !loaded.has(key));
  if (missing.length) throw new Error('Required authored 3D assets failed to load: ' + missing.join(', '));
  if (loaded.has('storefront')) {
    placeAsset('storefront', [0, 0, -31], 8.2, 0, 'Monk’s Cafe');
    placeAsset('storefront', [20, 0, -31], 8.2, 0, 'storefront');
    makeSign("MONK'S CAFE", 0, 4.5, -27.15, 5.4);
  }
  if (loaded.has('cityBuilding')) {
    placeAsset('cityBuilding', [-22, 0, -31], 17, 0, 'apartment');
    placeAsset('cityBuilding', [24, 0, 34], 17, Math.PI, 'apartment');
  }
  if (loaded.has('apartmentTower')) placeAsset('apartmentTower', [48, 0, -48], 38, 0, 'tower');
  if (loaded.has('cityBlock')) {
    placeAsset('cityBlock', [-52, 0, 28], 22, Math.PI / 2, 'city block');
    placeAsset('cityBlock', [60, 0, 28], 22, -Math.PI / 2, 'city block');
  }
  if (loaded.has('dumpster')) {
    placeAsset('dumpster', [-13, 0, -23], 1.9, 0);
    placeAsset('dumpster', [13, 0, -23], 1.9, Math.PI);
  }
  if (loaded.has('taxi')) {
    taxi = placeAsset('taxi', [0, 0, 13], 1.45, 0);
    placeAsset('taxi', [-7, 0, -2], 1.45, Math.PI);
    placeAsset('taxi', [8, 0, 54], 1.45, 0);
  }
  // A restrained distant skyline provides depth without using repeated toy-like building primitives.
  if (loaded.has('apartmentTower')) {
    for (let i = 0; i < 6; i++) {
      const obj = placeAsset('apartmentTower', [-95 + i * 38, 0, -112], 48 + (i % 3) * 10, (i % 2) * Math.PI, '');
      if (obj) obj.traverse(m => { if (m.isMesh) m.castShadow = false; });
    }
  }
  if (results.some(r => r.status === 'rejected')) {
    console.warn('Some authored assets could not be loaded', results.filter(r => r.status === 'rejected'));
  }
  setStatus('Preparing real-time lighting', 48);
  try {
    const hdr = await new RGBELoader().loadAsync('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/urban_street_01_2k.hdr');
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
  } catch (error) { console.warn('HDR environment unavailable; using physical sun and sky fill.', error); }
  worldReady = true;
}

const playerRadius = 0.48;
function blocked(x, z) {
  if (Math.abs(x) > 122 || Math.abs(z) > 122) return true;
  return colliders.some(c => x + playerRadius > c.minX && x - playerRadius < c.maxX && z + playerRadius > c.minZ && z - playerRadius < c.maxZ);
}
function updateMovement(dt) {
  if (!player) return;
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  let x = 0, z = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) { x += forward.x; z += forward.z; }
  if (keys.has('KeyS') || keys.has('ArrowDown')) { x -= forward.x; z -= forward.z; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { x += right.x; z += right.z; }
  if (keys.has('KeyA') || keys.has('ArrowLeft')) { x -= right.x; z -= right.z; }
  const moving = Math.hypot(x, z) > 0.001;
  if (moving) { const len = Math.hypot(x, z); x /= len; z /= len; }
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = running ? 7.2 : 4.2;
  if (inTaxi) {
    taxiSpeed += ((moving ? (keys.has('KeyS') ? -7 : 10) : 0) - taxiSpeed) * Math.min(1, dt * 2.2);
    const steering = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0);
    taxi.rotation.y += steering * dt * Math.min(1, Math.abs(taxiSpeed) / 5) * 0.8;
    taxi.position.x += Math.sin(taxi.rotation.y) * taxiSpeed * dt;
    taxi.position.z += Math.cos(taxi.rotation.y) * taxiSpeed * dt;
    playerPosition.copy(taxi.position);
  } else {
    const nextX = playerPosition.x + x * speed * dt;
    const nextZ = playerPosition.z + z * speed * dt;
    if (!blocked(nextX, playerPosition.z)) playerPosition.x = nextX;
    if (!blocked(playerPosition.x, nextZ)) playerPosition.z = nextZ;
    if (moving) player.rotation.y = Math.atan2(x, z);
    if (keys.has('Space') && onGround) { verticalVelocity = 7.4; onGround = false; }
    verticalVelocity -= 19.5 * dt;
    playerPosition.y += verticalVelocity * dt;
    if (playerPosition.y <= 0) { playerPosition.y = 0; verticalVelocity = 0; onGround = true; }
    player.position.copy(playerPosition);
    if (locomotion) locomotion.speed = moving ? speed : 0;
  }
  if (playerMixer) { playerMixer.update(dt); window.__NY_SHOWDOWN__.actor?.update?.(dt); }
  for (const npc of npcs) { npc.mixer.update(dt); npc.actor.update?.(dt); }
  window.__NY_SHOWDOWN__.playerPosition = playerPosition.toArray();
}
function updateCamera(dt) {
  const targetSource = inTaxi && taxi ? taxi.position : playerPosition;
  const target = new THREE.Vector3(targetSource.x, targetSource.y + (inTaxi ? 1.35 : 1.42), targetSource.z);
  const distance = inTaxi ? 10.5 : 7.6;
  const desired = new THREE.Vector3(
    target.x + Math.sin(yaw) * distance,
    target.y + 2.5 + pitch * 5.2,
    target.z - Math.cos(yaw) * distance
  );
  camera.position.lerp(desired, 1 - Math.exp(-dt * 7.5));
  camera.lookAt(target);
}
function nearestTaxi() {
  if (!taxi || inTaxi) return false;
  return playerPosition.distanceTo(taxi.position) < 5.2;
}
function interact() {
  if (!started) return;
  if (inTaxi) {
    inTaxi = false; gameMode = 'on-foot'; player.visible = true;
    playerPosition.set(taxi.position.x + 2.2, 0, taxi.position.z);
    player.position.copy(playerPosition); taxiSpeed = 0; notify('You stepped out of the cab.');
    return;
  }
  const nearbyNpc = nearestNpc();
  if (nearbyNpc) { notify(nearbyNpc.name + ': “' + (npcDialogue[nearbyNpc.name] || 'Hey, how are you?') + '”'); return; }
  if (nearestTaxi()) {
    inTaxi = true; gameMode = 'driving'; player.visible = false; notify('Taxi unlocked · WASD to drive · E to exit.');
    return;
  }
  if (Math.abs(playerPosition.z + 27) < 8 && Math.abs(playerPosition.x) < 14) {
    notify("Monk's Cafe · Open for business.");
  } else notify('Nothing to interact with here.');
}
function updateHud() {
  const label = document.querySelector('#location-label');
  if (label) label.textContent = playerPosition.z < -20 ? "UPPER WEST SIDE" : playerPosition.z > 28 ? "MIDTOWN" : "MANHATTAN";
  const mode = document.querySelector('#mode-label');
  if (mode) mode.textContent = inTaxi ? 'DRIVING' : 'FREE ROAM';
  const hint = document.querySelector('#interaction-hint');
  if (hint) hint.textContent = inTaxi ? 'E  EXIT TAXI' : nearestTaxi() ? 'E  ENTER TAXI' : 'WASD MOVE  ·  SHIFT RUN  ·  SPACE JUMP';
}

window.__NY_SHOWDOWN__ = {
  scene, camera, renderer,
  getPlayerPosition: () => playerPosition.toArray(),
  getCameraPosition: () => camera.position.toArray(),
  getState: () => ({ ready: worldReady, started, mode: gameMode, vehicle: inTaxi, character: selectedCharacter, assets: Object.keys(assetGroups), playerLoaded: Boolean(player), npcCount: npcs.length }),
  actor: null
};

let lastFrame = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.04);
  if (started) {
    updateMovement(dt);
    updateCamera(dt);
    updateHud();
  }
  renderer.render(scene, camera);
}
frame();

const worldPromise = buildWorld();
worldPromise.then(() => {
  setStatus('City ready', 100);
  requestAnimationFrame(() => document.querySelector('#loading-screen')?.classList.add('done'));
}).catch(error => {
  window.__NY_LOAD_ERROR__ = error?.stack || String(error);
  setStatus('CITY ASSET LOAD FAILED', 100);
  console.error('The authored city could not be loaded', error);
});

async function startGame() {
  if (started) return;
  const button = document.querySelector('#enter-world');
  button?.setAttribute('disabled', 'true');
  document.querySelector('#loading-screen')?.classList.remove('done');
  setStatus('Preparing your character', 55);
  try {
    await worldPromise;
    const chosen = document.querySelector('#character-select')?.value || 'Jerry';
    setStatus('Creating your character', 55);
    await addPlayer(chosen);
    const others = ['Jerry', 'George', 'Elaine', 'Kramer'].filter(name => name !== chosen);
    const positions = [[-5, 0, 1, 0.4], [5, 0, -3, Math.PI - 0.4], [8, 0, 6, Math.PI]];
    for (let i = 0; i < others.length; i++) {
      setStatus('Bringing the neighborhood to life', 72 + i * 7);
      await addNPC(others[i], positions[i]);
    }
    setStatus('Finalizing the world', 95);
    started = true;
    document.querySelector('#title-screen')?.classList.add('hidden');
    document.querySelector('#hud')?.classList.remove('hidden');
    document.querySelector('#loading-screen')?.classList.add('done');
    notify('Welcome to New York. Explore at your own pace.');
  } catch (error) {
    console.error('Game startup failed', error);
    setStatus('LOAD ERROR · ' + (error?.message || 'unknown error'), 100);
    button?.removeAttribute('disabled');
    notify('The world could not finish loading. Check connection and retry.');
    window.__NY_LOAD_ERROR__ = error?.stack || String(error);
  }
}

document.querySelector('#enter-world')?.addEventListener('click', startGame);
document.querySelector('#character-select')?.addEventListener('change', e => { selectedCharacter = e.target.value; });
document.querySelector('#interact-button')?.addEventListener('click', interact);
document.addEventListener('keydown', e => {
  keys.add(e.code);
  if (e.code === 'KeyE' && !e.repeat) interact();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
document.addEventListener('keyup', e => keys.delete(e.code));
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement === canvas && started) {
    yaw -= e.movementX * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.0012, 0.08, 0.72);
  }
});
canvas.addEventListener('click', () => { if (started && matchMedia('(pointer:fine)').matches && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });

let touchStart = null, touchMode = '';
const touchPad = document.querySelector('#touch-pad');
if (touchPad) {
  touchPad.addEventListener('pointerdown', e => {
    touchPad.setPointerCapture(e.pointerId);
    touchStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
    touchMode = e.clientX < innerWidth * 0.48 ? 'move' : 'look';
  });
  touchPad.addEventListener('pointermove', e => {
    if (!touchStart || e.pointerId !== touchStart.id) return;
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    if (touchMode === 'move') {
      keys.delete('KeyW'); keys.delete('KeyS'); keys.delete('KeyA'); keys.delete('KeyD');
      if (dy < -18) keys.add('KeyW'); if (dy > 18) keys.add('KeyS');
      if (dx < -18) keys.add('KeyA'); if (dx > 18) keys.add('KeyD');
    } else {
      yaw -= dx * 0.003;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.0018, 0.08, 0.72);
      touchStart.x = e.clientX; touchStart.y = e.clientY;
    }
  });
  const releaseTouch = () => { touchStart = null; keys.delete('KeyW'); keys.delete('KeyS'); keys.delete('KeyA'); keys.delete('KeyD'); };
  touchPad.addEventListener('pointerup', releaseTouch);
  touchPad.addEventListener('pointercancel', releaseTouch);
}
document.querySelector('#jump-button')?.addEventListener('click', () => { if (onGround) { verticalVelocity = 7.4; onGround = false; } });

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
});

