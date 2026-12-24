import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const canvas = document.querySelector('#renderCanvas');
canvas.tabIndex = 0;
const isMobile = matchMedia('(max-width: 700px)').matches;
const isHeadless = navigator.webdriver === true;
const lowPower = isMobile || isHeadless || (navigator.hardwareConcurrency || 8) <= 4;
const scene = new THREE.Scene();
scene.background = null;
scene.environmentIntensity = 1.18;
scene.fog = new THREE.FogExp2(0x9bbbd2, 0.0014);
scene.background = new THREE.Color(0x8fb7d4);
const skyGeometry = new THREE.SphereGeometry(400, 32, 16);
const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  toneMapped: false,
  vertexShader: `varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }`,
  fragmentShader: `varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition).y;
      vec3 horizon = vec3(0.78, 0.85, 0.90);
      vec3 zenith = vec3(0.22, 0.43, 0.67);
      float blend = smoothstep(-0.04, 0.72, h);
      gl_FragColor = vec4(mix(horizon, zenith, blend), 1.0);
    }`
});
scene.add(new THREE.Mesh(skyGeometry, skyMaterial));
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 650);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: lowPower ? 'low-power' : 'high-performance', failIfMajorPerformanceCaveat: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 0.62 : 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.info.autoReset = true;
let webglLost = false;
canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); webglLost = true; window.__NY_WEBGL_LOST__ = true; console.error('3D graphics context lost; reducing rendering load is required.'); });
canvas.addEventListener('webglcontextrestored', () => { webglLost = false; window.__NY_WEBGL_LOST__ = false; renderer.setSize(innerWidth, innerHeight); });

const hemi = new THREE.HemisphereLight(0xdcecff, 0x33343a, 1.25);
scene.add(hemi);
const sunDirection = new THREE.Vector3(-0.48, 0.76, 0.34).normalize();
const sun = new THREE.DirectionalLight(0xffe4c2, 3.1);
sun.position.copy(sunDirection).multiplyScalar(120);
sun.castShadow = !lowPower;
sun.shadow.mapSize.set(lowPower ? 512 : 2048, lowPower ? 512 : 2048);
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
  dumpster: 'https://cdn.mint.gg/owned-artifacts/ff1b25abc37cfe440878de4a4a06695f2f9c311c59664eb63d0ebc66a59f9b96',
  brownstone: 'https://cdn.mint.gg/owned-artifacts/18ae1072d6ae17042216d3c05103222e0872c47f49acddba6a7070d4870ae250',
  nycBuilding: 'https://cdn.mint.gg/owned-artifacts/d3bd550b20db24b164ee55b184ad4f99bcd696eb2b3b4254844e94b5ccbd6201',
  streetLamp: 'https://mint.gg/examples/library-imports/cast-iron-street-lamp.glb',
  trafficLight: 'https://cdn.mint.gg/owned-artifacts/2dcada134240a1f62ace0fb69f7ab27b3aed9dde77cdc9d6d7a33939144a94f8',
  hydrant: 'https://mint.gg/examples/library-imports/street-fire-hydrant.glb',
  newsstand: 'https://cdn.mint.gg/owned-artifacts/577bba60668d0f730cfa98c208c4d0ffb55c20e4ec0cfbd08afedc610b10058f',
  cafeInterior: 'https://cdn.mint.gg/owned-artifacts/74f00ba373f7cb2bd3c018b7b4576889e60d43d066f27a97694562eb0d91fce2',
  apartmentInterior: 'https://cdn.mint.gg/owned-artifacts/24669d3bf37b94952aa3c6b4116bc44a13a0056e7d755aec6e33d946967569b8'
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
const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTexture, color: 0xb0b1b0, roughness: 0.96 });
const concrete = new THREE.MeshStandardMaterial({ color: 0x777a7e, roughness: 0.94 });
const photoTextureLoader = new THREE.TextureLoader();
const photoTextures = { asphalt: null, brick: null };
async function loadPhotographicSurfaces() {
  if (lowPower) return;\n  const resolution = '2k';
  const sources = {
    asphalt: `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/${resolution}/asphalt_05/asphalt_05_diff_${resolution}.jpg`,
    brick: `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/${resolution}/brick_wall_02/brick_wall_02_diff_${resolution}.jpg`
  };
  const entries = await Promise.allSettled(Object.entries(sources).map(async ([key, url]) => {
    const texture = await Promise.race([
      photoTextureLoader.loadAsync(url),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Photo texture timeout: ' + key)), 6500))
    ]);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(lowPower ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
    photoTextures[key] = texture;
    return key;
  }));
  if (photoTextures.asphalt) {
    photoTextures.asphalt.repeat.set(24, 24);
    asphalt.map = photoTextures.asphalt;
    asphalt.needsUpdate = true;
  }
  if (photoTextures.brick) {
    photoTextures.brick.repeat.set(2.2, 5.5);
  }
  const failed = entries.filter(x => x.status === 'rejected');
  if (failed.length) console.warn('Some CC0 photographic surface maps could not be loaded; procedural fallback retained.', failed);
}
function applyFacadePhoto(object) {
  if (!photoTextures.brick) return;
  object.traverse(node => {
    if (!node.isMesh || !node.material) return;
    const apply = material => {
      if (!material || material.map || /glass|window|metal|roof|door|sign/i.test(material.name || '')) return material;
      const facade = material.clone();
      facade.map = photoTextures.brick;
      facade.color.multiplyScalar(0.9);
      facade.roughness = Math.max(facade.roughness ?? 0.8, 0.82);
      facade.needsUpdate = true;
      return facade;
    };
    node.material = Array.isArray(node.material) ? node.material.map(apply) : apply(node.material);
  });
}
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
slab(4.5, 260, -10.5, 0, concrete, 0.03);
slab(4.5, 260, 10.5, 0, concrete, 0.03);
slab(260, 7, 0, -66, concrete, 0.03);
slab(260, 7, 0, 66, concrete, 0.03);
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
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Timed out loading authored asset: ' + key)), 20000);
  });
  let gltf;
  try {
    gltf = await Promise.race([loader.loadAsync(ASSETS[key]), timeout]);
  } finally {
    clearTimeout(timeoutId);
  }
  const root = gltf.scene;
  root.traverse(o => {
    if (o.isMesh) { o.castShadow = !lowPower; o.receiveShadow = true; }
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
  applyFacadePhoto(object);
  object.position.set(position[0], -box.min.y * scale, position[2]);
  object.rotation.y = rotation;
  object.updateMatrixWorld(true);
  scene.add(object);
  const bounds = new THREE.Box3().setFromObject(object);
  if (label) colliders.push({ minX: bounds.min.x - 0.8, maxX: bounds.max.x + 0.8, minZ: bounds.min.z - 0.8, maxZ: bounds.max.z + 0.8, label });
  return object;
}
function makeSign(text, x, y, z, width = 5.4, rotation = 0) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#17252c'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#f5e7c4'; ctx.fillRect(12, 12, c.width - 24, c.height - 24);
  ctx.fillStyle = '#9c392d'; ctx.font = '900 118px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 132);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.25), mat);
  sign.position.set(x, y, z); sign.rotation.y = rotation; scene.add(sign); return sign;
}

