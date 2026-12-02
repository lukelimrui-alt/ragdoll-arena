import * as THREE from 'three';
import './style.css';

const world = document.querySelector('#world');
const game = document.querySelector('#game');
const healthFill = document.querySelector('#health-fill');
const healthValue = document.querySelector('#health-value');
const healthCaption = document.querySelector('#health-caption');
const toast = document.querySelector('#toast');
const graphCard = document.querySelector('#graph-card');
const graphCanvas = document.querySelector('#damage-graph');
const graphContext = graphCanvas.getContext('2d');
const graphCounts = { HEAD: 0, TORSO: 0, ARMS: 0, LEGS: 0 };
const graphLabels = ['HEAD', 'TORSO', 'ARMS', 'LEGS'];
const ui = {
  zone: document.querySelector('#zone-label'),
  knockouts: document.querySelector('#ko-count'),
  scrap: document.querySelector('#scrap-count'),
  impacts: document.querySelector('#impact-count'),
  part: {
    HEAD: document.querySelector('#part-head'),
    TORSO: document.querySelector('#part-torso'),
    ARMS: document.querySelector('#part-arms'),
    LEGS: document.querySelector('#part-legs'),
  },
};

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0a1117');
scene.fog = new THREE.Fog('#0a1117', 70, 185);

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 260);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
world.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('#a5d6d1', '#10141b', 2.1));
const keyLight = new THREE.DirectionalLight('#ddfff3', 2.7);
keyLight.position.set(-8, 16, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -24;
keyLight.shadow.camera.right = 24;
keyLight.shadow.camera.top = 24;
keyLight.shadow.camera.bottom = -24;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const arena = new THREE.Group();
scene.add(arena);
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(92, 128),
  new THREE.MeshStandardMaterial({ color: '#151e22', roughness: 0.94, metalness: 0.08 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
arena.add(floor);

const grid = new THREE.GridHelper(180, 36, '#345552', '#243836');
grid.position.y = 0.015;
grid.material.transparent = true;
grid.material.opacity = 0.24;
arena.add(grid);

function addRing(radius, color, tube, y, opacity = 1) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 8, 128),
    new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y;
  arena.add(ring);
  return ring;
}

addRing(89, '#67e3c2', 0.18, 0.045, 0.8);
addRing(72, '#d36360', 0.055, 0.035, 0.5);

const centerDisc = new THREE.Mesh(
  new THREE.CircleGeometry(4.2, 64),
  new THREE.MeshBasicMaterial({ color: '#132d2b', transparent: true, opacity: 0.38 }),
);
centerDisc.rotation.x = -Math.PI / 2;
centerDisc.position.y = 0.025;
arena.add(centerDisc);
addRing(4.2, '#4b9e8d', 0.035, 0.045, 0.6);

const zones = [
  { name: 'CENTRAL YARD', x: 0, z: 0, radius: 14 },
  { name: 'RUST ROW', x: -42, z: -34, radius: 13 },
  { name: 'MOSS FLATS', x: 40, z: -39, radius: 13 },
  { name: 'OLD DEPOT', x: 42, z: 35, radius: 13 },
];
const paths = [
  { start: { x: -4, z: -3 }, end: { x: -34, z: -27 } },
  { start: { x: 3, z: -3 }, end: { x: 33, z: -32 } },
  { start: { x: 3, z: 3 }, end: { x: 34, z: 28 } },
];
const roadMaterial = new THREE.MeshStandardMaterial({ color: '#414a45', roughness: 0.96 });
for (const path of paths) {
  const dx = path.end.x - path.start.x;
  const dz = path.end.z - path.start.z;
  const length = Math.hypot(dx, dz);
  const road = new THREE.Mesh(new THREE.BoxGeometry(length, 0.035, 1.8), roadMaterial);
  road.position.set((path.start.x + path.end.x) / 2, 0.04, (path.start.z + path.end.z) / 2);
  road.rotation.y = -Math.atan2(dz, dx);
  road.receiveShadow = true;
  arena.add(road);
}

function addSettlement(zone, color) {
  const platform = new THREE.Mesh(
    new THREE.CircleGeometry(8, 32),
    new THREE.MeshStandardMaterial({ color: '#202a29', roughness: 0.9 }),
  );
  platform.rotation.x = -Math.PI / 2;
  platform.position.set(zone.x, 0.03, zone.z);
  arena.add(platform);

  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(7.7, 0.075, 6, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }),
  );
  marker.rotation.x = Math.PI / 2;
  marker.position.set(zone.x, 0.1, zone.z);
  arena.add(marker);

  const shedMaterial = new THREE.MeshStandardMaterial({ color: '#48504b', roughness: 0.82, metalness: 0.08 });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#715b4b', roughness: 0.85 });
  const hutPositions = [[-3.1, 2.7], [3.2, -2.6], [-3.6, -3.1]];
  for (const [offsetX, offsetZ] of hutPositions) {
    const hut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.65, 2.2), shedMaterial);
    hut.position.set(zone.x + offsetX, 0.85, zone.z + offsetZ);
    hut.castShadow = true;
    hut.receiveShadow = true;
    arena.add(hut);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.2, 2.5), roofMaterial);
    roof.position.set(zone.x + offsetX, 1.78, zone.z + offsetZ);
    roof.castShadow = true;
    arena.add(roof);
  }

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.26, 2.8, 8),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.4 }),
  );
  beacon.position.set(zone.x, 1.4, zone.z);
  beacon.castShadow = true;
  arena.add(beacon);
  const beaconLight = new THREE.PointLight(color, 1.6, 14, 2);
  beaconLight.position.set(zone.x, 2.8, zone.z);
  arena.add(beaconLight);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;
  labelCanvas.height = 128;
  const labelContext = labelCanvas.getContext('2d');
  labelContext.fillStyle = 'rgba(7, 14, 17, .86)';
  labelContext.fillRect(10, 10, 492, 108);
  labelContext.strokeStyle = color;
  labelContext.lineWidth = 5;
  labelContext.strokeRect(12, 12, 488, 104);
  labelContext.fillStyle = '#eef5ed';
  labelContext.font = '700 43px Arial';
  labelContext.textAlign = 'center';
  labelContext.textBaseline = 'middle';
  labelContext.fillText(zone.name, 256, 64);
  const texture = new THREE.CanvasTexture(labelCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sign.position.set(zone.x, 4.7, zone.z);
  sign.scale.set(8.2, 2.05, 1);
  arena.add(sign);
}

