import * as THREE from './vendor/three.module.js';

const canvas = document.querySelector('#world-canvas');
const chapters = [...document.querySelectorAll('.world-chapter')];
const chapterLinks = [...document.querySelectorAll('.chapter-nav a, .home-navigation a')];
const progressBar = document.querySelector('.world-progress span');
const counter = document.querySelector('.world-counter');
const home = document.documentElement.classList.contains('home-page');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => innerWidth <= 700;
const spacing = 24;
const cameraDistance = 18;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (home) {
    renderer.transmissionResolutionScale = 0.5;
    document.documentElement.classList.add('has-world-renderer');
    canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('has-world-renderer'));
    canvas.addEventListener('webglcontextrestored', () => document.documentElement.classList.add('has-world-renderer'));
  }
} catch (error) {
  canvas.style.display = 'none';
  document.documentElement.classList.add('no-webgl');
}

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(home ? 0x020617 : 0x08100e, home ? 0.026 : 0.018);
const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 180);
camera.position.set(0, 0, cameraDistance);

const materials = {
  dark: new THREE.MeshStandardMaterial({ color: home ? 0x101a33 : 0x1a2b23, metalness: 0.45, roughness: 0.52 }),
  darkSide: new THREE.MeshStandardMaterial({ color: home ? 0x182341 : 0x263b30, metalness: 0.55, roughness: 0.48, side: THREE.DoubleSide }),
  ivory: new THREE.MeshStandardMaterial({ color: home ? 0xe2e8f0 : 0xd7e1d1, metalness: 0.54, roughness: 0.3 }),
  accent: new THREE.MeshStandardMaterial({
    color: home ? 0x6366f1 : 0xe57651,
    emissive: home ? 0x3138a3 : 0x562016,
    emissiveIntensity: 0.7,
    metalness: 0.42,
    roughness: 0.34,
  }),
  muted: new THREE.MeshStandardMaterial({ color: home ? 0x60a5fa : 0x72937b, metalness: 0.56, roughness: 0.4 }),
  wire: new THREE.LineBasicMaterial({ color: home ? 0x88aaff : 0x9ab09d, transparent: true, opacity: 0.54 }),
};

scene.add(new THREE.AmbientLight(home ? 0x9baeea : 0xb4c9b6, 1.9));
const keyLight = new THREE.DirectionalLight(home ? 0xd9e5ff : 0xf0f1dc, 3.3);
keyLight.position.set(-4, 8, 10);
scene.add(keyLight);
const travelLight = new THREE.PointLight(home ? 0x818cf8 : 0xe77a54, 65, 28, 2);
travelLight.position.set(6, 3, 8);
scene.add(travelLight);

function sphere(parent, radius, material, x, y, z, detail = 16) {
  const object = new THREE.Mesh(new THREE.SphereGeometry(radius, detail, Math.max(8, detail / 2)), material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function ring(parent, radius, tube, material, rotation = [0, 0, 0], arc = Math.PI * 2) {
  const object = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 120, arc), material);
  object.rotation.set(...rotation);
  parent.add(object);
  return object;
}
function path(parent, points, material = materials.accent, radius = 0.018) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const object = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius, 5, false), material);
  parent.add(object);
  return object;
}
function slab(parent, x, y, z, w, h, material = materials.darkSide, tilt = 0) {
  const object = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.065), material);
  object.position.set(x, y, z);
  object.rotation.y = tilt;
  parent.add(object);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry), materials.wire);
  object.add(outline);
  return object;
}
function frame(parent, w, h, z, color = materials.wire) {
  const p = [[-w / 2, -h / 2, z], [w / 2, -h / 2, z], [w / 2, h / 2, z], [-w / 2, h / 2, z], [-w / 2, -h / 2, z]];
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.map(v => new THREE.Vector3(...v))), color);
  parent.add(line);
  return line;
}

const rotators = [];

// 01 — a single connected system.
function buildOrbit(g) {
  const core = new THREE.Group();
  g.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.05, 2), new THREE.MeshStandardMaterial({ color: 0x40584b, wireframe: true, transparent: true, opacity: 0.65, metalness: 0.5, roughness: 0.4 }));
  core.add(shell);
  sphere(core, 0.63, materials.accent, 0, 0, 0, 32);
  ring(core, 3.15, 0.023, materials.ivory, [0.3, 0.6, 0]);
  ring(core, 3.55, 0.017, materials.accent, [1.18, -0.3, 0.4], Math.PI * 1.75);
  ring(core, 2.55, 0.015, materials.muted, [-0.9, 0.75, 0]);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10;
    sphere(core, i % 3 === 0 ? 0.115 : 0.065, i % 3 === 0 ? materials.accent : materials.ivory, Math.cos(a) * 3.55, Math.sin(a) * 2.6, Math.sin(a * 2) * 1.2);
  }
  frame(g, 8.7, 8.7, -2.2);
  rotators.push({ object: core, speed: 0.00045 });
}