let player = null, playerMixer = null, locomotion = null, selectedCharacter = 'Jerry';
let fallbackRig = null, fallbackWalkPhase = 0;
const movementVelocity = new THREE.Vector3();
const npcs = [];
const npcDialogue = {
  Jerry: ['I came out for coffee and somehow I am part of a whole neighborhood situation.','I was working on a bit about apartment life. The neighbors keep giving me material.','I have cereal at home. This coffee was supposed to be a quick stop.'],
  George: ['I had a plan. It was a good plan until everybody started asking questions.','I know a guy at the Yankees. Well, I know a guy who knows a guy.','I am trying to avoid a commitment. It is becoming a full-time job.'],
  Elaine: ['No, no, no. You cannot just stand there and pretend that is normal.','I have a meeting uptown. If the cab ever gets here, I might make it.','I am not dancing. That was a private moment and it is over.'],
  Kramer: ['I have got an idea. It involves a door, a shortcut, and absolutely no paperwork.','You should see the setup I have in my apartment. It is a whole operation.','I know a fellow with a fresh business opportunity. Big potential.'],
  'Street Vendor': ['Hot pretzels, cold drinks. Been on this corner since the morning rush.','Fresh coffee and pretzels. Keep moving, the avenue is busy today.'],
  'Unhoused New Yorker': ['Morning. I know this block pretty well. Watch the traffic at the next corner.','A little conversation makes a long day easier. Take care out here.'],
  'Unhoused Neighbor': ['It is a tough stretch out here. Appreciate a little kindness from people passing by.','I have been around this neighborhood a while. People are what make a block.'],
  'Fruit Vendor': ['Fresh fruit, right here. Take an apple for the walk.','Good morning. Oranges, apples, bananas. Have a good one.'],
  'Neighborhood Resident': ['The avenue gets loud, but you learn the rhythm after a while.','I have lived around here long enough to know every delivery truck.']
};
let ambientTalkCooldown = 0;
function dialogueLine(name) {
  const lines = npcDialogue[name] || ['Hey, how are you?'];
  return lines[Math.floor(Math.random() * lines.length)];
}
function updateAmbientDialogue(dt) {
  if (!started || !('speechSynthesis' in window)) return;
  ambientTalkCooldown = Math.max(0, ambientTalkCooldown - dt);
  if (ambientTalkCooldown > 0 || window.speechSynthesis.speaking) return;
  for (const npc of npcs) {
    if (!npcDialogue[npc.name]) continue;
    if (playerPosition.distanceTo(npc.position) < 10) {
      npc.ambientTimer = (npc.ambientTimer || 0) + dt;
      if (npc.ambientTimer > 9) {
        speakNPC(npc.name, dialogueLine(npc.name));
        npc.ambientTimer = 0;
        ambientTalkCooldown = 14;
        break;
      }
    } else npc.ambientTimer = 0;
  }
}
let playerPosition = new THREE.Vector3(0, 0, 7);
let verticalVelocity = 0, onGround = true, yaw = 0, pitch = 0.24;
let taxi = null, inTaxi = false, taxiSpeed = 0, trafficCars = [];
let currentInterior = null;
let cafeInteriorObject = null, apartmentInteriorObject = null, cafeInteriorSign = null, apartmentInteriorSign = null;
let lastKeyCode = '', frameCount = 0, lastFrameDelta = 0;
let lastMovement = { moving: false, blockedX: false, blockedZ: false };
let lastTaxiMovement = { moving: false, speed: 0, keys: [] };
const exteriorReturn = new THREE.Vector3();
const keys = new Set();
let touchAxes = { x: 0, y: 0 };
let controllerMode = false, lastGamepadButtons = [];
let audioContext = null, ambienceStarted = false;
const clock = new THREE.Clock();
let started = false, worldReady = false, gameMode = 'on-foot';
const toast = document.querySelector('#toast');
let toastTimer = 0;
function startCityAudio() {
  if (ambienceStarted) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  audioContext = audioContext || new AudioCtx();
  audioContext.resume?.();
  const master = audioContext.createGain(); master.gain.value = 0.12; master.connect(audioContext.destination);
  // Procedural city bed: distant traffic rumble, airy street noise and occasional horn-like tones.
  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.22;
  const noise = audioContext.createBufferSource(); noise.buffer = buffer; noise.loop = true;
  const filter = audioContext.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 360;
  const noiseGain = audioContext.createGain(); noiseGain.gain.value = 0.23;
  noise.connect(filter).connect(noiseGain).connect(master); noise.start();
  const traffic = audioContext.createOscillator(); traffic.type = 'sawtooth'; traffic.frequency.value = 54;
  const trafficFilter = audioContext.createBiquadFilter(); trafficFilter.type = 'lowpass'; trafficFilter.frequency.value = 115;
  const trafficGain = audioContext.createGain(); trafficGain.gain.value = 0.12;
  traffic.connect(trafficFilter).connect(trafficGain).connect(master); traffic.start();
  const birdGain=audioContext.createGain();birdGain.gain.value=.018;birdGain.connect(master);
  window.setInterval(()=>{
    if(!audioContext||audioContext.state!=='running')return;
    const now=audioContext.currentTime;
    const horn=audioContext.createOscillator(),hornGain=audioContext.createGain(),hornFilter=audioContext.createBiquadFilter();
    horn.type='sawtooth';horn.frequency.setValueAtTime(220+Math.random()*90,now);horn.frequency.exponentialRampToValueAtTime(165+Math.random()*35,now+.75);
    hornFilter.type='lowpass';hornFilter.frequency.value=520;hornGain.gain.setValueAtTime(.0001,now);hornGain.gain.exponentialRampToValueAtTime(.035,now+.08);hornGain.gain.exponentialRampToValueAtTime(.0001,now+1.05);
    horn.connect(hornFilter).connect(hornGain).connect(master);horn.start(now);horn.stop(now+1.1);
    if(Math.random()>.65){const chirp=audioContext.createOscillator(),cg=audioContext.createGain();chirp.type='sine';chirp.frequency.setValueAtTime(2100,now);chirp.frequency.exponentialRampToValueAtTime(2900,now+.12);cg.gain.setValueAtTime(.0001,now);cg.gain.exponentialRampToValueAtTime(.012,now+.025);cg.gain.exponentialRampToValueAtTime(.0001,now+.18);chirp.connect(cg).connect(birdGain);chirp.start(now);chirp.stop(now+.2);}
  },18000);
  ambienceStarted = true;
}
function speakNPC(name, line) {
  if (!('speechSynthesis' in window) || !line) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(line);
  utterance.rate = name === 'Kramer' ? 1.08 : name === 'George' ? 0.94 : 1;
  utterance.pitch = name === 'Elaine' ? 1.08 : name === 'Kramer' ? 1.13 : 0.98;
  utterance.volume = 0.92;
  window.speechSynthesis.speak(utterance);
}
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
function addFallbackPlayer(name) {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: name === 'Kramer' ? 0xc99b72 : 0xd8ad88, roughness: 0.86 });
  const jacketColors = { Jerry: 0x657184, George: 0x59616a, Elaine: 0x8b5a43, Kramer: 0x4b5b66 };
  const clothes = new THREE.MeshStandardMaterial({ color: jacketColors[name] || jacketColors.Jerry, roughness: 0.9 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x303944, roughness: 0.92 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.82, 5, 10), clothes);
  body.position.y = 0.92; body.castShadow = true; group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), skin);
  head.position.y = 1.68; head.castShadow = true; group.add(head);
  const faceDetail = new THREE.MeshStandardMaterial({color:0x251e1a,roughness:.75});
  const faceNose = new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),skin);faceNose.scale.set(.72,1.25,.75);faceNose.position.set(0,1.66,-.235);group.add(faceNose);
  for(const eyeX of [-.075,.075]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,10,8),faceDetail);eye.position.set(eyeX,1.72,-.225);group.add(eye);}
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), new THREE.MeshStandardMaterial({ color: name === 'Kramer' ? 0x8a6747 : name === 'George' ? 0x514033 : 0x49352b }));
  hair.position.y = 1.76; hair.castShadow = true; group.add(hair);
  if(name==='Kramer'){
    for(let k=0;k<9;k++){const curl=new THREE.Mesh(new THREE.SphereGeometry(.09,9,7),hair.material);curl.position.set(Math.sin(k*1.1)*.19,1.77+Math.cos(k*1.1)*.09,Math.cos(k*1.1)*.18);group.add(curl);}
  }
  if(name==='George'){
    const bald=new THREE.Mesh(new THREE.SphereGeometry(.255,16,8,0,Math.PI*2,0,.25),hair.material);bald.position.y=1.79;group.add(bald);
  }
  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    const legPivot = new THREE.Group(); legPivot.position.set(side * 0.17, 0.62, 0); group.add(legPivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.55, 4, 8), trousers);
    leg.position.y = -0.28; leg.castShadow = true; legPivot.add(leg); legs.push(legPivot);
    const armPivot = new THREE.Group(); armPivot.position.set(side * 0.39, 1.2, 0); group.add(armPivot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.48, 4, 8), clothes);
    arm.position.y = -0.2; arm.rotation.z = side * -0.12; arm.castShadow = true; armPivot.add(arm); arms.push(armPivot);
  }
  fallbackRig = { body, legs, arms }; movementVelocity.set(0, 0, 0);
  group.position.copy(playerPosition);
  scene.add(group);
  player = group;
  playerMixer = null;
  locomotion = null;
  selectedCharacter = name;
  window.__NY_SHOWDOWN__.actor = null;
  const select = document.querySelector('#character-select');
  if (select) select.value = name;
}
async function addPlayer(name) {
  const actor = await buildCharacter(name, lowPower ? 'medium' : 'high');
  const nextPlayer = actor.scene;
  nextPlayer.scale.setScalar(1);
  nextPlayer.position.copy(playerPosition);
  nextPlayer.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(nextPlayer);
  const nextMixer = new THREE.AnimationMixer(nextPlayer);
  const nextLocomotion = actor.locomotion(nextMixer);
  if (player) { scene.remove(player); playerMixer?.stopAllAction(); player.dispose?.(); }
  player = nextPlayer;
  playerMixer = nextMixer;
  locomotion = nextLocomotion;
  fallbackRig = null;
  window.__NY_SHOWDOWN__.actor = actor;
  selectedCharacter = name;
  const select = document.querySelector('#character-select');
  if (select) select.value = name;
}