addSettlement(zones[1], '#f19a70');
addSettlement(zones[2], '#8ad69c');
addSettlement(zones[3], '#78c7d7');

let mapSeed = 17041;
function mapRandom() {
  mapSeed = (mapSeed * 1664525 + 1013904223) >>> 0;
  return mapSeed / 4294967296;
}

function distanceToPath(x, z, path) {
  const dx = path.end.x - path.start.x;
  const dz = path.end.z - path.start.z;
  const lengthSq = dx * dx + dz * dz;
  const along = THREE.MathUtils.clamp(((x - path.start.x) * dx + (z - path.start.z) * dz) / lengthSq, 0, 1);
  return Math.hypot(x - path.start.x - along * dx, z - path.start.z - along * dz);
}

const trunkGeometry = new THREE.CylinderGeometry(0.19, 0.27, 1.25, 6);
const lowerCanopyGeometry = new THREE.ConeGeometry(1.05, 1.8, 7);
const upperCanopyGeometry = new THREE.ConeGeometry(0.76, 1.45, 7);
const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#594534', roughness: 0.95 });
const canopyMaterials = [
  new THREE.MeshStandardMaterial({ color: '#46644f', roughness: 0.92 }),
  new THREE.MeshStandardMaterial({ color: '#3e5b4b', roughness: 0.92 }),
  new THREE.MeshStandardMaterial({ color: '#52664e', roughness: 0.94 }),
];
let treesPlaced = 0;
for (let index = 0; index < 130 && treesPlaced < 86; index += 1) {
  const angle = mapRandom() * Math.PI * 2;
  const radius = 19 + mapRandom() * 65;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  if (paths.some((path) => distanceToPath(x, z, path) < 6.5)) continue;
  if (zones.slice(1).some((zone) => Math.hypot(x - zone.x, z - zone.z) < 11)) continue;

  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 0.62;
  trunk.castShadow = true;
  tree.add(trunk);
  const canopyMaterial = canopyMaterials[Math.floor(mapRandom() * canopyMaterials.length)];
  const lowerCanopy = new THREE.Mesh(lowerCanopyGeometry, canopyMaterial);
  lowerCanopy.position.y = 1.55;
  lowerCanopy.castShadow = true;
  tree.add(lowerCanopy);
  const upperCanopy = new THREE.Mesh(upperCanopyGeometry, canopyMaterial);
  upperCanopy.position.y = 2.45;
  upperCanopy.castShadow = true;
  tree.add(upperCanopy);
  const scale = 0.72 + mapRandom() * 0.7;
  tree.scale.set(scale, scale, scale);
  tree.position.set(x, 0, z);
  tree.rotation.y = mapRandom() * Math.PI * 2;
  arena.add(tree);
  treesPlaced += 1;
}