// 02 — production retrieval, vision and telemetry.
function buildRetrieval(g) {
  const hub = new THREE.Group();
  g.add(hub);
  ring(hub, 2.25, 0.075, materials.ivory, [0.18, 0.15, 0]);
  ring(hub, 1.55, 0.04, materials.accent, [0.65, 0.55, 0]);
  sphere(hub, 0.77, materials.dark, 0, 0, 0, 32);
  sphere(hub, 0.2, materials.accent, 0, 0, 0.76);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI * 2 / 6;
    const x = Math.cos(a) * 3.6, y = Math.sin(a) * 2.9;
    slab(g, x, y, -0.2 - (i % 2) * 0.55, 1.1, 1.55, i % 2 ? materials.muted : materials.darkSide, a * 0.12);
    path(g, [[x * 0.65, y * 0.65, -0.3], [x * 0.3, y * 0.3, 0.9], [0, 0, 0.7]], materials.accent, 0.014);
  }
  rotators.push({ object: hub, speed: -0.00035 });
}

// 03 — pages, visual search and fused evidence.
function buildEvidence(g) {
  for (let i = 0; i < 5; i++) {
    const panel = slab(g, -2.25 + i * 0.24, 0.6 - i * 0.18, -1.2 + i * 0.53, 2.4, 3.15, i === 4 ? materials.ivory : materials.darkSide, -0.18);
    for (let j = 0; j < 4; j++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.45 - (j % 2) * 0.35, 0.025, 0.02), i === 4 ? materials.dark : materials.muted);
      line.position.set(-0.25, 0.75 - j * 0.42, 0.046);
      panel.add(line);
    }
  }
  const search = new THREE.Group();
  search.position.set(2.2, -0.2, 0.4);
  g.add(search);
  search.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.65, 2), new THREE.MeshStandardMaterial({ color: 0x72937b, wireframe: true, transparent: true, opacity: 0.72 })));
  ring(search, 2.45, 0.027, materials.accent, [0.7, -0.25, 0.2]);
  ring(search, 2.9, 0.017, materials.ivory, [1.3, 0.2, 0]);
  sphere(search, 0.4, materials.accent, 0, 0, 0);
  path(g, [[-0.7, 0.7, 1.7], [0.4, 1.9, 2], [1.6, 0.6, 1.4]], materials.accent, 0.025);
  frame(g, 9, 7.3, -2.4);
  rotators.push({ object: search, speed: 0.0005 });
}

// 04 — seven agents around a shared orchestration hub.
function buildAgents(g) {
  ring(g, 3.55, 0.025, materials.muted, [0.4, 0.12, 0]);
  ring(g, 2.75, 0.017, materials.accent, [-0.16, 0.4, 0]);
  sphere(g, 0.82, materials.dark, 0, 0, 0, 32);
  sphere(g, 0.34, materials.accent, 0, 0, 0.74, 32);
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 - Math.PI / 2;
    const x = Math.cos(a) * 3.45, y = Math.sin(a) * 3.1;
    const agent = sphere(g, 0.33, i % 2 ? materials.ivory : materials.accent, x, y, Math.sin(a * 2) * 0.45, 24);
    ring(agent, 0.56, 0.035, materials.dark, [Math.PI / 2, 0, 0]);
    path(g, [[x * 0.86, y * 0.86, 0], [x * 0.43, y * 0.43, 0.5], [0, 0, 0.7]], materials.muted, 0.014);
  }
  frame(g, 9, 8, -2.3);
}

// 05 — incoming incidents, routing and recovery.
function buildTriage(g) {
  for (let i = 0; i < 9; i++) {
    const h = 1.1 + ((i * 7) % 5) * 0.55;
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.44, h, 0.54), i === 4 || i === 7 ? materials.accent : materials.muted);
    block.position.set((i - 4) * 0.7, -1.8 + h / 2, i % 2 ? -0.3 : 0.3);
    g.add(block);
  }
  const alert = new THREE.Group();
  alert.position.y = 0.7;
  g.add(alert);
  ring(alert, 2.5, 0.04, materials.accent, [0.4, 0.2, 0], Math.PI * 1.72);
  ring(alert, 3.1, 0.018, materials.ivory, [1.2, 0.1, 0]);
  const poly = new THREE.Mesh(new THREE.OctahedronGeometry(1.15), materials.darkSide);
  alert.add(poly);
  sphere(alert, 0.2, materials.accent, 0, 0, 1.2);
  path(g, [[-4, -2.3, 0], [-2.3, -1.8, 0.7], [0, -2.7, 1], [2.3, -1.4, 0.7], [4, -2.2, 0]], materials.accent, 0.023);
  rotators.push({ object: alert, speed: -0.00048 });
}