function addFallbackNPC(name, position) {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: name === 'Kramer' ? 0xc99b72 : 0xd8ad88, roughness: 0.9 });
  const palette = { Jerry: 0x657184, George: 0x59616a, Elaine: 0x8b5a43, Kramer: 0x4b5b66, 'Street Vendor': 0x8a4d2f, 'Unhoused New Yorker': 0x5b625e, 'Unhoused Neighbor': 0x65584e, 'Neighborhood Resident': 0x536b70, 'Fruit Vendor': 0x536c4a };
  const coat = new THREE.MeshStandardMaterial({ color: palette[name] || palette.Jerry, roughness: 0.92 });
  const legsMat = new THREE.MeshStandardMaterial({ color: 0x303944, roughness: 0.95 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.72, 4, 8), coat); torso.position.y = 0.88; group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10), skin); head.position.y = 1.57; group.add(head);
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x251e1a, roughness: 0.72 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),skin);nose.scale.set(.72,1.2,.72);nose.position.set(0,1.55,-.205);group.add(nose);
  for(const eyeX of [-.075,.075]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,10,8),faceMat);eye.position.set(eyeX,1.61,-.207);group.add(eye);}
  const browMat=new THREE.MeshStandardMaterial({color:name==='Kramer'?0x8a6747:0x45352c,roughness:.9});
  for(const eyeX of [-.08,.08]){const brow=new THREE.Mesh(new THREE.BoxGeometry(.075,.018,.035),browMat);brow.position.set(eyeX,1.68,-.205);group.add(brow);}
  const hairColors={Jerry:0x3b2b24,George:0x514033,Elaine:0x5a3927,Kramer:0x8a6747};
  const hairMat=new THREE.MeshStandardMaterial({color:hairColors[name]||0x514033,roughness:.95});
  const hair=new THREE.Mesh(new THREE.SphereGeometry(name==='Kramer'?.29:.245,18,12,0,Math.PI*2,0,name==='George'?.27:.58),hairMat);
  hair.position.set(0,name==='Kramer'?1.78:1.76,0);group.add(hair);
  if(name==='Kramer'){for(let k=0;k<7;k++){const curl=new THREE.Mesh(new THREE.SphereGeometry(.09,8,7),hairMat);curl.position.set(Math.sin(k*1.1)*.2,1.75+Math.cos(k*1.1)*.08,Math.cos(k*1.1)*.17);group.add(curl);}}
  if(name.includes('Unhoused')){
    const packMat=new THREE.MeshStandardMaterial({color:name==='Unhoused Neighbor'?0x6b5542:0x394b50,roughness:.96});
    const pack=new THREE.Mesh(new THREE.BoxGeometry(.42,.55,.24),packMat);pack.position.set(0,1.02,.28);group.add(pack);
    const strapMat=new THREE.MeshStandardMaterial({color:0x282d2d,roughness:.9});
    for(const side of [-1,1]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.055,.55,.06),strapMat);strap.position.set(side*.19,1.05,.13);group.add(strap);}
    const scarf=new THREE.Mesh(new THREE.BoxGeometry(.52,.12,.34),new THREE.MeshStandardMaterial({color:0x8c7560,roughness:.95}));scarf.position.set(0,1.24,-.02);group.add(scarf);
  }
  const limbs = [];
  for (const side of [-1, 1]) {
    const legPivot = new THREE.Group(); legPivot.position.set(side * 0.15, 0.58, 0); group.add(legPivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 3, 7), legsMat); leg.position.y = -0.26; legPivot.add(leg); limbs.push(legPivot);
  }
  group.position.set(position[0], 0, position[2]); group.rotation.y = position[3] ?? Math.PI; scene.add(group);
  npcs.push({ name, actor: null, model: group, mixer: null, position: new THREE.Vector3(position[0], 0, position[2]), fallbackLimbs: limbs, phase: 0, direction: 1, speed: name.includes('Vendor') ? 0 : 0.34 + (npcs.length % 3) * 0.08 });
  if(name.includes('Vendor')){
    const cart=new THREE.Group(),metal=new THREE.MeshStandardMaterial({color:0x303b42,metalness:.55,roughness:.5}),red=new THREE.MeshStandardMaterial({color:0x9c3e32,roughness:.8});
    const base=new THREE.Mesh(new THREE.BoxGeometry(1.35,.72,.72),metal);base.position.y=.65;cart.add(base);
    const canopy=new THREE.Mesh(new THREE.BoxGeometry(1.65,.12,.95),name==='Fruit Vendor'?new THREE.MeshStandardMaterial({color:0x4c7849,roughness:.8}):red);canopy.position.y=1.35;cart.add(canopy);
    for(const side of [-1,1]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.18,.055,8,16),metal);wheel.position.set(side*.48,.25,.4);cart.add(wheel);}
    cart.position.set(position[0]+.9,0,position[2]);scene.add(cart);npcs[npcs.length-1].cart=cart;
  }
}
async function addNPC(name, position) {
  if (lowPower) return addFallbackNPC(name, position);
  const actor = await buildCharacter(name, 'medium', ['idle', 'walk']);
  const model = actor.scene;
  model.position.set(position[0], 0, position[2]);
  model.rotation.y = position[3] ?? Math.PI;
  model.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  scene.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const idle = actor.clip('idle'), walk = actor.clip('walk');
  const idleAction = idle ? mixer.clipAction(idle) : null;
  const walkAction = walk ? mixer.clipAction(walk) : null;
  idleAction?.play();
  npcs.push({ name, actor, model, mixer, idleAction, walkAction, position: new THREE.Vector3(position[0], 0, position[2]), direction: 1, speed: 0.85 + npcs.length * 0.12 });
}
function updatePedestrians(dt) {
  for (const npc of npcs) {
    if (npc.mixer) {
      npc.position.z += npc.direction * npc.speed * dt;
      if (npc.position.z > 112 || npc.position.z < 14) npc.direction *= -1;
      npc.model.position.copy(npc.position);
      npc.model.rotation.y = npc.direction > 0 ? 0 : Math.PI;
      if (npc.walkAction) { npc.idleAction?.stop(); npc.walkAction.play(); }
      npc.mixer.update(dt); npc.actor?.update?.(dt);
    } else if (npc.fallbackLimbs) {
      npc.position.z += npc.direction * npc.speed * dt;
      if (npc.position.z > 112 || npc.position.z < 14) npc.direction *= -1;
      npc.model.position.copy(npc.position);
      npc.model.rotation.y = npc.direction > 0 ? 0 : Math.PI;
      npc.phase += dt * 5.5;
      const swing = Math.sin(npc.phase) * 0.42;
      npc.fallbackLimbs[0].rotation.x = swing; npc.fallbackLimbs[1].rotation.x = -swing;
    }
  }
}