const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
const rockMaterial = new THREE.MeshStandardMaterial({ color: '#49504d', roughness: 0.98 });
let rocksPlaced = 0;
for (let index = 0; index < 90 && rocksPlaced < 38; index += 1) {
  const angle = mapRandom() * Math.PI * 2;
  const radius = 17 + mapRandom() * 67;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  if (paths.some((path) => distanceToPath(x, z, path) < 4.5)) continue;
  if (zones.slice(1).some((zone) => Math.hypot(x - zone.x, z - zone.z) < 9)) continue;
  const rock = new THREE.Mesh(rockGeometry, rockMaterial);
  const size = 0.45 + mapRandom() * 0.9;
  rock.position.set(x, size * 0.45, z);
  rock.scale.set(size * 1.4, size * 0.7, size);
  rock.rotation.set(mapRandom() * 0.4, mapRandom() * Math.PI, mapRandom() * 0.3);
  rock.castShadow = true;
  rock.receiveShadow = true;
  arena.add(rock);
  rocksPlaced += 1;
}

const obstacleMaterials = [
  new THREE.MeshStandardMaterial({ color: '#344348', roughness: 0.8, metalness: 0.22 }),
  new THREE.MeshStandardMaterial({ color: '#50343a', roughness: 0.84, metalness: 0.12 }),
];
const obstacleSpots = [
  [-11, -7, 1.2], [12, -8, 1.05], [-13, 7, 1.35], [10, 10, 1.1], [1, -14, 0.9], [-3, 14, 1.05],
];
for (let index = 0; index < obstacleSpots.length; index += 1) {
  const [x, z, size] = obstacleSpots[index];
  const obstacle = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.78, size, size * 1.75, 7),
    obstacleMaterials[index % obstacleMaterials.length],
  );
  obstacle.position.set(x, size * 0.86, z);
  obstacle.rotation.y = index * 0.41;
  obstacle.castShadow = true;
  obstacle.receiveShadow = true;
  arena.add(obstacle);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(size * 0.8, 0.035, 5, 24),
    new THREE.MeshBasicMaterial({ color: index % 2 ? '#f0786a' : '#71d7bd' }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(x, size * 1.27, z);
  arena.add(rim);
}

const groundPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240),
  new THREE.MeshBasicMaterial({ color: '#0a1117' }),
);
groundPlane.rotation.x = -Math.PI / 2;
groundPlane.position.y = -0.12;
scene.add(groundPlane);

function makeMaterial(color, roughness = 0.7, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeLimb(parent, start, end, radius, material) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius, direction.length(), 8), material);
  mesh.position.copy(a.add(b).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createFighter({ isPlayer = false, color = '#d77c69' } = {}) {
  const root = new THREE.Group();
  const bodyMat = makeMaterial(isPlayer ? '#58c7b1' : color, 0.62, 0.06);
  const accentMat = makeMaterial(isPlayer ? '#142d32' : '#26343a', 0.52, 0.16);
  const gloveMat = makeMaterial(isPlayer ? '#c9ffe9' : '#f0d7b6', 0.6, 0.02);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.58, 4, 8), bodyMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  root.add(torso);

  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.11), accentMat);
  chestPlate.position.set(0, 1.14, 0.31);
  chestPlate.castShadow = true;
  root.add(chestPlate);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10), gloveMat);
  head.position.y = 1.7;
  head.scale.set(0.95, 1.05, 0.9);
  head.castShadow = true;
  root.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.09, 0.15), accentMat);
  visor.position.set(0, 1.73, 0.2);
  root.add(visor);

  makeLimb(root, [-0.27, 1.3, 0], [-0.46, 0.94, 0.03], 0.115, bodyMat);
  makeLimb(root, [-0.46, 0.94, 0.03], [-0.55, 0.66, 0.16], 0.09, gloveMat);
  makeLimb(root, [0.27, 1.3, 0], [0.46, 0.96, 0.02], 0.115, bodyMat);
  const strikingArm = makeLimb(root, [0.46, 0.96, 0.02], [0.49, 0.7, 0.23], 0.09, gloveMat);
  makeLimb(root, [-0.17, 0.75, 0], [-0.19, 0.39, 0.02], 0.12, accentMat);
  makeLimb(root, [-0.19, 0.39, 0.02], [-0.21, 0.12, 0.08], 0.09, bodyMat);
  makeLimb(root, [0.17, 0.75, 0], [0.19, 0.39, 0.02], 0.12, accentMat);
  makeLimb(root, [0.19, 0.39, 0.02], [0.22, 0.12, 0.08], 0.09, bodyMat);

  let healthBar = null;
  if (!isPlayer) {
    const barRoot = new THREE.Group();
    barRoot.position.set(0, 2.1, 0);
    barRoot.rotation.x = -Math.PI / 2;
    const background = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.1),
      new THREE.MeshBasicMaterial({ color: '#11181b', transparent: true, opacity: 0.9 }),
    );
    barRoot.add(background);
    healthBar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.05),
      new THREE.MeshBasicMaterial({ color: '#ef796f' }),
    );
    healthBar.position.set(-0.02, 0.002, 0.01);
    barRoot.add(healthBar);
    root.add(barRoot);
  }

  const baton = new THREE.Group();
  baton.position.set(0.5, 0.69, 0.28);
  baton.rotation.z = -0.35;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.36, 8), accentMat);
  baton.add(handle);
  const batonHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    makeMaterial(isPlayer ? '#a4ffdf' : '#ffba76', 0.35, 0.22),
  );
  batonHead.position.y = 0.2;
  baton.add(batonHead);
  if (isPlayer) root.add(baton);

  return { root, bodyMat, parts: [bodyMat, accentMat, gloveMat], healthBar, strikingArm, baton, isPlayer };
}