// 06 — an open portal rather than a closed endpoint.
function buildPortal(g) {
  for (let i = -1; i <= 1; i++) {
    slab(g, i * 2.25, 0, -i * 0.75, 1.6, 6.5, i === 0 ? materials.ivory : materials.darkSide, i * 0.17);
  }
  const portal = new THREE.Group();
  portal.position.z = 1.2;
  g.add(portal);
  ring(portal, 3.8, 0.04, materials.accent, [0, 0, 0], Math.PI * 1.8);
  ring(portal, 3.3, 0.017, materials.ivory, [0.2, 0.3, 0]);
  sphere(portal, 0.19, materials.accent, 2.8, 2.2, 0);
  rotators.push({ object: portal, speed: 0.00025 });
}

const previewLoader = new THREE.TextureLoader();

function applyTexture(material, url, onLoad) {
  previewLoader.load(url, texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    material.map = texture;
    material.needsUpdate = true;
    onLoad();
  });
}

function previewPanel(parent, url, { x, y, z, width, height, tilt }) {
  const panel = slab(parent, x, y, z, width + 0.18, height + 0.18, materials.darkSide, tilt);
  const material = new THREE.MeshBasicMaterial({ color: 0x182341, toneMapped: false });
  const image = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  image.position.z = 0.04;
  panel.add(image);
  applyTexture(material, url, () => material.color.setHex(0xf1f5ff));
  return panel;
}

let artworkMask;
function atmosphericArtwork(group, artwork, width, opacity) {
  if (!artworkMask) {
    const mask = document.createElement('canvas');
    mask.width = mask.height = 128;
    const context = mask.getContext('2d');
    const gradient = context.createRadialGradient(64, 64, 14, 64, 64, 63);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.45, '#ddd');
    gradient.addColorStop(1, '#000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    artworkMask = new THREE.CanvasTexture(mask);
  }
  const material = new THREE.MeshBasicMaterial({
    color: 0xa5bfff, alphaMap: artworkMask, opacity, transparent: true, depthWrite: false, toneMapped: false,
  });
  const aspectRatio = Number(artwork.getAttribute('width')) / Number(artwork.getAttribute('height'));
  const image = new THREE.Mesh(new THREE.PlaneGeometry(width, width / aspectRatio), material);
  image.position.z = -3.8;
  image.visible = false;
  image.renderOrder = -1;
  group.add(image);
  applyTexture(material, artwork.src, () => { image.visible = true; });
}

function buildSpatialArtifact(group, artwork) {
  group.userData.mobileLift = 0.85;
  atmosphericArtwork(group, artwork, 16, 0.72);

  const artifact = new THREE.Group();
  artifact.rotation.set(0.14, 0.38, -0.23);
  artifact.userData.parallax = 0.45;
  group.add(artifact);

  const glassGeometry = new THREE.OctahedronGeometry(2.35, 1).scale(1, 1.12, 0.81);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xc0d8ff, transmission: 0.92, thickness: 0.48, roughness: 0.11,
    ior: 1.48, clearcoat: 0.85, clearcoatRoughness: 0.14, transparent: true, opacity: 0.86,
  });
  artifact.add(new THREE.Mesh(glassGeometry, glass));
  artifact.add(new THREE.LineSegments(new THREE.EdgesGeometry(glassGeometry), materials.wire));

  const lattice = new THREE.Group();
  const cageGeo = new THREE.IcosahedronGeometry(1.55, 1);
  lattice.add(new THREE.LineSegments(new THREE.EdgesGeometry(cageGeo), materials.wire));
  lattice.userData.parallax = -0.3;
  artifact.add(lattice);

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92), new THREE.MeshStandardMaterial({
    color: 0xe0ecff, emissive: 0x314ea8, emissiveIntensity: 0.85, metalness: 0.55, roughness: 0.22, flatShading: true,
  }));
  core.rotation.set(0.38, -0.18, 0.17);
  artifact.add(core);

  const orbit = new THREE.Group();
  orbit.rotation.set(0.32, 0.28, 0.08);
  orbit.userData.parallax = 0.75;
  group.add(orbit);
  ring(orbit, 3.23, 0.015, materials.muted, [1.04, 0, 0.38], Math.PI * 1.76);
  ring(orbit, 3.45, 0.019, materials.accent, [0.48, 0.24, -0.33], Math.PI * 1.37);
  ring(orbit, 3.85, 0.011, materials.ivory, [-0.62, 0.48, 0.2], Math.PI * 1.15);

  const shard = new THREE.BoxGeometry(0.92, 0.54, 0.045);
  const shardOutline = new THREE.EdgesGeometry(shard);
  const shardMaterial = new THREE.MeshPhysicalMaterial({ color: 0x89aafa, transmission: 0.58, roughness: 0.22, thickness: 0.18 });
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI * 2 / 6 + 0.32;
    const plate = new THREE.Mesh(shard, shardMaterial);
    plate.position.set(3.16 * Math.cos(angle), 2.58 * Math.sin(angle), 0.7 * Math.sin(2 * angle));
    plate.rotation.set(0.42, -angle * 0.24, angle + 0.45);
    plate.userData.basePos = plate.position.clone();
    plate.userData.burstDir = plate.position.clone().normalize().multiplyScalar(0.95);
    plate.add(new THREE.LineSegments(shardOutline, materials.wire));
    orbit.add(plate);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI * 2 / 8;
    const node = sphere(orbit, i % 2 ? 0.07 : 0.11, i % 2 ? materials.ivory : materials.accent, Math.cos(a) * 3.8, Math.sin(a) * 2.9, Math.cos(a * 2) * 0.85, 16);
    node.userData.basePos = node.position.clone();
    node.userData.burstDir = node.position.clone().normalize().multiplyScalar(1.1);
  }

  rotators.push(
    { object: artifact, speed: 0.00038 },
    { object: lattice, speed: 0.00048 },
    { object: core, speed: -0.00062 },
    { object: orbit, speed: -0.00024 },
  );
}