let monksShortcutScene=null;
function buildMonksShortcutScene(){
 if(monksShortcutScene)return monksShortcutScene;
 const root=new THREE.Group();root.position.set(-10,0,100);
 const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.88});
 const add=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;};
 add(14,.2,14,0,-.1,0,mat(0x987454));add(14,7,.2,0,3.5,6.9,mat(0xe6d8bd));
 add(10.5,.5,1.4,0,.65,4.3,mat(0x7d2928));add(10.5,1.8,.4,0,1.6,4.9,mat(0xa94b3d));add(10,.18,1.5,0,1.7,1.8,mat(0x68432d));
 const specs=[["Jerry",0x66778b,0x49352b,0xd8ad88],["George",0x59616a,0x514033,0xd5a982],["Elaine",0x8b5a43,0x5a3927,0xd8ad88],["Kramer",0x4b5b66,0x8a6747,0xc99b72]];
 for(let i=0;i<4;i++){
  const [name,coat,hair,skin]=specs[i],x=-3.8+i*2.53,g=new THREE.Group();g.position.set(x,0,3.35);root.add(g);
  const cm=mat(coat),hm=mat(hair),sm=mat(skin),pm=mat(0x343944);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.62,5,10),cm);torso.position.set(0,1.25,0);torso.rotation.x=-.12;g.add(torso);
  const hips=new THREE.Mesh(new THREE.BoxGeometry(.55,.3,.48),pm);hips.position.set(0,.78,-.12);g.add(hips);
  for(const side of [-1,1]){
   const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,4,8),pm);leg.position.set(side*.17,.48,-.48);leg.rotation.x=1.1;g.add(leg);
   const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.48,4,8),cm);arm.position.set(side*.38,1.2,-.05);g.add(arm);
  }
  const head=new THREE.Mesh(new THREE.SphereGeometry(.245,16,12),sm);head.position.set(0,1.93,-.04);g.add(head);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(name==="Kramer"?.29:.255,16,10,0,Math.PI*2,0,name==="George"?.23:.56),hm);cap.position.set(0,name==="Kramer"?2.12:2.07,0);g.add(cap);
  for(const ex of [-.08,.08]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),mat(0x211d1a));eye.position.set(ex,1.98,-.26);g.add(eye);}
  g.rotation.y=Math.PI;
  const cv=document.createElement("canvas");cv.width=256;cv.height=64;const ctx=cv.getContext("2d");ctx.fillStyle="#261b18";ctx.fillRect(0,0,256,64);ctx.fillStyle="#f4dfb7";ctx.font="bold 34px Arial";ctx.textAlign="center";ctx.fillText(name.toUpperCase(),128,44);
  const tx=new THREE.CanvasTexture(cv);const tag=new THREE.Mesh(new THREE.PlaneGeometry(1,.25),new THREE.MeshBasicMaterial({map:tx,transparent:true}));tag.position.set(x,2.75,3.15);root.add(tag);
 }
 const sign=add(7,.9,.08,0,5.4,6.75,mat(0x762e26));
 scene.add(root);root.visible=false;monksShortcutScene=root;return root;
}
function openMonksCafe(){
  // The title-screen and HUD shortcuts both enter the playable world first,
  // then place the player directly inside the dedicated Monk's set.
  if (!started) startGame();
  if (!player) addFallbackPlayer(selectedCharacter || 'Jerry');
  if (inTaxi) {
    inTaxi = false;
    gameMode = 'on-foot';
    if (player) player.visible = true;
  }
  if (currentInterior === 'jerry') {
    if (apartmentInteriorObject) apartmentInteriorObject.visible = false;
    if (apartmentInteriorSign) apartmentInteriorSign.visible = false;
  }
  if (currentInterior !== 'monks') exteriorReturn.copy(playerPosition);
  currentInterior = 'monks';
  if (cafeInteriorObject) cafeInteriorObject.visible = false;
  if (cafeInteriorSign) cafeInteriorSign.visible = false;
  if (apartmentInteriorObject) apartmentInteriorObject.visible = false;
  if (apartmentInteriorSign) apartmentInteriorSign.visible = false;
  buildMonksShortcutScene().visible = true;
  playerPosition.set(-10, 0, 94);
  player.position.copy(playerPosition);
  player.visible = true;
  yaw = 0;
  pitch = 0.16;
  movementVelocity.set(0, 0, 0);
  verticalVelocity = 0;
  onGround = true;
  keys.clear();
  gameMode = 'on-foot';
  canvas.focus();
  updateHud();
  notify("Monk's Cafe: Jerry, George, Elaine and Kramer are seated at the booth. Press E to leave.");
}

function nearestNpc() {
  if (!player || inTaxi || currentInterior) return null;
  let nearest = null, best = 3.8;
  for (const npc of npcs) {
    const d = playerPosition.distanceTo(npc.position);
    if (d < best) { nearest = npc; best = d; }
  }
  return nearest;
}

function addStreetGreenery() {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x514033, roughness: 0.96 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x74604a, roughness: 1 });
  const leafMats = [0x385b43,0x456b4a,0x55734a].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x77766f, roughness: 0.9 });
  const benchWood = new THREE.MeshStandardMaterial({ color: 0x654a36, roughness: 0.86 });
  const treeDepths = lowPower ? [-42, 42] : [-82,-42,2,42,82,112];\n  for (const x of [-11.5,11.5]) for (const z of treeDepths) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.5,.42,2.5),planterMat);
    planter.position.set(x,.18,z); scene.add(planter);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,3.2,9),trunkMat);
    trunk.position.set(x,1.9,z); trunk.castShadow=!lowPower; scene.add(trunk);
    for(let k=0;k<4;k++){
      const branch=new THREE.Mesh(new THREE.CylinderGeometry(.055,.09,1.25,7),barkMat);
      branch.position.set(x+(k%2?-.45:.45),2.65,z+(k<2?-.25:.25));
      branch.rotation.z=(k%2?-.55:.55);branch.rotation.x=(k<2?-.38:.38);scene.add(branch);
    }
    for(let k=0;k<(lowPower?3:8);k++){
      const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.82+(k%3)*.12,1),leafMats[k%3]);
      leaf.position.set(x+Math.sin(k*2.4)*.8,3.35+(k%3)*.45,z+Math.cos(k*2.4)*.8);
      leaf.scale.set(1,1.05,.95);leaf.castShadow=!lowPower;scene.add(leaf);
    }
  }
  for (const z of (lowPower ? [] : [-24,26,94])) {
    const bench=new THREE.Group();
    const seat=new THREE.Mesh(new THREE.BoxGeometry(2.5,.14,.55),benchWood);seat.position.y=.58;bench.add(seat);
    const back=new THREE.Mesh(new THREE.BoxGeometry(2.5,.7,.12),benchWood);back.position.set(0,.95,-.2);bench.add(back);
    for(const x of [-.95,.95]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.6,.45),planterMat);leg.position.set(x,.3,0);bench.add(leg);}
    bench.position.set(11.5,0,z);bench.rotation.y=-Math.PI/2;scene.add(bench);
  }
}