const playerModel = createFighter({ isPlayer: true });
const player = {
  ...playerModel,
  position: new THREE.Vector3(0, 0, 3),
  velocity: new THREE.Vector3(),
  health: 100,
  maxHealth: 100,
  attackCooldown: 0,
  swingTimer: 0,
  invulnerable: 0,
};
player.root.position.copy(player.position);
scene.add(player.root);

const enemies = [];
const particles = [];
const colors = ['#d58268', '#c66763', '#d2a35f', '#ca7b91', '#86a68a'];
const npcSpawns = [
  [-15, -12], [19, 0], [-19, 0], [0, 20],
  [-38, -33], [-49, -42], [-31, -27],
  [36, -44], [48, -36], [29, -33],
  [38, 29], [49, 42], [31, 43],
  [-26, 34], [-57, 14], [64, 10],
];
const keys = new Set();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const aimPoint = new THREE.Vector3(0, 0, -3);
let hasMouseAim = false;
const cameraOffset = new THREE.Vector3(0, 17, 14);
const joystickVector = new THREE.Vector2();
let activeStickPointer = null;
let facing = new THREE.Vector3(0, 0, -1);
let knockouts = 0;
let scrap = 0;
let impacts = 0;
let running = true;
let currentZone = 'CENTRAL YARD';
let toastTimer = 0;
let audioContext = null;
let soundEnabled = false;
let previousTime = performance.now();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 1250);
}

function setHealth(value) {
  player.health = THREE.MathUtils.clamp(value, 0, player.maxHealth);
  const ratio = player.health / player.maxHealth;
  healthFill.style.width = `${ratio * 100}%`;
  healthValue.textContent = String(Math.ceil(player.health)).padStart(3, '0');
  const color = ratio > 0.55 ? '#85f1d0' : ratio > 0.25 ? '#f2c56f' : '#f0786a';
  healthFill.style.background = color;
  healthCaption.style.color = color;
  healthCaption.textContent = ratio > 0.55 ? 'STABLE' : ratio > 0.25 ? 'WATCH YOUR STEP' : 'CRITICAL';
  if (player.health === 0) endMatch();
}

function updateCounters() {
  ui.knockouts.textContent = String(knockouts).padStart(2, '0');
  ui.scrap.textContent = String(scrap).padStart(3, '0');
  ui.impacts.textContent = String(impacts).padStart(2, '0');
  drawGraph();
}

function resizeRenderer() {
  const width = world.clientWidth;
  const height = world.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  drawGraph();
}

function resizeGraphCanvas() {
  const rect = graphCanvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  graphCanvas.width = Math.max(1, Math.round(rect.width * ratio));
  graphCanvas.height = Math.max(1, Math.round(rect.height * ratio));
  drawGraph();
}

function drawGraph() {
  if (!graphCanvas || !graphContext) return;
  const width = graphCanvas.width;
  const height = graphCanvas.height;
  if (!width || !height) return;
  graphContext.clearRect(0, 0, width, height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  graphContext.save();
  graphContext.scale(dpr, dpr);
  const cssWidth = width / dpr;
  const cssHeight = height / dpr;
  const max = Math.max(4, ...Object.values(graphCounts));
  const gap = Math.max(9, cssWidth * 0.07);
  const barWidth = (cssWidth - gap * 5) / 4;
  for (let index = 0; index < graphLabels.length; index += 1) {
    const x = gap + index * (barWidth + gap);
    const barHeight = (graphCounts[graphLabels[index]] / max) * (cssHeight - 8);
    graphContext.fillStyle = 'rgba(147, 182, 180, .1)';
    graphContext.fillRect(x, 2, barWidth, cssHeight - 4);
    if (barHeight > 0) {
      const gradient = graphContext.createLinearGradient(0, cssHeight - barHeight, 0, cssHeight);
      gradient.addColorStop(0, index === 0 ? '#ff9a82' : '#8be8ca');
      gradient.addColorStop(1, index === 0 ? '#a44a4a' : '#347a70');
      graphContext.fillStyle = gradient;
      graphContext.fillRect(x + 2, cssHeight - barHeight, Math.max(2, barWidth - 4), barHeight);
    }
  }
  graphContext.restore();
}

function recordImpact(part) {
  impacts += 1;
  graphCounts[part] += 1;
  ui.part[part].textContent = String(graphCounts[part]).padStart(2, '0');
  updateCounters();
}

function tone(frequency, duration, type = 'sine', volume = 0.08, endFrequency = frequency) {
  if (!soundEnabled || !audioContext || audioContext.state !== 'running') return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

function enableSound() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast('AUDIO NOT AVAILABLE IN THIS BROWSER');
      return;
    }
    audioContext = new AudioContextClass();
  }
  audioContext.resume();
  soundEnabled = true;
  document.querySelector('#sound-toggle').setAttribute('aria-pressed', 'true');
  document.querySelector('#sound-toggle').setAttribute('aria-label', 'Disable sound effects');
  showToast('SOUND ENABLED');
}