function buildPortfolioImages(group, artwork) {
  group.userData.mobileLift = 1.55;
  const spatial = previewPanel(group, artwork.src, {
    x: 0.28, y: 0.54, z: -0.35, width: 6.15, height: 3.44, tilt: -0.29,
  });
  spatial.rotation.z = 0.08;
  spatial.userData.parallax = 0.35;
  frame(group, 8.5, 7.2, -2.2);

  const editorial = previewPanel(group, new URL('./home/editorial-depth.webp', import.meta.url).href, {
    x: -1.72, y: -0.5, z: 0.94, width: 4.25, height: 2.29, tilt: -0.24,
  });
  editorial.rotation.z = 0.03;
  editorial.userData.parallax = 0.65;

  const world = previewPanel(group, new URL('./home/world-depth.webp', import.meta.url).href, {
    x: 1.84, y: -1.08, z: 1.42, width: 2.5, height: 1.99, tilt: -0.22,
  });
  world.rotation.z = -0.07;
  world.userData.parallax = 0.95;

  const gyro = new THREE.Group();
  gyro.position.set(-2.65, 1.55, 1.35);
  gyro.userData.parallax = 1.05;
  group.add(gyro);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), new THREE.MeshPhysicalMaterial({
    color: 0xa5b4fc, transmission: 0.72, roughness: 0.16, thickness: 0.3, transparent: true, opacity: 0.9,
  }));
  gem.add(new THREE.LineSegments(new THREE.EdgesGeometry(gem.geometry), materials.wire));
  gyro.add(gem);
  ring(gyro, 1.15, 0.018, materials.accent, [0.85, 0.35, 0.2], Math.PI * 1.65);
  ring(gyro, 1.42, 0.012, materials.ivory, [-0.55, 0.7, 0]);

  path(group, [[-2.65, 1.55, 1.35], [-1.2, 0.9, 1.5], [0.28, 0.54, 0.1]], materials.accent, 0.016);
  path(group, [[-1.72, -0.5, 1.05], [0.1, -1.2, 1.6], [1.84, -1.08, 1.5]], materials.muted, 0.014);

  const orbA = sphere(group, 0.12, materials.ivory, -2.9, 1.7, 1.1);
  orbA.userData.basePos = orbA.position.clone();
  orbA.userData.burstDir = new THREE.Vector3(-0.6, 0.5, 0.4);
  rotators.push({ object: gyro, speed: 0.00055 }, { object: gem, speed: -0.00075 });
}