async function buildWorld() {
  setStatus('Loading authored New York assets', 10);
  // Stream a fuller authored district on phones too. Keep the heavy skyline
  // and apartment set desktop-only, but don't reduce mobile to two placeholder assets.
  const keysToLoad = lowPower
    ? ['storefront', 'cityBuilding', 'taxi', 'dumpster', 'brownstone', 'streetLamp', 'trafficLight', 'hydrant', 'newsstand', 'cafeInterior']
    : ['apartmentTower', 'storefront', 'cityBuilding', 'taxi', 'dumpster', 'brownstone', 'nycBuilding', 'streetLamp', 'trafficLight', 'hydrant', 'newsstand', 'cafeInterior', 'apartmentInterior'];
  const [results] = await Promise.all([
    Promise.allSettled(keysToLoad.map(async key => {
      try { await loadAsset(key); return { key }; }
      catch (reason) { throw Object.assign(reason instanceof Error ? reason : new Error(String(reason)), { assetKey: key }); }
    })).then(settled => settled.map(result => result.status === 'fulfilled'
      ? { status: 'fulfilled', key: result.value.key }
      : { status: 'rejected', reason: result.reason, key: result.reason?.assetKey })),
    loadPhotographicSurfaces()
  ]);
  const loaded = new Set(results.filter(r => r.status === 'fulfilled').map(r => r.key));
  const required = ['storefront', 'cityBuilding', 'taxi', 'dumpster', 'brownstone'];
  const missing = required.filter(key => !loaded.has(key));
  if (missing.length) console.warn('Some primary city models are unavailable; using visible fallback geometry where needed:', missing);

  // The playable avenue is framed by authored storefronts, brownstones and apartment facades.
  placeAsset('storefront', [-14.5, 0, 35], 9.5, Math.PI / 2, 'Monk’s Cafe');
  placeAsset('storefront', [-14.5, 0, 55], 9.5, Math.PI / 2, 'storefront');
  makeSign("MONK'S CAFE", -11.2, 4.5, 35, 5.4, Math.PI / 2);
  placeAsset('brownstone', [14.5, 0, 35], 13.5, Math.PI, 'brownstone');
  placeAsset('brownstone', [14.5, 0, 55], 13.5, Math.PI, 'brownstone');
  makeSign("JERRY'S APT", 11.2, 4.8, 35, 5.1, -Math.PI / 2);
  placeAsset('cityBuilding', [-15, 0, 75], 16.5, Math.PI / 2, 'apartment');
  placeAsset('cityBuilding', [15, 0, 75], 16.5, -Math.PI / 2, 'apartment');
  if (loaded.has('nycBuilding')) placeAsset('nycBuilding', [-56, 0, 92], 35, 0, 'NYC landmark');
  if (loaded.has('apartmentTower')) placeAsset('apartmentTower', [56, 0, 92], 38, 0, 'tower');

  // Extend both sides into connected blocks rather than leaving the avenue surrounded by empty ground.
  // The same authored GLBs are reused with varied scale, spacing and facade orientation.
  const blockDepths = [-102, -80, -58, -36, 82, 104];
  blockDepths.forEach((z, index) => {
    const leftKey = index % 3 === 0 ? 'storefront' : index % 3 === 1 ? 'brownstone' : 'cityBuilding';
    const rightKey = index % 3 === 1 ? 'storefront' : index % 3 === 2 ? 'brownstone' : 'cityBuilding';
    const leftHeight = leftKey === 'brownstone' ? 13.5 : leftKey === 'storefront' ? 9.5 : 16.5;
    const rightHeight = rightKey === 'brownstone' ? 13.5 : rightKey === 'storefront' ? 9.5 : 16.5;
    const leftRotation = leftKey === 'brownstone' ? 0 : Math.PI / 2;
    const rightRotation = rightKey === 'brownstone' ? Math.PI : -Math.PI / 2;
    placeAsset(leftKey, [-14.5, 0, z], leftHeight, leftRotation, 'left block building');
    placeAsset(rightKey, [14.5, 0, z], rightHeight, rightRotation, 'right block building');
  });

  // Cutaway interiors are real 3D sets, entered through the corresponding street doors.
  if (loaded.has('cafeInterior')) {
    cafeInteriorObject = placeAsset('cafeInterior', [-10, 0, 100], 8.5, 0);
    cafeInteriorSign = makeSign("MONK'S CAFE", -10, 4.8, 92.5, 4.5);
    if (cafeInteriorObject) cafeInteriorObject.visible = false;
    if (cafeInteriorSign) cafeInteriorSign.visible = false;
  }
  if (loaded.has('apartmentInterior')) {
    apartmentInteriorObject = placeAsset('apartmentInterior', [20, 0, 100], 8.5, 0);
    apartmentInteriorSign = makeSign("JERRY'S APARTMENT", 20, 4.8, 92.5, 4.5);
    if (apartmentInteriorObject) apartmentInteriorObject.visible = false;
    if (apartmentInteriorSign) apartmentInteriorSign.visible = false;
  }

  placeAsset('dumpster', [-11, 0, 44], 1.9, 0);
  placeAsset('dumpster', [11, 0, 44], 1.9, Math.PI);
  taxi = placeAsset('taxi', [0, 0, 13], 1.45, 0);
  trafficCars = [];
  const trafficA = placeAsset('taxi', [-3.8, 0, -45], 1.45, 0);
  const trafficB = placeAsset('taxi', [3.8, 0, 90], 1.45, Math.PI);
  if (trafficA) trafficCars.push({ object: trafficA, speed: 3.8 });
  if (trafficB) trafficCars.push({ object: trafficB, speed: -4.4 });

  if (loaded.has('streetLamp')) {
    for (const z of [-25, 15, 55, 95]) {
      placeAsset('streetLamp', [-10.8, 0, z], 3.8, 0);
      placeAsset('streetLamp', [10.8, 0, z], 3.8, Math.PI);
    }
  }
  if (loaded.has('hydrant')) {
    for (const [x, z] of [[-9.5, 25], [9.5, 65], [-9.5, 100]]) placeAsset('hydrant', [x, 0, z], 1.2, 0);
  }
  if (loaded.has('trafficLight')) placeAsset('trafficLight', [8.5, 0, 53], 3.8, 0);
  if (loaded.has('newsstand')) placeAsset('newsstand', [-8.5, 0, 20], 2.9, 0);

  // Keep the street physically present even when a remote model host is unavailable.
  if (!loaded.has('storefront') || !loaded.has('brownstone') || !loaded.has('cityBuilding')) {
    const fallbackFacade = new THREE.MeshStandardMaterial({ color: 0xffffff, map: photoTextures.brick || null, roughness: 0.9 });
    const windowGeometry = new THREE.BoxGeometry(0.065, 1.28, 0.94);
    const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x294253, roughness: 0.24, metalness: 0.28 });
    const windowInstances = new THREE.InstancedMesh(windowGeometry, windowMaterial, 720);
    const windowDummy = new THREE.Object3D(); let windowIndex = 0;
    for (let i = 0; i < 12; i++) {
      const z = -108 + i * 19;
      for (const x of [-15, 15]) {
        const h = 13 + (i % 3) * 5;
        const block = new THREE.Mesh(new THREE.BoxGeometry(8.5, h, 15), fallbackFacade);
        block.position.set(x, h / 2, z);
        block.castShadow = !lowPower; block.receiveShadow = true; scene.add(block);
        colliders.push({ minX: x - 4.3, maxX: x + 4.3, minZ: z - 7.5, maxZ: z + 7.5, label: 'photo-textured city building' });
        const floors = Math.floor((h - 3) / 2.8);
        for (let floor = 0; floor < floors; floor++) for (let column = 0; column < 4; column++) {
          windowDummy.position.set(x < 0 ? x + 4.29 : x - 4.29, 2.2 + floor * 2.8, z - 5.7 + column * 3.8);
          windowDummy.rotation.set(0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
          windowDummy.updateMatrix(); windowInstances.setMatrixAt(windowIndex++, windowDummy.matrix);
        }
      }
    }
    windowInstances.count = windowIndex; windowInstances.instanceMatrix.needsUpdate = true; scene.add(windowInstances);
  }

  addStreetGreenery();

  // A distant skyline gives the avenue a Manhattan horizon.
  if (loaded.has('apartmentTower')) {
    for (let i = 0; i < 6; i++) {
      const obj = placeAsset('apartmentTower', [-95 + i * 38, 0, 120], 34 + (i % 3) * 6, (i % 2) * Math.PI, '');
      if (obj) obj.traverse(m => { if (m.isMesh) m.castShadow = false; });
    }
  }
  if (results.some(r => r.status === 'rejected')) {
    console.warn('Optional authored assets could not be loaded', results.filter(r => r.status === 'rejected'));
  }
  setStatus('Preparing city lighting', 48);
  let hdrTimeoutId;
  try {
    if (lowPower) throw new Error('Using mobile-safe physical sky lighting.');
    const hdr = await Promise.race([
      new RGBELoader().loadAsync('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/urban_street_01_2k.hdr'),
      new Promise((_, reject) => { hdrTimeoutId = setTimeout(() => reject(new Error('HDR environment timed out')), 12000); })
    ]);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
  } catch (error) {
    console.warn('HDR environment unavailable; using physical sun and sky fill.', error);
  } finally {
    clearTimeout(hdrTimeoutId);
  }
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
  let forwardInput = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  let strafeInput = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  forwardInput += -touchAxes.y;
  // The on-screen stick and standard gamepad axes are mirrored by the current camera-facing convention.
  strafeInput += touchAxes.x;
  let x = forward.x * forwardInput + right.x * strafeInput;
  let z = forward.z * forwardInput + right.z * strafeInput;
  const inputMagnitude = Math.min(1, Math.hypot(x, z));
  const moving = inputMagnitude > 0.035;
  if (moving) { x /= Math.max(inputMagnitude, 0.001); z /= Math.max(inputMagnitude, 0.001); }
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = running ? 6.2 : 3.15;
  const targetSpeed = speed * inputMagnitude;
  if (inTaxi) {
    taxiSpeed += ((moving ? (keys.has('KeyS') ? -7 : 10) : 0) - taxiSpeed) * Math.min(1, dt * 2.2);
    const steering = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0);
    taxi.rotation.y += steering * dt * Math.min(1, Math.abs(taxiSpeed) / 5) * 0.8;
    taxi.position.x += Math.sin(taxi.rotation.y) * taxiSpeed * dt;
    taxi.position.z += Math.cos(taxi.rotation.y) * taxiSpeed * dt;
    playerPosition.copy(taxi.position);
    lastTaxiMovement = { moving, speed: taxiSpeed, keys: [...keys], position: playerPosition.toArray() };
  } else {
    const response = moving ? 1 - Math.exp(-dt * (running ? 8.5 : 10.5)) : 1 - Math.exp(-dt * 12);
    movementVelocity.x += (x * targetSpeed - movementVelocity.x) * response;
    movementVelocity.z += (z * targetSpeed - movementVelocity.z) * response;
    const nextX = playerPosition.x + movementVelocity.x * dt;
    const nextZ = playerPosition.z + movementVelocity.z * dt;
    const blockedX = blocked(nextX, playerPosition.z);
    const blockedZ = blocked(playerPosition.x, nextZ);
    if (blockedX) movementVelocity.x = 0;
    if (blockedZ) movementVelocity.z = 0;
    lastMovement = { moving, blockedX, blockedZ, keys: [...keys], before: playerPosition.toArray(), nextX, nextZ };
    if (!blockedX) playerPosition.x = nextX;
    if (!blockedZ) playerPosition.z = nextZ;
    if (moving) {
      const desiredFacing = Math.atan2(x, z);
      const angleDelta = Math.atan2(Math.sin(desiredFacing - player.rotation.y), Math.cos(desiredFacing - player.rotation.y));
      player.rotation.y += angleDelta * (1 - Math.exp(-dt * 12));
    }
    if (keys.has('Space') && onGround) { verticalVelocity = 7.4; onGround = false; }
    verticalVelocity -= 19.5 * dt;
    playerPosition.y += verticalVelocity * dt;
    if (playerPosition.y <= 0) { playerPosition.y = 0; verticalVelocity = 0; onGround = true; }
    player.position.copy(playerPosition);
    if (locomotion) locomotion.speed = targetSpeed;
  }
  if (fallbackRig) {
    const stride = Math.hypot(movementVelocity.x, movementVelocity.z);
    if (stride > 0.12) fallbackWalkPhase += dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 11.5 : 8.2);
    const swing = stride > 0.12 ? Math.sin(fallbackWalkPhase) * Math.min(0.62, stride * 0.12) : 0;
    fallbackRig.legs[0].rotation.x = swing; fallbackRig.legs[1].rotation.x = -swing;
    fallbackRig.arms[0].rotation.x = -swing * 0.72; fallbackRig.arms[1].rotation.x = swing * 0.72;
    fallbackRig.body.position.y = 0.92 + (stride > 0.12 ? Math.abs(Math.sin(fallbackWalkPhase * 2)) * 0.035 : 0);
  }
  if (playerMixer) { playerMixer.update(dt); window.__NY_SHOWDOWN__.actor?.update?.(dt); }
  updatePedestrians(dt);
  window.__NY_SHOWDOWN__.playerPosition = playerPosition.toArray();
}
function updateCamera(dt) {
  const targetSource = inTaxi && taxi ? taxi.position : playerPosition;
  const target = new THREE.Vector3(targetSource.x, targetSource.y + (inTaxi ? 1.35 : 1.42), targetSource.z);
  const distance = inTaxi ? 9.5 : 6.3;
  const shoulder = inTaxi ? 0 : 0.48;
  const desired = new THREE.Vector3(
    target.x + Math.sin(yaw) * distance + Math.cos(yaw) * shoulder,
    target.y + 2.1 + pitch * 4.4,
    target.z - Math.cos(yaw) * distance + Math.sin(yaw) * shoulder
  );
  camera.position.lerp(desired, 1 - Math.exp(-dt * 7.5));
  camera.lookAt(target);
}
function nearestTaxi() {
  if (!taxi || inTaxi || currentInterior) return false;
  return playerPosition.distanceTo(taxi.position) < 5.2;
}
function interact() {
  if (!started) return;
  if (currentInterior) {
    playerPosition.copy(exteriorReturn);
    player.position.copy(playerPosition);
    if (cafeInteriorObject) cafeInteriorObject.visible = false;
    if (cafeInteriorSign) cafeInteriorSign.visible = false;
    if (monksShortcutScene) monksShortcutScene.visible = false;
    if (apartmentInteriorObject) apartmentInteriorObject.visible = false;
    if (apartmentInteriorSign) apartmentInteriorSign.visible = false;
    currentInterior = null;
    notify('Back outside on the Manhattan street.');
    return;
  }
  if (inTaxi) {
    inTaxi = false;
    gameMode = 'on-foot';
    player.visible = true;
    taxiSpeed = 0;
    playerPosition.copy(taxi.position);
    player.position.copy(playerPosition);
    canvas.focus();
    notify('Exited taxi.');
    return;
  }
  const nearbyNpc = nearestNpc();
  if (nearbyNpc) { const line = dialogueLine(nearbyNpc.name); notify(nearbyNpc.name + ': “' + line + '”'); speakNPC(nearbyNpc.name, line); ambientTalkCooldown = 14; return; }
  if (nearestTaxi()) {
    inTaxi = true; gameMode = 'driving'; player.visible = false; canvas.focus(); notify('Taxi unlocked · WASD to drive · E to exit.');
    return;
  }
  if (assetGroups.cafeInterior && Math.abs(playerPosition.x + 11) < 6 && Math.abs(playerPosition.z - 35) < 10) {
    exteriorReturn.copy(playerPosition);
    currentInterior = 'monks';
    if (cafeInteriorObject) cafeInteriorObject.visible = false;
    if (cafeInteriorSign) cafeInteriorSign.visible = false;
    buildMonksShortcutScene().visible = true;
    playerPosition.set(-10, 0, 94);
    player.position.copy(playerPosition);
    notify("Welcome to Monk's Cafe · Press E to leave.");
    return;
  }
  if (assetGroups.apartmentInterior && Math.abs(playerPosition.x - 11) < 6 && Math.abs(playerPosition.z - 35) < 10) {
    exteriorReturn.copy(playerPosition);
    currentInterior = 'jerry';
    if (apartmentInteriorObject) apartmentInteriorObject.visible = true;
    if (apartmentInteriorSign) apartmentInteriorSign.visible = true;
    playerPosition.set(20, 0, 100);
    player.position.copy(playerPosition);
    notify("Jerry's apartment · Press E to leave.");
    return;
  }
  notify('Explore the block and meet the neighborhood.');
}
function updateHud() {
  const label = document.querySelector('#location-label');
  if (label) label.textContent = currentInterior === 'monks' ? "MONK'S CAFE" : currentInterior === 'jerry' ? "JERRY'S APARTMENT" : playerPosition.z > 28 ? "UPPER WEST SIDE" : "MANHATTAN";
  const mode = document.querySelector('#mode-label');
  if (mode) mode.textContent = inTaxi ? 'DRIVING' : 'FREE ROAM';
  const hint = document.querySelector('#interaction-hint');
  const nearCafe = Math.abs(playerPosition.x + 11) < 6 && Math.abs(playerPosition.z - 35) < 10 && Boolean(cafeInteriorObject);
  const nearApartment = Math.abs(playerPosition.x - 11) < 6 && Math.abs(playerPosition.z - 35) < 10 && Boolean(apartmentInteriorObject);
  if (hint) hint.textContent = currentInterior ? 'E  EXIT INTERIOR' : inTaxi ? 'E  EXIT TAXI' : nearestNpc() ? 'E  TALK' : nearestTaxi() ? 'E  ENTER TAXI' : nearCafe ? "E  ENTER MONK'S CAFE" : nearApartment ? "E  ENTER JERRY'S APARTMENT" : 'WASD MOVE  ·  SHIFT RUN  ·  SPACE JUMP';
}