function playSfx(kind) {
  if (!soundEnabled) return;
  if (kind === 'swing') tone(210, 0.11, 'triangle', 0.055, 95);
  if (kind === 'hit') {
    tone(115, 0.12, 'square', 0.07, 52);
    tone(420, 0.06, 'triangle', 0.035, 160);
  }
  if (kind === 'hurt') tone(90, 0.2, 'sawtooth', 0.055, 45);
  if (kind === 'ko') tone(180, 0.25, 'triangle', 0.07, 550);
}

function addImpact(position, color = '#ff756b', count = 12) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
  for (let index = 0; index < count; index += 1) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.045 + Math.random() * 0.06, 5, 5), material.clone());
    mesh.position.copy(position);
    scene.add(mesh);
    const direction = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 0.9 + 0.15, Math.random() * 2 - 1).normalize();
    particles.push({ mesh, velocity: direction.multiplyScalar(2 + Math.random() * 3), life: 0.35 + Math.random() * 0.22 });
  }
  const pulse = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.035, 5, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }),
  );
  pulse.rotation.x = Math.PI / 2;
  pulse.position.set(position.x, 0.06, position.z);
  scene.add(pulse);
  particles.push({ mesh: pulse, velocity: new THREE.Vector3(0, 0.6, 0), life: 0.32, pulse: true });
}

function populateNpcs() {
  for (let index = 0; index < npcSpawns.length; index += 1) {
    const [x, z] = npcSpawns[index];
    const position = new THREE.Vector3(x, 0, z);
    const model = createFighter({ color: colors[index % colors.length] });
    model.root.position.copy(position);
    scene.add(model.root);
    enemies.push({
      ...model,
      position,
      homePosition: position.clone(),
      targetPosition: position.clone(),
      wanderRadius: index < 4 ? 5 : 9,
      wanderTimer: Math.random() * 4,
      walkSpeed: 0.55 + Math.random() * 0.35,
      alertRadius: index < 4 ? 8 : 8.5,
      health: 100,
      maxHealth: 100,
      attackCooldown: 0.6 + Math.random() * 1.5,
      flashTimer: 0,
      alive: true,
      respawnTimer: 0,
      attackPhase: Math.random() * 7,
    });
  }
  updateCounters();
}

function pickPart() {
  const roll = Math.random();
  if (roll < 0.18) return 'HEAD';
  if (roll < 0.58) return 'TORSO';
  if (roll < 0.79) return 'ARMS';
  return 'LEGS';
}

function attack() {
  if (!running || player.attackCooldown > 0) return;
  player.attackCooldown = 0.43;
  player.swingTimer = 0.22;
  playSfx('swing');

  const direction = hasMouseAim
    ? new THREE.Vector3(aimPoint.x - player.position.x, 0, aimPoint.z - player.position.z)
    : facing.clone();
  if (!hasMouseAim) {
    let nearest = null;
    let nearestDistance = 4.25;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const distance = enemy.position.distanceTo(player.position);
      if (distance < nearestDistance) {
        nearest = enemy;
        nearestDistance = distance;
      }
    }
    if (nearest) direction.copy(nearest.position).sub(player.position).setY(0);
  }
  if (direction.lengthSq() > 0.08) {
    direction.normalize();
    if (hasMouseAim) facing.lerp(direction, 0.72).normalize();
    else facing.copy(direction);
  }
  player.root.rotation.y = Math.atan2(facing.x, facing.z);

  let target = null;
  let targetDistance = 4.25;
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const toward = enemy.position.clone().sub(player.position);
    const distance = toward.length();
    if (distance >= targetDistance) continue;
    if (distance > 0.1 && toward.normalize().dot(facing) < 0.12) continue;
    target = enemy;
    targetDistance = distance;
  }

  if (target) {
    const part = pickPart();
    const damage = part === 'HEAD' ? 45 : part === 'TORSO' ? 35 : 30;
    target.health = Math.max(0, target.health - damage);
    target.flashTimer = 0.12;
    if (target.healthBar) target.healthBar.scale.x = Math.max(0.001, 0.84 * target.health / target.maxHealth);
    recordImpact(part);
    addImpact(new THREE.Vector3(target.position.x, 1 + Math.random() * 0.55, target.position.z), '#ff776d', 11);
    playSfx('hit');
    target.position.addScaledVector(facing, 0.38);
    showToast(`${part} IMPACT  +${damage}`);
    if (target.health === 0) knockOut(target);
  } else {
    addImpact(
      new THREE.Vector3(player.position.x + facing.x * 1.45, 0.2, player.position.z + facing.z * 1.45),
      '#80edcd',
      5,
    );
  }
}