function buildProjectPreview(group, artwork) {
  group.userData.mobileLift = 2.45;
  frame(group, 8.7, 7.5, -2.1);

  const finances = previewPanel(group, artwork.src, {
    x: 0.15, y: 0.65, z: 0.15, width: 6.5, height: 3.62, tilt: -0.27,
  });
  finances.rotation.z = 0.05;
  finances.userData.parallax = 0.38;

  const preview = previewPanel(group, new URL('./home/cfobuddy-depth.webp', import.meta.url).href, {
    x: 1.85, y: -1.42, z: 1.42, width: 3.45, height: 1.83, tilt: -0.2,
  });
  preview.rotation.z = -0.05;
  preview.userData.parallax = 0.95;

  // Holographic 3D telemetry core & orbital gyro rings
  const holoCore = new THREE.Group();
  holoCore.position.set(-2.35, -1.2, 1.55);
  holoCore.userData.parallax = 1.15;
  group.add(holoCore);

  const outerCage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 1),
    new THREE.MeshStandardMaterial({ color: 0x6366f1, wireframe: true, transparent: true, opacity: 0.48 }),
  );
  holoCore.add(outerCage);

  const innerCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xc7d2fe, emissive: 0x312e81, emissiveIntensity: 0.55,
      transmission: 0.78, roughness: 0.14, thickness: 0.35, transparent: true, opacity: 0.92,
    }),
  );
  innerCrystal.add(new THREE.LineSegments(new THREE.EdgesGeometry(innerCrystal.geometry), materials.wire));
  holoCore.add(innerCrystal);

  const gyroRings = new THREE.Group();
  holoCore.add(gyroRings);
  ring(gyroRings, 1.65, 0.022, materials.accent, [0.72, 0.38, 0.15], Math.PI * 1.72);
  ring(gyroRings, 2.02, 0.014, materials.muted, [-0.52, 0.82, -0.2], Math.PI * 1.45);
  ring(gyroRings, 2.38, 0.011, materials.ivory, [1.18, -0.25, 0.45], Math.PI * 1.25);

  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI * 2 / 6;
    const sat = sphere(
      gyroRings,
      i % 2 ? 0.075 : 0.11,
      i % 2 ? materials.ivory : materials.accent,
      Math.cos(a) * 1.95,
      Math.sin(a) * 1.55,
      Math.sin(a * 2) * 0.55,
      16,
    );
    sat.userData.basePos = sat.position.clone();
    sat.userData.burstDir = sat.position.clone().normalize().multiplyScalar(0.85);
  }

  // 3D animated telemetry signal bars along the side
  const telemetry = new THREE.Group();
  telemetry.position.set(-3.45, 0.95, 0.75);
  telemetry.userData.parallax = 0.68;
  group.add(telemetry);
  for (let i = 0; i < 5; i++) {
    const h = 0.45 + ((i * 3) % 4) * 0.28;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, h, 0.16),
      i % 2 === 0 ? materials.accent : materials.muted,
    );
    bar.position.set(i * 0.28, h / 2, 0);
    bar.userData.pulsePhase = i * 0.85;
    bar.add(new THREE.LineSegments(new THREE.EdgesGeometry(bar.geometry), materials.wire));
    telemetry.add(bar);
  }

  // Energy conduits linking core, bars, and preview panels
  path(group, [[-2.35, -1.2, 1.55], [-1.1, -0.35, 1.15], [0.15, 0.45, 0.25]], materials.accent, 0.017);
  path(group, [[-2.35, -1.2, 1.55], [-0.3, -1.65, 1.85], [1.85, -1.42, 1.5]], materials.muted, 0.015);
  path(group, [[-2.9, 0.95, 0.85], [-1.6, 1.4, 0.65], [0.15, 0.95, 0.2]], materials.ivory, 0.011);

  const halo = ring(group, 3.65, 0.022, materials.accent, [0.38, 0.5, 0.1], Math.PI * 1.85);
  halo.userData.parallax = 0.22;
  const subHalo = ring(group, 3.2, 0.012, materials.muted, [0.25, 0.15, 0.6]);
  subHalo.userData.parallax = 0.18;

  const orb1 = sphere(group, 0.14, materials.accent, 2.75, 2.15, 1.18);
  orb1.userData.basePos = orb1.position.clone();
  orb1.userData.burstDir = new THREE.Vector3(0.55, 0.55, 0.35);

  rotators.push(
    { object: outerCage, speed: 0.00042 },
    { object: innerCrystal, speed: -0.00075 },
    { object: gyroRings, speed: 0.00055 },
  );
}

const sceneBuilders = {
  orbit: buildOrbit,
  retrieval: buildRetrieval,
  evidence: buildEvidence,
  agents: buildAgents,
  triage: buildTriage,
  portal: buildPortal,
  'spatial-artifact': buildSpatialArtifact,
  'portfolio-images': buildPortfolioImages,
  'project-preview': buildProjectPreview,
};
const sceneNames = Object.keys(sceneBuilders);
const groups = chapters.map((chapter, index) => {
  const group = new THREE.Group();
  group.position.z = -index * spacing;
  const build = sceneBuilders[chapter.dataset.worldScene ?? sceneNames[index]];
  if (renderer) build?.(group, chapter.querySelector('.home-artwork'));
  scene.add(group);
  return group;
});

// Dust makes the depth between chapters legible without another foreground layer.
{
  const values = new Float32Array(650 * 3);
  let seed = 37;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < values.length; i += 3) {
    values[i] = (random() - 0.5) * 28;
    values[i + 1] = (random() - 0.5) * 16;
    values[i + 2] = 7 - random() * 145;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(values, 3));
  scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: home ? 0xa4b4fa : 0xb7cabc, size: 0.035, transparent: true, opacity: 0.65, sizeAttenuation: true })));
}

if (home && renderer) {
  const floor = new THREE.GridHelper(100, 50, 0x6366f1, 0x374e9c);
  floor.position.set(0, -4.8, -30);
  floor.material.transparent = true;
  floor.material.opacity = 0.26;
  scene.add(floor);
}

