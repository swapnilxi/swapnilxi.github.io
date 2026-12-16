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

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (error) {
  canvas.style.display = 'none';
  document.documentElement.classList.add('no-webgl');
}

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(home ? 0x020617 : 0x08100e, home ? 0.026 : 0.018);
const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 180);
camera.position.set(0, 0, 18);

const materials = {
  dark: new THREE.MeshStandardMaterial({ color: home ? 0x111c3d : 0x1a2b23, metalness: 0.45, roughness: 0.52 }),
  darkSide: new THREE.MeshStandardMaterial({ color: home ? 0x1a2851 : 0x263b30, metalness: 0.55, roughness: 0.48, side: THREE.DoubleSide }),
  ivory: new THREE.MeshStandardMaterial({ color: home ? 0xcbd5ff : 0xd7e1d1, metalness: 0.54, roughness: 0.3 }),
  accent: new THREE.MeshStandardMaterial({
    color: home ? 0x6366f1 : 0xe57651,
    emissive: home ? 0x3138a3 : 0x562016,
    emissiveIntensity: 0.7,
    metalness: 0.42,
    roughness: 0.34,
  }),
  muted: new THREE.MeshStandardMaterial({ color: home ? 0x5271a1 : 0x72937b, metalness: 0.56, roughness: 0.4 }),
  wire: new THREE.LineBasicMaterial({ color: home ? 0x778acb : 0x9ab09d, transparent: true, opacity: 0.54 }),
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
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.05, 2), new THREE.MeshStandardMaterial({ color: home ? 0x6575d0 : 0x40584b, wireframe: true, transparent: true, opacity: 0.65, metalness: 0.5, roughness: 0.4 }));
  core.add(shell);
  if (home) {
    const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.96), new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x126187,
      flatShading: true,
      metalness: 0.26,
      roughness: 0.35,
    }));
    nucleus.rotation.set(0.22, 0.15, 0.28);
    core.add(nucleus);
    const hull = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.8, 1)), materials.wire);
    hull.rotation.set(0.3, 0.2, 0.4);
    core.add(hull);
  } else {
    sphere(core, 0.63, materials.accent, 0, 0, 0, 32);
  }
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

function previewPanel(parent, filename, { x, y, z, width, height, tilt }) {
  const panel = slab(parent, x, y, z, width + 0.18, height + 0.18, materials.darkSide, tilt);
  const material = new THREE.MeshBasicMaterial({ color: 0x1b2450, toneMapped: false });
  const image = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  image.position.z = 0.04;
  panel.add(image);
  previewLoader.load(new URL(`./home/${filename}`, import.meta.url).href, texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    material.color.setHex(0xe5eaff);
    material.map = texture;
    material.needsUpdate = true;
  });
  return panel;
}

function buildPortfolioImages(group) {
  group.userData.mobileLift = 0.45;
  frame(group, 8.5, 7.2, -2.2);
  const editorial = previewPanel(group, 'editorial-depth.webp', {
    x: -0.65, y: 0.43, z: 0.25, width: 5.5, height: 2.96, tilt: -0.24,
  });
  editorial.rotation.z = 0.06;
  const world = previewPanel(group, 'world-depth.webp', {
    x: 1.75, y: -0.8, z: 1.25, width: 3.3, height: 2.63, tilt: -0.22,
  });
  world.rotation.z = -0.07;
  ring(group, 3.4, 0.017, materials.accent, [1.04, 0.12, 0.4], Math.PI * 1.7);
  sphere(group, 0.11, materials.ivory, -2.9, 1.7, 1.1);
}

function buildProjectPreview(group) {
  group.userData.mobileLift = 1.4;
  frame(group, 8.7, 7.5, -2.1);
  ring(group, 3.5, 0.03, materials.accent, [0.38, 0.5, 0.1], Math.PI * 1.85);
  ring(group, 3.15, 0.014, materials.muted, [0.25, 0.15, 0.6]);
  const backing = slab(group, 0.5, 0.5, -0.72, 6.05, 3.25, materials.darkSide, -0.27);
  backing.rotation.z = 0.08;
  const preview = previewPanel(group, 'cfobuddy-depth.webp', {
    x: -0.15, y: -0.05, z: 0.75, width: 6, height: 3.18, tilt: -0.24,
  });
  preview.rotation.z = 0.08;
  sphere(group, 0.14, materials.accent, 2.7, 2.13, 1.18);
  sphere(group, 0.1, materials.ivory, -2.74, -1.94, 0.8);
}

const sceneBuilders = {
  orbit: buildOrbit,
  retrieval: buildRetrieval,
  evidence: buildEvidence,
  agents: buildAgents,
  triage: buildTriage,
  portal: buildPortal,
  'portfolio-images': buildPortfolioImages,
  'project-preview': buildProjectPreview,
};
const sceneNames = Object.keys(sceneBuilders);
const groups = chapters.map((chapter, index) => {
  const group = new THREE.Group();
  group.position.z = -index * spacing;
  const build = sceneBuilders[chapter.dataset.worldScene ?? sceneNames[index]];
  if (renderer) build?.(group);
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
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  groups.forEach(group => {
    group.scale.setScalar(mobile() ? 0.55 : 1);
    group.position.x = mobile() ? 0.8 : (home ? 4.5 : 4.2);
    group.position.y = mobile() ? 3.5 + (group.userData.mobileLift ?? 0) : 0;
  });
  renderer?.setPixelRatio(Math.min(devicePixelRatio || 1, mobile() ? 1.45 : 1.7));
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
  if (reducedMotion) camera.position.z = 18 - index * spacing;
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
    camera.position.z = 18 - (index + phase) * spacing;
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
addEventListener('pointermove', event => {
  if (reducedMotion || mobile()) return;
  pointerX = (event.clientX / innerWidth - 0.5) * 0.45;
  pointerY = (event.clientY / innerHeight - 0.5) * 0.28;
}, { passive: true });

let lastTime = 0;
function render(time = 0) {
  requestAnimationFrame(render);
  if (document.hidden) return;
  const delta = Math.min(32, time - lastTime || 16);
  lastTime = time;
  if (!reducedMotion) {
    for (const item of rotators) item.object.rotation.y += item.speed * delta;
  }
  const targetX = mobile() ? 0.5 : 1.6 + pointerX;
  const targetY = mobile() ? 1.75 : pointerY;
  camera.lookAt(targetX, targetY, camera.position.z - 16);
  travelLight.position.z = camera.position.z - 10;
  renderer.render(scene, camera);
}
if (renderer) requestAnimationFrame(render);