function knockOut(enemy) {
  enemy.alive = false;
  enemy.respawnTimer = 18;
  knockouts += 1;
  scrap += 25;
  setHealth(Math.min(player.maxHealth, player.health + 4));
  enemy.root.rotation.z = Math.random() < 0.5 ? -1.32 : 1.32;
  enemy.root.position.y = 0.05;
  enemy.root.traverse((object) => {
    if (object.isMesh) object.castShadow = false;
  });
  addImpact(new THREE.Vector3(enemy.position.x, 1.1, enemy.position.z), '#ff8b79', 19);
  playSfx('ko');
  showToast('KNOCKOUT // +25 SCRAP');
  updateCounters();
}

function damagePlayer(amount, attacker) {
  if (player.invulnerable > 0 || !running) return;
  player.invulnerable = 0.55;
  setHealth(player.health - amount);
  playSfx('hurt');
  addImpact(new THREE.Vector3(player.position.x, 1.1, player.position.z), '#ff6b65', 8);
  showToast(`HIT TAKEN  -${amount}`);
  const push = player.position.clone().sub(attacker.position).setY(0).normalize();
  player.position.addScaledVector(push, 0.55);
}

function endMatch() {
  if (!running) return;
  running = false;
  document.querySelector('#final-kos').textContent = String(knockouts);
  document.querySelector('#game-over').hidden = false;
}

function restart() {
  for (const enemy of enemies) scene.remove(enemy.root);
  enemies.length = 0;
  for (const particle of particles) {
    scene.remove(particle.mesh);
    particle.mesh.geometry.dispose();
    particle.mesh.material.dispose();
  }
  particles.length = 0;
  knockouts = 0;
  scrap = 0;
  impacts = 0;
  for (const part of graphLabels) {
    graphCounts[part] = 0;
    ui.part[part].textContent = '00';
  }
  player.position.set(0, 0, 3);
  player.velocity.set(0, 0, 0);
  player.root.position.copy(player.position);
  player.root.rotation.set(0, 0, 0);
  player.invulnerable = 0;
  setHealth(100);
  running = true;
  currentZone = 'CENTRAL YARD';
  ui.zone.textContent = currentZone;
  document.querySelector('#game-over').hidden = true;
  populateNpcs();
  showToast('BACK IN THE YARD');
}