function sizeScene() {
  const width = innerWidth, height = innerHeight;
  const compact = mobile();
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const visibleHalfWidth = cameraDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  groups.forEach(group => {
    group.scale.setScalar(compact ? 0.55 : home ? Math.min(1, camera.aspect / 1.4) : 1);
    group.position.x = compact ? 0.8 : home ? 1.8 + Math.min(5, visibleHalfWidth * 0.35) : 4.2;
    group.position.y = compact ? 3.5 + (group.userData.mobileLift ?? 0) : 0;
  });
  renderer?.setPixelRatio(Math.min(devicePixelRatio || 1, compact ? 1.45 : 1.7));
  renderer?.setSize(width, height, false);
}
sizeScene();
addEventListener('resize', sizeScene, { passive: true });

function chapterIndexAt(position) {
  const next = chapters.findIndex(chapter => chapter.offsetTop > position);
  return next === -1 ? chapters.length - 1 : Math.max(0, next - 1);
}

let activeChapter = -1;
function updateActiveChapter() {
  const index = chapterIndexAt(scrollY + innerHeight / 2);
  if (index === activeChapter) return;
  activeChapter = index;
  if (counter) {
    counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
  }
  chapterLinks.forEach(link => {
    const active = link.hash === `#${chapters[index].id}`;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (reducedMotion) camera.position.z = cameraDistance - index * spacing;
}
addEventListener('scroll', updateActiveChapter, { passive: true });
addEventListener('resize', updateActiveChapter, { passive: true });
updateActiveChapter();

function updateScroll(progress, position) {
  if (!reducedMotion) {
    position = Math.max(0, position);
    const index = chapterIndexAt(position);
    const next = chapters[index + 1];
    const start = chapters[index].offsetTop;
    const phase = next ? (position - start) / (next.offsetTop - start) : 0;
    camera.position.z = cameraDistance - (index + phase) * spacing;
  }
  progressBar.style.width = `${Math.max(0, Math.min(1, progress)) * 100}%`;
}

if (window.gsap && window.ScrollTrigger && !reducedMotion) {
  gsap.registerPlugin(ScrollTrigger);
  const travel = { progress: 0 };
  gsap.to(travel, {
    progress: 1,
    ease: 'none',
    onUpdate: () => updateScroll(travel.progress, travel.progress * (document.documentElement.scrollHeight - innerHeight)),
    scrollTrigger: {
      trigger: '.world-content',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.1,
    }
  });
} else {
  const updateProgress = () => {
    const range = document.documentElement.scrollHeight - innerHeight;
    updateScroll(range > 0 ? scrollY / range : 0, scrollY);
  };
  addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
}

let pointerX = 0, pointerY = 0;
let smoothPointerX = 0, smoothPointerY = 0;
const ndc = new THREE.Vector2(9, 9);
const raycaster = new THREE.Raycaster();
let hoveredMesh = null;
const activePulses = [];
const rotatorImpulses = new WeakMap();
const interactiveDomSelector = 'a, button, summary, input, textarea, select, .home-project-item, .chapter-nav';
const textGlowSelector = 'h1, h2, h3, h4, p, em, strong, a, button, span, .chapter-kicker, .chapter-copy, .home-card-copy';

const finePointer = matchMedia('(pointer: fine)').matches;
let cursorGlow = null;
let glowTargetX = -999, glowTargetY = -999, glowX = -999, glowY = -999;
if (!reducedMotion && finePointer) {
  cursorGlow = document.createElement('div');
  cursorGlow.className = 'cursor-glow';
  cursorGlow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cursorGlow);
}

const projectItems = [...document.querySelectorAll('.home-project-item')];
const baseAccentHex = home ? 0x6366f1 : 0xe57651;
const projectAccentHexes = [0x6366f1, 0x818cf8, 0x38bdf8, 0x34d399];
let targetAccentColor = new THREE.Color(baseAccentHex);

if (projectItems.length) {
  const syncProjectHover = () => {
    const activeIndex = projectItems.findIndex(item => item.matches(':hover, :focus-within'));
    const active = activeIndex !== -1;
    document.documentElement.classList.toggle('is-project-hovered', active);
    targetAccentColor.setHex(active ? (projectAccentHexes[activeIndex] ?? baseAccentHex) : baseAccentHex);
  };
  projectItems.forEach((item, index) => {
    item.addEventListener('pointerenter', () => {
      syncProjectHover();
      // Give the 3D scene a subtle reactive spin nudge when switching projects
      const activeGroup = groups[Math.max(0, activeChapter)];
      if (activeGroup) {
        for (const r of rotators) {
          let cur = r.object;
          while (cur && cur !== activeGroup) cur = cur.parent;
          if (cur === activeGroup) {
            const dir = r.speed >= 0 ? 1 : -1;
            rotatorImpulses.set(r.object, (rotatorImpulses.get(r.object) || 0) + dir * 0.006);
          }
        }
      }
      targetAccentColor.setHex(projectAccentHexes[index] ?? baseAccentHex);
    });
    item.addEventListener('pointerleave', syncProjectHover);
    item.addEventListener('focusin', syncProjectHover);
    item.addEventListener('focusout', () => requestAnimationFrame(syncProjectHover));

    // Fun interactive 3D tilt + holographic spotlight tracking inside each project card
    const card = item.querySelector('.home-project-card');
    if (card && !reducedMotion && finePointer) {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 5.5;
        const ry = (px - 0.5) * 6.5;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        card.style.setProperty('--vx', `${((px - 0.5) * -10).toFixed(1)}px`);
        card.style.setProperty('--vy', `${((py - 0.5) * -10).toFixed(1)}px`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--vx', '0px');
        card.style.setProperty('--vy', '0px');
      });
    }
  });
}