window.__NY_SHOWDOWN__ = {
  scene, camera, renderer,
  getPlayerPosition: () => playerPosition.toArray(),
  getCameraPosition: () => camera.position.toArray(),
  getState: () => ({ ready: worldReady, started, frameCount, lastFrameDelta, lastMovement, controllerMode, audio: ambienceStarted, mode: gameMode, vehicle: inTaxi, interior: currentInterior, monksSceneVisible: Boolean(monksShortcutScene?.visible), character: selectedCharacter, assets: Object.keys(assetGroups), playerLoaded: Boolean(player), npcCount: npcs.length, keys: [...keys], lastKeyCode, collisionAtPlayer: blocked(playerPosition.x, playerPosition.z), blockingColliders: colliders.filter(c => playerPosition.x + playerRadius > c.minX && playerPosition.x - playerRadius < c.maxX && playerPosition.z + playerRadius > c.minZ && playerPosition.z - playerRadius < c.maxZ), playerPosition: playerPosition.toArray() }),
  actor: null
};

let accumulator = 0;\nlet lastRenderAt = 0;
function updateTraffic(dt) {
  for (const car of trafficCars) {
    car.object.position.z += car.speed * dt;
    if (car.object.position.z > 124) car.object.position.z = -124;
    if (car.object.position.z < -124) car.object.position.z = 124;
  }
}
function frame(timestamp = 0) {
  requestAnimationFrame(frame);
  if (webglLost) return;
  frameCount++;
  lastFrameDelta = clock.getDelta();
  // Clamp long stalls (background-tab resumes / mobile thermal pauses) to avoid a burst of simulation steps.
  if (!Number.isFinite(lastFrameDelta) || lastFrameDelta < 0) lastFrameDelta = 0;
  accumulator += Math.min(lastFrameDelta, 0.05);
  const fixedStep = 1 / 60;
  while (accumulator >= fixedStep) {
    if (started) {
      try {
        pollGamepad(fixedStep);
        updateMovement(fixedStep);
        updateCamera(fixedStep);
        updateTraffic(fixedStep);
      } catch (error) {
        // Keep the render loop alive if a character/animation update fails on a mobile browser.
        window.__NY_SIMULATION_ERROR__ = error?.stack || String(error);
        movementVelocity.set(0, 0, 0);
        touchAxes = { x: 0, y: 0 };
        keys.delete('KeyW'); keys.delete('KeyA'); keys.delete('KeyS'); keys.delete('KeyD');
        console.error('Movement update recovered from an error:', error);
      }
    }
    accumulator -= fixedStep;
  }
  if (started) { updateHud(); updateAmbientDialogue(lastFrameDelta); }
  if (!lowPower || timestamp - lastRenderAt >= 33) {\n    lastRenderAt = timestamp;\n    try { renderer.render(scene, camera); } catch (error) { window.__NY_RENDER_ERROR__ = error?.stack || String(error); console.error('Frame rendering failed:', error); }\n  }
}
frame();