function updateInput(delta) {
  const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
    - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
    + joystickVector.y;
  const sideways = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
    - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
    + joystickVector.x;
  const movement = new THREE.Vector3(sideways, 0, -forward);
  if (movement.lengthSq() > 1) movement.normalize();
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 8.6 : 6.5;
  const desired = movement.multiplyScalar(speed);
  player.velocity.lerp(desired, 1 - Math.exp(-12 * delta));
  player.position.addScaledVector(player.velocity, delta);
  const distanceFromCenter = Math.hypot(player.position.x, player.position.z);
  if (distanceFromCenter > 86.5) {
    player.position.multiplyScalar(86.5 / distanceFromCenter);
    player.velocity.multiplyScalar(0.25);
  }
  player.root.position.copy(player.position);
  const zone = zones.find((candidate) => Math.hypot(player.position.x - candidate.x, player.position.z - candidate.z) < candidate.radius);
  const nextZone = zone ? zone.name : 'OPEN COUNTRY';
  if (nextZone !== currentZone) {
    currentZone = nextZone;
    ui.zone.textContent = currentZone;
    showToast(`ENTERED ${currentZone}`);
  }

  if (Math.abs(player.velocity.x) + Math.abs(player.velocity.z) > 0.25) {
    const moveDirection = player.velocity.clone().setY(0).normalize();
    const aimDirection = new THREE.Vector3(aimPoint.x - player.position.x, 0, aimPoint.z - player.position.z);
    if (hasMouseAim && aimDirection.lengthSq() > 0.25) {
      facing.lerp(aimDirection.normalize(), 1 - Math.exp(-5 * delta)).normalize();
    } else {
      facing.lerp(moveDirection, 1 - Math.exp(-6 * delta)).normalize();
    }
    const targetAngle = Math.atan2(facing.x, facing.z);
    let angleDelta = targetAngle - player.root.rotation.y;
    angleDelta = Math.atan2(Math.sin(angleDelta), Math.cos(angleDelta));
    player.root.rotation.y += angleDelta * Math.min(1, delta * 12);
  }

  player.attackCooldown = Math.max(0, player.attackCooldown - delta);
  player.swingTimer = Math.max(0, player.swingTimer - delta);
  player.invulnerable = Math.max(0, player.invulnerable - delta);
  if (player.swingTimer > 0) {
    const swing = 1 - player.swingTimer / 0.22;
    player.strikingArm.rotation.x = -Math.sin(swing * Math.PI) * 1.55;
    player.baton.rotation.z = -0.35 - Math.sin(swing * Math.PI) * 1.7;
  } else {
    player.strikingArm.rotation.x *= 0.72;
    player.baton.rotation.z = THREE.MathUtils.lerp(player.baton.rotation.z, -0.35, 0.24);
  }
  if (player.invulnerable > 0) {
    player.parts[0].emissive.set('#6b2628');
    player.parts[0].emissiveIntensity = Math.sin(performance.now() * 0.05) * 0.4 + 0.55;
  } else {
    player.parts[0].emissiveIntensity = 0;
  }
}

function updateEnemies(delta, time) {
  for (const enemy of enemies) {
    if (!enemy.alive) {
      enemy.respawnTimer -= delta;
      if (enemy.respawnTimer <= 0) {
        enemy.alive = true;
        enemy.health = enemy.maxHealth;
        enemy.position.copy(enemy.homePosition);
        enemy.position.x += (Math.random() - 0.5) * 2;
        enemy.position.z += (Math.random() - 0.5) * 2;
        enemy.root.position.copy(enemy.position);
        enemy.root.rotation.set(0, 0, 0);
        enemy.healthBar.scale.x = 1;
        enemy.root.traverse((object) => {
          if (object.isMesh) object.castShadow = true;
        });
        enemy.wanderTimer = 0;
        enemy.attackCooldown = 1 + Math.random();
      }
      continue;
    }

    const towardPlayer = player.position.clone().sub(enemy.position).setY(0);
    const distance = towardPlayer.length();
    enemy.attackCooldown -= delta;
    enemy.attackPhase += delta * 7;
    let moveDirection = new THREE.Vector3();

    if (distance < enemy.alertRadius) {
      if (distance > 1.24) {
        moveDirection.copy(towardPlayer).normalize();
        enemy.position.addScaledVector(moveDirection, 2.05 * delta);
      } else if (enemy.attackCooldown <= 0) {
        enemy.attackCooldown = 1.18 + Math.random() * 0.35;
        damagePlayer(7 + Math.floor(Math.random() * 4), enemy);
      }
    } else {
      enemy.wanderTimer -= delta;
      const homeDistance = enemy.position.distanceTo(enemy.homePosition);
      if (enemy.wanderTimer <= 0 || enemy.position.distanceTo(enemy.targetPosition) < 0.8 || homeDistance > enemy.wanderRadius) {
        enemy.wanderTimer = 4 + Math.random() * 6;
        if (homeDistance > enemy.wanderRadius) {
          enemy.targetPosition.copy(enemy.homePosition);
        } else {
          const angle = Math.random() * Math.PI * 2;
          const radius = 2 + Math.random() * enemy.wanderRadius * 0.75;
          enemy.targetPosition.set(
            enemy.homePosition.x + Math.cos(angle) * radius,
            0,
            enemy.homePosition.z + Math.sin(angle) * radius,
          );
        }
      }
      const towardTarget = enemy.targetPosition.clone().sub(enemy.position).setY(0);
      if (towardTarget.lengthSq() > 0.5) {
        moveDirection.copy(towardTarget.normalize());
        enemy.position.addScaledVector(moveDirection, enemy.walkSpeed * delta);
      }
    }

    enemy.root.position.copy(enemy.position);
    enemy.root.position.y = Math.max(0, Math.sin(enemy.attackPhase) * (moveDirection.lengthSq() > 0 ? 0.035 : 0.008));
    if (moveDirection.lengthSq() > 0) enemy.root.rotation.y = Math.atan2(moveDirection.x, moveDirection.z);
    if (enemy.flashTimer > 0) {
      enemy.flashTimer -= delta;
      enemy.parts[0].emissive.set('#a12e31');
      enemy.parts[0].emissiveIntensity = 0.8;
    } else {
      enemy.parts[0].emissiveIntensity = 0;
    }
  }
}