function isOverInteractiveDom(target) {
  return target instanceof Element && Boolean(target.closest(interactiveDomSelector));
}

function updateTextGlow(target) {
  if (!cursorGlow || !(target instanceof Element)) return;
  const isLink = Boolean(target.closest('a, button, summary'));
  const isText = isLink || Boolean(target.closest(textGlowSelector));
  cursorGlow.classList.toggle('is-text-glow', isText);
  cursorGlow.classList.toggle('is-link-glow', isLink);
}

function spawnPulseRing(parentGroup, localPoint, delayScale = 1, maxLife = 0.65) {
  const pulseMaterial = new THREE.MeshBasicMaterial({
    color: home ? 0xa5b4fc : 0xed7957,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.24 * delayScale, 0.34 * delayScale, 48), pulseMaterial);
  pulseRing.position.copy(localPoint);
  pulseRing.lookAt(camera.position);
  parentGroup.add(pulseRing);
  activePulses.push({ mesh: pulseRing, material: pulseMaterial, parent: parentGroup, life: 0, maxLife });
}

function triggerElementInteraction(hit) {
  const chapterIdx = Math.max(0, activeChapter);
  const activeGroup = groups[chapterIdx];
  if (!activeGroup) return;

  const localPoint = hit
    ? activeGroup.worldToLocal(hit.point.clone())
    : new THREE.Vector3(0, 0, 0.5);
  spawnPulseRing(activeGroup, localPoint, 1, 0.68);
  spawnPulseRing(activeGroup, localPoint, 1.45, 0.88);

  // Spin impulse on rotators belonging to the active chapter
  for (const item of rotators) {
    let cur = item.object;
    while (cur && cur !== activeGroup) cur = cur.parent;
    if (cur === activeGroup) {
      const sign = item.speed >= 0 ? 1 : -1;
      rotatorImpulses.set(item.object, (rotatorImpulses.get(item.object) || 0) + sign * 0.018);
    }
  }

  // Spring pop + radial burst on shards/satellites inside the active chapter
  activeGroup.userData.burst = 1;
  const targetObj = hit?.object || activeGroup;
  if (!targetObj.userData.baseScale) targetObj.userData.baseScale = targetObj.scale.clone();
  targetObj.userData.pop = 1;

  // Brief emissive energy flash on shared accent material
  materials.accent.emissiveIntensity = 1.85;
  travelLight.intensity = 150;
}

addEventListener('pointermove', event => {
  if (cursorGlow) {
    glowTargetX = event.clientX;
    glowTargetY = event.clientY;
    cursorGlow.classList.add('is-visible');
    updateTextGlow(event.target);
  }
  if (reducedMotion || mobile()) return;
  pointerX = (event.clientX / innerWidth - 0.5) * 0.9;
  pointerY = (event.clientY / innerHeight - 0.5) * 0.55;
  if (isOverInteractiveDom(event.target)) {
    ndc.set(9, 9);
  } else {
    ndc.x = (event.clientX / innerWidth) * 2 - 1;
    ndc.y = -(event.clientY / innerHeight) * 2 + 1;
  }
}, { passive: true });

document.addEventListener('pointerleave', () => {
  cursorGlow?.classList.remove('is-visible', 'is-text-glow', 'is-link-glow');
  ndc.set(9, 9);
});

addEventListener('click', event => {
  if (!renderer || reducedMotion || mobile()) return;
  if (isOverInteractiveDom(event.target) || getSelection()?.toString()) return;
  const activeGroup = groups[Math.max(0, activeChapter)];
  if (!activeGroup) return;
  const clickNdc = new THREE.Vector2(
    (event.clientX / innerWidth) * 2 - 1,
    -(event.clientY / innerHeight) * 2 + 1,
  );
  raycaster.setFromCamera(clickNdc, camera);
  const hits = raycaster.intersectObjects(activeGroup.children, true);
  if (hits.length) triggerElementInteraction(hits[0]);
});