// Do not leave the startup splash covering the title screen while remote assets load.
requestAnimationFrame(() => document.querySelector('#loading-screen')?.classList.add('done'));

let worldPromise = null;
function startCityLoading() {
  if (worldPromise) return worldPromise;
  worldPromise = buildWorld();
  worldPromise.then(() => {
    worldReady = true;
    setStatus('City ready', 100);
    requestAnimationFrame(() => document.querySelector('#loading-screen')?.classList.add('done'));
  }).catch(error => {
    window.__NY_LOAD_ERROR__ = error?.stack || String(error);
    setStatus('CITY PARTIALLY LOADED · CONTINUE TO PLAY', 100);
    console.error('The authored city could not be fully loaded; keeping the playable fallback world available.', error);
    requestAnimationFrame(() => document.querySelector('#loading-screen')?.classList.add('done'));
  });
  return worldPromise;
}
// Always enter the playable scene first; stream the district after the player enters.

function startGame() {
  if (started) return;
  startCityAudio();
  const button = document.querySelector('#enter-world');
  button?.setAttribute('disabled', 'true');
  const chosen = document.querySelector('#character-select')?.value || 'Jerry';
  setStatus('Entering New York', 100);

  // Never wait for remote city models or the procedural character service to enter play.
  addFallbackPlayer(chosen);
  started = true;
  canvas.focus();
  document.querySelector('#title-screen')?.classList.add('hidden');
  document.querySelector('#hud')?.classList.remove('hidden');
  document.querySelector('#loading-screen')?.classList.add('done');
  button?.removeAttribute('disabled');
  document.querySelector('#loading-screen')?.classList.add('done');
  notify('Welcome to New York. The city is streaming in behind you.');

  // Upgrade the temporary player only if the detailed character finishes successfully.
  const characterUpgrade = Promise.race([
    addPlayer(chosen),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Character generation timed out')), lowPower ? 18000 : 15000))
  ]).then(() => { window.__NY_CHARACTER_MODE__ = lowPower ? 'medium-detail rig' : 'high-detail rig'; }).catch(error => {
    console.warn('Keeping the playable fallback character; detailed character was unavailable:', error);
    window.__NY_CHARACTER_MODE__ = 'fallback';
    window.__NY_CHARACTER_ERROR__ = error?.stack || String(error);
  });

  // Start mobile asset streaming only after the first playable frame; never make entry depend on it.
  setTimeout(() => startCityLoading().then(async () => {
    setStatus('City ready', 100);
    const others = ['Jerry', 'George', 'Elaine', 'Kramer'].filter(name => name !== chosen);
    const positions = [[-3.2, 0, 18, 0.4], [3.2, 0, 23, -0.4], [0, 0, 29, Math.PI]];
    for (let i = 0; i < others.length; i++) {
      try { await addNPC(others[i], positions[i]); }
      catch (error) { console.warn('Optional neighborhood character failed to load:', others[i], error); }
    }
    addFallbackNPC('Street Vendor', [-8.7, 0, 42, 0]);
    addFallbackNPC('Fruit Vendor', [8.7, 0, 58, Math.PI]);
    addFallbackNPC('Unhoused New Yorker', [8.7, 0, 48, Math.PI]);
    addFallbackNPC('Unhoused Neighbor', [-8.7, 0, 98, 0]);
    addFallbackNPC('Neighborhood Resident', [-8.7, 0, 76, 0]);
  }).catch(error => {
    console.warn('City assets remain partially available:', error);
    window.__NY_CITY_ERROR__ = error?.stack || String(error);
  }), lowPower ? 1800 : 0);
  characterUpgrade.finally(() => button?.removeAttribute('disabled'));
}
document.querySelector('#enter-world')?.addEventListener('click', startGame);
document.querySelector('#title-monks-shortcut')?.addEventListener('click', startCityAudio);
document.querySelector('#character-select')?.addEventListener('change', e => { selectedCharacter = e.target.value; });
document.querySelector('#interact-button')?.addEventListener('click', interact);
document.querySelector('#monks-shortcut')?.addEventListener('click', openMonksCafe);
document.querySelector('#title-monks-shortcut')?.addEventListener('click', openMonksCafe);
document.addEventListener('keydown', e => {
  lastKeyCode = e.code;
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
canvas.addEventListener('pointerdown', () => canvas.focus());
canvas.addEventListener('click', () => { if (started && matchMedia('(pointer:fine)').matches && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });

function pollGamepad(dt) {
  if (!controllerMode || !navigator.getGamepads) return;
  const pad = [...navigator.getGamepads()].find(Boolean);
  const status = document.querySelector('#controller-status');
  if (!pad) { if (status) status.textContent = 'CONNECT A BLUETOOTH CONTROLLER'; touchAxes.x = 0; touchAxes.y = 0; return; }
  if (status) status.textContent = (pad.id || 'CONTROLLER').slice(0, 34).toUpperCase() + ' · CONNECTED';
  const dead = v => Math.abs(v) < 0.16 ? 0 : Math.sign(v) * ((Math.abs(v) - 0.16) / 0.84);
  touchAxes.x = dead(pad.axes[0] || 0);
  touchAxes.y = dead(pad.axes[1] || 0);
  yaw -= dead(pad.axes[2] || 0) * dt * 2.6;
  pitch = THREE.MathUtils.clamp(pitch + dead(pad.axes[3] || 0) * dt * 1.8, 0.08, 0.72);
  const pressed = i => Boolean(pad.buttons[i]?.pressed);
  keys.delete('ShiftLeft'); if (pressed(10) || pressed(4)) keys.add('ShiftLeft');
  if (pressed(0) && onGround && !lastGamepadButtons[0]) { verticalVelocity = 7.4; onGround = false; }
  if (pressed(2) && !lastGamepadButtons[2]) interact();
  lastGamepadButtons = pad.buttons.map(b => b.pressed);
}

let touchStart = null, touchMode = '';
const touchPad = document.querySelector('#touch-pad');
if (touchPad) {
  touchPad.addEventListener('pointerdown', e => {
    if (controllerMode) return;
    touchPad.setPointerCapture(e.pointerId);
    touchStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
    touchMode = e.clientX < innerWidth * 0.48 ? 'look' : 'look';
  });
  touchPad.addEventListener('pointermove', e => {
    if (!touchStart || e.pointerId !== touchStart.id || controllerMode) return;
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    yaw -= dx * 0.003;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.0018, 0.08, 0.72);
    touchStart.x = e.clientX; touchStart.y = e.clientY;
  });
  const releaseTouch = () => { touchStart = null; };
  touchPad.addEventListener('pointerup', releaseTouch);
  touchPad.addEventListener('pointercancel', releaseTouch);
}
const stick=document.querySelector('#virtual-stick'), knob=document.querySelector('#virtual-knob');
let stickPointer=null;
if(stick&&knob){
 stick.addEventListener('pointerdown',e=>{if(controllerMode)return;stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer&&!controllerMode)moveStick(e);});
 const endStick=()=>{stickPointer=null;touchAxes.x=0;touchAxes.y=0;knob.style.transform='translate(0,0)';};
 stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
 function moveStick(e){const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.34,len=Math.hypot(dx,dy),scale=len>max?max/len:1;touchAxes.x=dx*scale/max;touchAxes.y=dy*scale/max;knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;}
}
const mobileControls=document.querySelector('#mobile-controls');
if(matchMedia('(max-width: 700px)').matches)mobileControls?.classList.remove('hidden');
document.querySelector('#touch-mode')?.addEventListener('click',()=>{controllerMode=false;touchAxes={x:0,y:0};document.querySelector('#touch-mode')?.classList.add('active');document.querySelector('#controller-mode')?.classList.remove('active');if(touchPad)touchPad.style.pointerEvents='auto';});
document.querySelector('#controller-mode')?.addEventListener('click',()=>{controllerMode=true;touchAxes={x:0,y:0};document.querySelector('#controller-mode')?.classList.add('active');document.querySelector('#touch-mode')?.classList.remove('active');if(touchPad)touchPad.style.pointerEvents='none';startCityAudio();});
document.querySelector('#jump-button')?.addEventListener('click',()=>{if(onGround){verticalVelocity=7.4;onGround=false;}});
document.querySelector('#run-button')?.addEventListener('pointerdown',()=>keys.add('ShiftLeft'));
document.querySelector('#run-button')?.addEventListener('pointerup',()=>keys.delete('ShiftLeft'));
document.querySelector('#run-button')?.addEventListener('pointercancel',()=>keys.delete('ShiftLeft'));
document.querySelector('#talk-button')?.addEventListener('click',interact);



window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 0.62 : 1.15));
});