function updateParticles(delta) {
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    particle.life -= delta;
    particle.mesh.position.addScaledVector(particle.velocity, delta);
    particle.velocity.y -= delta * 5;
    if (particle.pulse) {
      const scale = 1 + (0.32 - particle.life) * 8;
      particle.mesh.scale.setScalar(scale);
    }
    particle.mesh.material.opacity = Math.max(0, particle.life / (particle.pulse ? 0.32 : 0.57));
    if (particle.life <= 0) {
      scene.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      particle.mesh.material.dispose();
      particles.splice(index, 1);
    }
  }
}

function updateCamera(delta) {
  const desired = player.position.clone().add(cameraOffset);
  camera.position.lerp(desired, 1 - Math.exp(-3.2 * delta));
  camera.lookAt(player.position.x, 0, player.position.z);
}

function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.min((now - previousTime) / 1000, 0.04);
  previousTime = now;
  if (running) {
    updateInput(delta);
    updateEnemies(delta, now / 1000);
  }
  updateParticles(delta);
  updateCamera(delta);
  renderer.render(scene, camera);
}

function updateAim(event) {
  hasMouseAim = event.pointerType !== 'touch';
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  raycaster.ray.intersectPlane(aimPlane, aimPoint);
}

renderer.domElement.addEventListener('pointermove', updateAim);
renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.pointerType === 'touch') return;
  updateAim(event);
  attack();
});
renderer.domElement.addEventListener('contextmenu', (event) => event.preventDefault());
window.addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.code === 'Space' && !event.repeat) attack();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

const joystick = document.querySelector('#joystick');
const joystickKnob = document.querySelector('#joystick-knob');
joystick.addEventListener('pointerdown', (event) => {
  hasMouseAim = false;
  activeStickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  moveStick(event);
});
joystick.addEventListener('pointermove', (event) => {
  if (event.pointerId === activeStickPointer) moveStick(event);
});
function moveStick(event) {
  const rect = joystick.querySelector('.joystick-ring').getBoundingClientRect();
  const radius = rect.width * 0.34;
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);
  const length = Math.hypot(dx, dy);
  const scale = length > radius ? radius / length : 1;
  joystickVector.set((dx * scale) / radius, (-dy * scale) / radius);
  joystickKnob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
}
function releaseStick(event) {
  if (event.pointerId !== activeStickPointer) return;
  activeStickPointer = null;
  joystickVector.set(0, 0);
  joystickKnob.style.transform = '';
}
joystick.addEventListener('pointerup', releaseStick);
joystick.addEventListener('pointercancel', releaseStick);
document.querySelector('#attack-button').addEventListener('pointerdown', (event) => {
  event.preventDefault();
  hasMouseAim = false;
  attack();
});
document.querySelector('#restart-button').addEventListener('click', restart);

document.querySelector('#sound-toggle').addEventListener('click', (event) => {
  if (soundEnabled) {
    soundEnabled = false;
    event.currentTarget.setAttribute('aria-pressed', 'false');
    event.currentTarget.setAttribute('aria-label', 'Enable sound effects');
    showToast('SOUND MUTED');
  } else {
    enableSound();
  }
});

const resizeHandle = document.querySelector('#graph-resize');
let graphResizePointer = null;
let resizeStart = null;
resizeHandle.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  graphResizePointer = event.pointerId;
  resizeHandle.setPointerCapture(event.pointerId);
  resizeStart = {
    x: event.clientX,
    y: event.clientY,
    width: graphCard.getBoundingClientRect().width,
    height: graphCard.getBoundingClientRect().height,
  };
});
resizeHandle.addEventListener('pointermove', (event) => {
  if (event.pointerId !== graphResizePointer || !resizeStart) return;
  const width = THREE.MathUtils.clamp(resizeStart.width + resizeStart.x - event.clientX, 155, window.innerWidth * 0.65);
  const height = THREE.MathUtils.clamp(resizeStart.height + resizeStart.y - event.clientY, 120, window.innerHeight * 0.55);
  graphCard.style.width = `${width}px`;
  graphCard.style.height = `${height}px`;
  resizeGraphCanvas();
});
function finishGraphResize(event) {
  if (event.pointerId !== graphResizePointer) return;
  graphResizePointer = null;
  resizeStart = null;
}
resizeHandle.addEventListener('pointerup', finishGraphResize);
resizeHandle.addEventListener('pointercancel', finishGraphResize);

new ResizeObserver(resizeGraphCanvas).observe(graphCanvas);
window.addEventListener('resize', resizeRenderer);
resizeRenderer();
resizeGraphCanvas();
setHealth(100);
populateNpcs();
requestAnimationFrame(animate);