let lastTime = 0;
function render(time = 0) {
  requestAnimationFrame(render);
  if (document.hidden) return;
  const delta = Math.min(32, time - lastTime || 16);
  const dt = delta / 1000;
  lastTime = time;

  smoothPointerX += (pointerX - smoothPointerX) * Math.min(1, dt * 7);
  smoothPointerY += (pointerY - smoothPointerY) * Math.min(1, dt * 7);

  if (cursorGlow) {
    if (glowX < -500) { glowX = glowTargetX; glowY = glowTargetY; }
    glowX += (glowTargetX - glowX) * Math.min(1, dt * 16);
    glowY += (glowTargetY - glowY) * Math.min(1, dt * 16);
    cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
  }

  if (!reducedMotion) {
    for (const item of rotators) {
      const impulse = rotatorImpulses.get(item.object) || 0;
      item.object.rotation.y += (item.speed + impulse) * delta;
      if (Math.abs(impulse) > 0.00005) {
        rotatorImpulses.set(item.object, impulse * Math.pow(0.06, dt));
      } else if (impulse !== 0) {
        rotatorImpulses.set(item.object, 0);
      }
    }

    const activeGroup = groups[Math.max(0, activeChapter)];
    if (activeGroup && !mobile()) {
      activeGroup.rotation.y += (smoothPointerX * 0.42 - activeGroup.rotation.y) * Math.min(1, dt * 5);
      activeGroup.rotation.x += (-smoothPointerY * 0.32 - activeGroup.rotation.x) * Math.min(1, dt * 5);

      // Raycast hover detection
      if (ndc.x <= 1) {
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(activeGroup.children, true);
        const hitMesh = hits[0]?.object ?? null;
        if (hitMesh !== hoveredMesh) {
          hoveredMesh = hitMesh;
          document.body.classList.toggle('is-world-hover', Boolean(hoveredMesh));
        }
      } else if (hoveredMesh) {
        hoveredMesh = null;
        document.body.classList.remove('is-world-hover');
      }
    }

    // Update spring pops, radial bursts, telemetry pulses, and depth parallax
    if (activeGroup) {
      activeGroup.userData.burst = (activeGroup.userData.burst || 0) * Math.pow(0.03, dt);
      const burstAmt = activeGroup.userData.burst;

      activeGroup.traverse(obj => {
        if (obj.userData.parallax) {
          if (!obj.userData.baseOffset) obj.userData.baseOffset = obj.position.clone();
          const px = smoothPointerX * obj.userData.parallax * 0.65;
          const py = -smoothPointerY * obj.userData.parallax * 0.5;
          obj.position.x = obj.userData.baseOffset.x + px;
          obj.position.y = obj.userData.baseOffset.y + py;
        }
        if (obj.userData.burstDir && obj.userData.basePos && burstAmt > 0.001) {
          obj.position.copy(obj.userData.basePos).addScaledVector(obj.userData.burstDir, burstAmt);
        } else if (obj.userData.basePos && !obj.userData.parallax) {
          obj.position.lerp(obj.userData.basePos, Math.min(1, dt * 8));
        }
        if (obj.userData.pulsePhase !== undefined) {
          const wave = 0.72 + 0.35 * Math.sin(time * 0.0032 + obj.userData.pulsePhase);
          obj.scale.y = wave;
        }

        const isHovered = obj === hoveredMesh;
        if (obj.userData.pop > 0.001 || isHovered) {
          if (!obj.userData.baseScale) obj.userData.baseScale = obj.scale.clone();
          obj.userData.pop = (obj.userData.pop || 0) * Math.pow(0.015, dt);
          const boost = 1 + obj.userData.pop * 0.22 + (isHovered ? 0.08 : 0);
          obj.scale.copy(obj.userData.baseScale).multiplyScalar(boost);
        } else if (obj.userData.baseScale && obj.userData.pulsePhase === undefined) {
          obj.scale.lerp(obj.userData.baseScale, Math.min(1, dt * 10));
        }
      });
    }

    materials.accent.color.lerp(targetAccentColor, Math.min(1, dt * 6));
    travelLight.color.lerp(targetAccentColor, Math.min(1, dt * 6));

    for (let i = activePulses.length - 1; i >= 0; i--) {
      const p = activePulses[i];
      p.life += dt;
      const t = p.life / p.maxLife;
      if (t >= 1) {
        p.parent.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.material.dispose();
        activePulses.splice(i, 1);
      } else {
        const s = 1 + t * 5.2;
        p.mesh.scale.setScalar(s);
        p.material.opacity = (1 - t) * 0.85;
      }
    }

    materials.accent.emissiveIntensity += (0.7 - materials.accent.emissiveIntensity) * Math.min(1, dt * 5);
    const targetLightIntensity = hoveredMesh ? 102 : 65;
    travelLight.intensity += (targetLightIntensity - travelLight.intensity) * Math.min(1, dt * 7);
  }

  const targetX = mobile() ? 0.5 : 1.6 + smoothPointerX;
  const targetY = mobile() ? 1.75 : smoothPointerY;
  camera.lookAt(targetX, targetY, camera.position.z - 16);
  travelLight.position.x = (mobile() ? 0 : 3.5) + smoothPointerX * 7;
  travelLight.position.y = (mobile() ? 2 : 1.5) - smoothPointerY * 5;
  travelLight.position.z = camera.position.z - 10;
  renderer.render(scene, camera);
}
if (renderer) requestAnimationFrame(render);
