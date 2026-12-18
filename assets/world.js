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
const glowFrames = [];
function frame(parent, w, h, z) {
  const hw = w / 2, hh = h / 2;
  const edgeColor = home ? 0x64748b : 0x72937b;
  const makeEdge = (a, b) => {
    const mat = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.16 });
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), mat);
    parent.add(line);
    return { line, mat };
  };
  const top = makeEdge([-hw, hh, z], [hw, hh, z]);
  const right = makeEdge([hw, hh, z], [hw, -hh, z]);
  const bottom = makeEdge([hw, -hh, z], [-hw, -hh, z]);
  const left = makeEdge([-hw, -hh, z], [-hw, hh, z]);
  glowFrames.push({ parent, top, right, bottom, left, baseColor: new THREE.Color(edgeColor), hotColor: new THREE.Color(home ? 0x93c5fd : 0xed7957) });
  return top.line;
}

const rotators = [];
const ships = [];
const orbitalShells = [];
let thrusterTexture;

function getThrusterTexture() {
  if (thrusterTexture) return thrusterTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(224, 242, 254, 1)');
  grad.addColorStop(0.28, 'rgba(56, 189, 248, 0.72)');
  grad.addColorStop(0.65, 'rgba(129, 140, 248, 0.22)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  thrusterTexture = new THREE.CanvasTexture(c);
  return thrusterTexture;
}

function addGlowingSpaceship(parent, { rx = 4.15, ry = 1.85, rz = 2.65, speed = 0.34, phase = 0.9, scale = 0.85 } = {}) {
  const ship = new THREE.Group();
  ship.scale.setScalar(scale);
  ship.position.set(Math.cos(phase) * rx, Math.sin(phase * 1.1 + 0.4) * ry, Math.sin(phase) * rz);
  parent.add(ship);

  const glowColor = home ? 0x38bdf8 : 0xed7957;
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: glowColor,
    emissiveIntensity: 0.48,
    metalness: 0.5,
    roughness: 0.26,
    flatShading: true,
    transparent: true,
    opacity: 0.94,
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: home ? 0x7dd3fc : 0xfdba74,
    transparent: true,
    opacity: 0.74,
  });

  // Tapered dart fuselage pointing +Z
  const hullGeo = new THREE.ConeGeometry(0.11, 0.56, 6);
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.add(new THREE.LineSegments(new THREE.EdgesGeometry(hullGeo), edgeMat));
  ship.add(hull);

  // Swept delta wings
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0.14, -0.36, -0.02, -0.22, 0, 0, -0.18,
    0, 0, 0.14, 0, 0, -0.18, 0.36, -0.02, -0.22,
  ]), 3));
  wingGeo.computeVertexNormals();
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: glowColor,
    emissiveIntensity: 0.36,
    metalness: 0.48,
    roughness: 0.32,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  const wings = new THREE.Mesh(wingGeo, wingMat);
  wings.add(new THREE.LineSegments(new THREE.EdgesGeometry(wingGeo), edgeMat));
  ship.add(wings);

  // Glowing cockpit node
  const canopy = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.06, 0),
    new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.85 }),
  );
  canopy.position.set(0, 0.055, 0.05);
  canopy.scale.set(0.85, 0.65, 1.5);
  ship.add(canopy);

  // Subtle thruster core + additive halo
  const thruster = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 }),
  );
  thruster.position.set(0, 0, -0.28);
  ship.add(thruster);

  const engineGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getThrusterTexture(),
      color: glowColor,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  engineGlow.position.set(0, 0, -0.34);
  engineGlow.scale.set(0.68, 0.68, 1);
  ship.add(engineGlow);

  // Subtle ignited ion thruster plume (outer cyan/terracotta + inner white-blue core)
  const outerPlumeGeo = new THREE.ConeGeometry(0.082, 0.62, 12);
  outerPlumeGeo.rotateX(-Math.PI / 2);
  outerPlumeGeo.translate(0, 0, -0.58);
  const plume = new THREE.Mesh(
    outerPlumeGeo,
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ship.add(plume);

  const innerPlumeGeo = new THREE.ConeGeometry(0.04, 0.34, 10);
  innerPlumeGeo.rotateX(-Math.PI / 2);
  innerPlumeGeo.translate(0, 0, -0.44);
  const innerPlume = new THREE.Mesh(
    innerPlumeGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ship.add(innerPlume);

  // Soft ambient hull glow around the craft
  const hullAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getThrusterTexture(),
      color: home ? 0x818cf8 : 0xed7957,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  hullAura.position.set(0, 0, -0.04);
  hullAura.scale.set(1.45, 1.45, 1);
  ship.add(hullAura);

  ships.push({ ship, parent, rx, ry, rz, speed, phase, boost: 0, engineGlow, plume, innerPlume });
  return ship;
}

const shellOpeningGLSL = /* glsl */ `
  uniform float opening, time;
  uniform vec2 cursor;

  float shellHash(float cell) {
    return fract(sin(cell * 91.3458) * 47453.5453);
  }

  float shellNoise(vec2 point) {
    vec2 cell = floor(point);
    vec2 blend = smoothstep(0.0, 1.0, fract(point));
    float index = cell.x + cell.y * 57.0;
    float lower = mix(shellHash(index), shellHash(index + 1.0), blend.x);
    float upper = mix(shellHash(index + 57.0), shellHash(index + 58.0), blend.x);
    return mix(lower, upper, blend.y);
  }

  float shellPeeling() {
    return 4.0 * opening * (1.0 - opening);
  }

  float shellCenter(float latitude) {
    return 0.12 * sin(latitude * 2.5) + cursor.x * opening * 0.25;
  }

  float shellSeam(float latitude, float sideSign) {
    float seam = 0.018 + opening * (0.68 + 0.09 * cos(latitude * 2.0));
    if (opening < 0.002) return seam;
    float swell = shellNoise(vec2(latitude * 5.5 + sideSign * 7.0, time * 0.85)) - 0.5;
    float ripple = shellNoise(vec2(latitude * 13.0 - time * 1.4, time * 0.53 + sideSign * 7.0)) - 0.5;
    return seam + cos(latitude) * (opening + shellPeeling() * 0.60) * (swell * 0.15 + ripple * 0.065);
  }

  float shellDistanceFade(float depth) {
    return 1.0 - smoothstep(25.0, 45.0, depth);
  }
`;

function addShellWireframe(surface, uniforms, radius, detail, color, opacity, rotation) {
  const geodesic = new THREE.IcosahedronGeometry(radius, detail);
  geodesic.rotateX(rotation[0]);
  geodesic.rotateY(rotation[1]);
  const geometry = new THREE.WireframeGeometry(geodesic);
  geodesic.dispose();
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 1.04);

  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, wireColor: { value: new THREE.Color(color) }, wireOpacity: { value: opacity } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float opening;
      varying vec3 shellPoint;
      varying float viewDepth;

      void main() {
        shellPoint = position;
        vec4 inView = modelViewMatrix * vec4(position * (1.0 + opening * 0.025), 1.0);
        viewDepth = -inView.z;
        gl_Position = projectionMatrix * inView;
      }
    `,
    fragmentShader: /* glsl */ `
      ${shellOpeningGLSL}
      uniform vec3 wireColor;
      uniform float wireOpacity;
      varying vec3 shellPoint;
      varying float viewDepth;

      void main() {
        vec3 direction = normalize(shellPoint);
        float latitude = asin(clamp(direction.y, -1.0, 1.0));
        float longitude = atan(direction.x, direction.z) - shellCenter(latitude);
        float sideSign = longitude < 0.0 ? -1.0 : 1.0;
        float distanceToEdge = abs(longitude) - shellSeam(latitude, sideSign);
        float openingMask = smoothstep(-0.07, 0.12, distanceToEdge);
        float front = smoothstep(-0.45, 0.72, direction.z);
        float opacity = wireOpacity * mix(0.43, 1.0, front) * mix(1.0, openingMask, opening);
        opacity *= mix(1.0, mix(0.62, 0.92, front), opening) * shellDistanceFade(viewDepth);
        gl_FragColor = vec4(wireColor, opacity);
        #include <colorspace_fragment>
      }
    `,
  });
  surface.add(new THREE.LineSegments(geometry, material));
}

function buildShell(group) {
  const radius = 2.68;
  const surface = new THREE.Group();
  const uniforms = {
    radius: { value: radius },
    opening: { value: 0 },
    cursor: { value: new THREE.Vector2() },
    time: { value: 0 },
    shellColor: { value: new THREE.Color(home ? 0xc4dbf8 : 0xd5e9dc) },
    edgeColor: { value: new THREE.Color(home ? 0x8ee4ff : 0xffc6a8) },
  };
  group.add(surface);

  // Both panels use the same spherical surface, with their inner edges peeling apart.
  const geometry = new THREE.PlaneGeometry(1, 1, 32, 48);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 1.06);
  for (const side of [-1, 1]) {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, sideSign: { value: side } },
      transparent: true,
      depthWrite: false,
      side: side === 1 ? THREE.FrontSide : THREE.BackSide,
      vertexShader: /* glsl */ `
        ${shellOpeningGLSL}
        uniform float radius, sideSign;
        varying vec2 panelUV;
        varying vec3 viewNormal, viewPosition;

        void main() {
          panelUV = vec2(mix(-0.26, 1.0, uv.x), uv.y);
          float latitude = (uv.y - 0.5) * 3.14159265;
          float profile = cos(latitude);
          float center = shellCenter(latitude);
          float seam = shellSeam(latitude, sideSign);
          float longitude = center + sideSign * mix(seam, 1.78, panelUV.x);
          vec3 direction = vec3(sin(longitude) * profile, sin(latitude), cos(longitude) * profile);
          vec3 point = direction * radius * (1.0 + opening * 0.035 * profile);

          vec4 inView = modelViewMatrix * vec4(point, 1.0);
          viewPosition = inView.xyz;
          viewNormal = normalMatrix * direction;
          gl_Position = projectionMatrix * inView;
        }
      `,
      fragmentShader: /* glsl */ `
        ${shellOpeningGLSL}
        uniform float sideSign;
        uniform vec3 shellColor, edgeColor;
        varying vec2 panelUV;
        varying vec3 viewNormal, viewPosition;

        void main() {
          vec3 normal = normalize(viewNormal);
          float rim = 1.0 - abs(dot(normal, normalize(-viewPosition)));
          float light = clamp(dot(normal, normalize(vec3(-0.5, 0.8, 0.6))), 0.0, 1.0);
          float poles = smoothstep(0.0, 0.10, panelUV.y) * smoothstep(0.0, 0.10, 1.0 - panelUV.y);

          float offset = (panelUV.y - 0.5 - cursor.y * 0.34) / 0.20;
          float spot = exp(-offset * offset);
          float proximity = 0.86 + sideSign * cursor.x * 0.14;
          float highlight = opening * (0.34 + 0.66 * spot) * proximity * poles;

          float coverage = smoothstep(0.0, 0.008, panelUV.x);
          float cloud = 0.0;
          float lip = 0.0;
          float mist = 0.0;
          // The feather widens as the shell moves and drifts along the exposed edge.
          if (opening > 0.002 && panelUV.x < 0.37) {
            float peeling = shellPeeling();
            vec2 flow = vec2(panelUV.x * 24.0, panelUV.y * 23.0 + sideSign * 8.0);
            float billow = shellNoise(flow + vec2(time * 1.3, time * 0.7));
            float wisps = shellNoise(flow * vec2(0.76, 2.8) + vec2(time * 1.8, -time * 0.6));
            cloud = mix(billow, wisps, 0.32);
            float edge = panelUV.x + (cloud - 0.5) * (opening * 0.064 + peeling * 0.064);
            float feather = (0.015 + opening * 0.023 + peeling * 0.031) * (0.70 + cloud * 0.60);
            float distanceToEdge = abs(edge);
            lip = exp(-pow(distanceToEdge / feather, 2.0));
            mist = exp(-distanceToEdge / (0.078 + peeling * 0.047));
            mist *= smoothstep(-0.26, -0.13, panelUV.x) * (0.20 + cloud * 0.80);
            mist *= 1.0 - smoothstep(0.23, 0.37, panelUV.x);
            coverage = mix(coverage, smoothstep(-feather, feather, edge), opening);
          }

          vec3 color = mix(shellColor, vec3(0.96, 0.98, 1.0), light * 0.62);
          color = mix(color, edgeColor, highlight * mist * 0.82);
          color = mix(color, vec3(0.94, 0.98, 1.0), highlight * (lip * 0.73 + mist * 0.27));
          float surfaceAlpha = 0.017 + 0.038 * light + 0.13 * pow(rim, 1.7);
          float opacity = surfaceAlpha * coverage * (1.0 - opening * 0.18);
          opacity += highlight * (lip * (0.39 + cloud * 0.29) + mist * 0.55);
          opacity *= shellDistanceFade(-viewPosition.z);
          gl_FragColor = vec4(color, min(1.0, opacity));
          #include <colorspace_fragment>
        }
      `,
    });
    surface.add(new THREE.Mesh(geometry, material));
  }
  addShellWireframe(surface, uniforms, 2.95, 2, home ? 0x96a9f7 : 0xa5baad, 0.31, [0.24, 0.46]);
  addShellWireframe(surface, uniforms, 1.93, 2, home ? 0xa6d8f6 : 0xc1d7c7, 0.32, [-0.27, -0.3]);

  // A stationary hit area holds hover while the panels move out from under the pointer.
  const target = new THREE.Mesh(new THREE.SphereGeometry(3.05, 32, 20), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(target);
  return { surface, uniforms, target, radius };
}

// 01 — a single connected system.
function buildOrbit(group) {
  const shell = buildShell(group);
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.02, 0),
    new THREE.MeshStandardMaterial({
      color: home ? 0x22d3ee : 0xe57651,
      emissive: home ? 0x0e7490 : 0x562016,
      emissiveIntensity: 0.58,
      metalness: 0.35,
      roughness: 0.28,
      flatShading: true,
    }),
  );
  core.rotation.set(0.38, -0.18, 0.17);
  group.add(core);

  const orbit = new THREE.Group();
  orbit.userData.parallax = 0.27;
  group.add(orbit);
  const orbitMaterial = (color, opacity) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false });
  const primary = ring(orbit, 3.64, 0.015, orbitMaterial(home ? 0x596dff : 0xec9275, 0.82), [1.36, 0, 0.13, 'ZYX']);
  const secondary = ring(orbit, 3.74, 0.018, orbitMaterial(home ? 0xafc9fb : 0xc2d9c8, 0.68), [1.16, 0, 1.39, 'ZYX']);
  const diagonal = ring(orbit, 3.40, 0.012, orbitMaterial(home ? 0x4b98ed : 0x92ae9c, 0.56), [1.20, 0, -0.91, 'ZYX']);
  for (const [track, angle, size, material] of [
    [primary, 0.92, 0.095, materials.accent],
    [primary, 3.28, 0.058, materials.ivory],
    [secondary, 0.22, 0.075, materials.ivory],
    [secondary, 2.64, 0.087, materials.accent],
    [secondary, 3.42, 0.060, materials.ivory],
    [diagonal, 1.96, 0.068, materials.ivory],
    [diagonal, 3.58, 0.057, materials.ivory],
  ]) {
    const radius = track.geometry.parameters.radius;
    sphere(track, size, material, radius * Math.cos(angle), radius * Math.sin(angle), 0);
  }

  const orbital = { ...shell, core };
  group.userData.orbitalShell = orbital;
  orbitalShells.push(orbital);
  addGlowingSpaceship(group, { rx: 3.74, ry: 1.80, rz: 2.10, speed: 0.22, phase: 2.7, scale: 0.63 });
  rotators.push(
    { object: core, speed: -0.00031 },
    { object: orbit, speed: -0.00007 },
  );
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
  frame(g, 8.6, 8.6, -2.6);

  // Receding concentric portal aperture rings creating real depth along Z
  const aperture = new THREE.Group();
  aperture.userData.partRole = 'outer';
  aperture.userData.partScale = 1.16;
  g.add(aperture);

  const ringSpecs = [
    { r: 3.55, tube: 0.022, z: 1.3, mat: materials.accent, rot: [0.06, -0.08, 0], parallax: 0.85 },
    { r: 2.95, tube: 0.016, z: 0.35, mat: materials.ivory, rot: [-0.05, 0.1, 0.2], parallax: 0.62 },
    { r: 2.32, tube: 0.015, z: -0.6, mat: materials.muted, rot: [0.08, -0.05, -0.15], parallax: 0.4 },
    { r: 1.65, tube: 0.013, z: -1.55, mat: materials.accent, rot: [-0.04, 0.06, 0.3], parallax: 0.22 },
  ];
  for (const spec of ringSpecs) {
    const r = ring(aperture, spec.r, spec.tube, spec.mat, spec.rot, Math.PI * 2);
    r.position.z = spec.z;
    r.userData.parallax = spec.parallax;
  }

  // Slender translucent framing fins on the flanks (open gateway, not a wall)
  const finMat = new THREE.MeshStandardMaterial({
    color: home ? 0x101a33 : 0x1a2b23,
    metalness: 0.5,
    roughness: 0.45,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const fin = slab(g, side * 3.85, 0, -0.4, 0.34, 5.1, finMat, side * -0.22);
    fin.userData.parallax = 0.48;
  }

  // Floating beacon crystal at the heart of the open portal
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.82, 0),
    new THREE.MeshStandardMaterial({
      color: home ? 0x22d3ee : 0xe57651,
      emissive: home ? 0x0e7490 : 0x562016,
      emissiveIntensity: 0.62,
      metalness: 0.38,
      roughness: 0.24,
      flatShading: true,
    }),
  );
  beacon.position.z = -0.35;
  beacon.userData.parallax = 0.55;
  beacon.userData.isCore = true;
  g.add(beacon);

  const beaconCage = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.25, 1),
    new THREE.MeshBasicMaterial({ color: home ? 0x818cf8 : 0x9ab09d, wireframe: true, transparent: true, opacity: 0.36 }),
  );
  beaconCage.position.z = -0.35;
  beaconCage.userData.parallax = 0.5;
  beaconCage.userData.partRole = 'outer';
  beaconCage.userData.baseOpacity = 0.36;
  beaconCage.userData.partScale = 1.18;
  g.add(beaconCage);

  // Cardinal orbital nodes on the front aperture ring
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 2 / 4 + Math.PI / 4;
    const node = sphere(
      aperture,
      i % 2 === 0 ? 0.1 : 0.068,
      i % 2 === 0 ? materials.accent : materials.ivory,
      Math.cos(a) * 3.55,
      Math.sin(a) * 3.55,
      1.3,
      16,
    );
    node.userData.basePos = node.position.clone();
    node.userData.burstDir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.25).multiplyScalar(0.65);
  }

  const hitProxy = new THREE.Mesh(new THREE.SphereGeometry(3.75, 12, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hitProxy.userData.hitTarget = true;
  g.add(hitProxy);

  rotators.push(
    { object: beacon, speed: 0.00042 },
    { object: beaconCage, speed: -0.00028 },
    { object: aperture, speed: 0.00014 },
  );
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

function previewPanel(parent, url, { x, y, z, width, height, tilt, opacity = 1, tint = 0xf1f5ff }) {
  const slabMat = opacity < 1
    ? new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.55, transparent: true, opacity: opacity * 0.72, side: THREE.DoubleSide })
    : materials.darkSide;
  const panel = slab(parent, x, y, z, width + 0.18, height + 0.18, slabMat, tilt);
  const material = new THREE.MeshBasicMaterial({
    color: 0x182341,
    toneMapped: false,
    transparent: opacity < 1,
    opacity,
  });
  const image = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  image.position.z = 0.04;
  panel.add(image);
  applyTexture(material, url, () => material.color.setHex(tint));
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

function buildSpatialArtifact(group) {
  group.userData.mobileLift = 0.85;
  frame(group, 8.6, 8.6, -2.4);

  // Balanced, architectural 2-card depth stack framing the orbital shell without colliding with left copy
  const backStack = new THREE.Group();
  group.add(backStack);

  const cardA = previewPanel(backStack, new URL('./home/editorial-depth.webp', import.meta.url).href, {
    x: -1.25, y: 0.78, z: -3.55, width: 4.3, height: 2.4, tilt: 0.16, opacity: 0.42, tint: 0x93c5fd,
  });
  cardA.rotation.z = 0.03;
  cardA.userData.parallax = 0.15;

  const cardB = previewPanel(backStack, new URL('./home/world-depth.webp', import.meta.url).href, {
    x: 1.35, y: -0.82, z: -2.85, width: 3.45, height: 2.15, tilt: -0.16, opacity: 0.48, tint: 0xc7d2fe,
  });
  cardB.rotation.z = -0.03;
  cardB.userData.parallax = 0.24;

  buildOrbit(group);
}

function buildPortfolioImages(group, artwork) {
  group.userData.mobileLift = 1.55;
  group.userData.distanceReveal = true;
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
  world.userData.parallax = 0.9;

  ring(group, 3.4, 0.017, materials.accent, [1.04, 0.12, 0.4], Math.PI * 2);
  sphere(group, 0.11, materials.ivory, -2.9, 1.7, 1.1);
}

function buildProjectPreview(group, artwork) {
  group.userData.mobileLift = 2.45;
  group.userData.distanceReveal = true;
  frame(group, 8.7, 7.5, -2.1);

  const finances = previewPanel(group, artwork.src, {
    x: 0.1, y: 0.63, z: 0.25, width: 6.6, height: 3.68, tilt: -0.27,
  });
  finances.rotation.z = 0.06;
  finances.userData.parallax = 0.38;

  const preview = previewPanel(group, new URL('./home/cfobuddy-depth.webp', import.meta.url).href, {
    x: 1.73, y: -1.43, z: 1.4, width: 3.45, height: 1.83, tilt: -0.2,
  });
  preview.rotation.z = -0.05;
  preview.userData.parallax = 0.85;

  ring(group, 3.5, 0.025, materials.accent, [0.38, 0.5, 0.1], Math.PI * 2);
  ring(group, 3.15, 0.014, materials.muted, [0.25, 0.15, 0.6]);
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
  const values = new Float32Array((home ? 360 : 650) * 3);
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
  const floor = new THREE.GridHelper(100, 36, 0x6366f1, 0x374e9c);
  floor.position.set(0, -4.8, -30);
  floor.material.transparent = true;
  floor.material.opacity = 0.13;
  scene.add(floor);
}

function sizeScene() {
  const width = innerWidth, height = innerHeight;
  const compact = mobile();
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const visibleHalfWidth = cameraDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  groups.forEach(group => {
    const scale = compact ? 0.55 : home ? Math.min(1, camera.aspect / 1.4) : 1;
    group.userData.viewportScale = scale;
    group.scale.setScalar(scale);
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
const shellPointer = new THREE.Vector3();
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

    // Spotlight sheen + subtle image parallax inside each project card (no jarring 3D wobble)
    const card = item.querySelector('.home-project-card');
    if (card && !reducedMotion && finePointer) {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.setProperty('--vx', `${((px - 0.5) * -8).toFixed(1)}px`);
        card.style.setProperty('--vy', `${((py - 0.5) * -8).toFixed(1)}px`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--vx', '0px');
        card.style.setProperty('--vy', '0px');
      });
    }
  });
}

function isOverInteractiveDom(target) {
  return target instanceof Element && Boolean(target.closest(interactiveDomSelector));
}

function pickWorldElement(group, position) {
  if (!group.visible) return;
  camera.updateMatrixWorld();
  raycaster.setFromCamera(position, camera);
  const target = group.userData.orbitalShell?.target;
  if (target) {
    target.updateWorldMatrix(true, false);
    return raycaster.intersectObject(target, false)[0];
  }
  return raycaster.intersectObjects(group.children, true)[0];
}

function updateOrbitalShell({ surface, uniforms, target, core, radius }, hit, time, dt, burst) {
  const { opening, cursor } = uniforms;
  surface.lookAt(camera.position);
  surface.rotateZ(-0.23 + cursor.value.x * opening.value * 0.28);

  const hovered = hit?.object === target;
  shellPointer.set(0, 0, 0);
  if (hovered) surface.worldToLocal(shellPointer.copy(hit.point)).divideScalar(radius);
  const { clamp, damp } = THREE.MathUtils;
  cursor.value.x = damp(cursor.value.x, clamp(shellPointer.x, -1, 1), 13, dt);
  cursor.value.y = damp(cursor.value.y, clamp(shellPointer.y, -1, 1), 13, dt);
  opening.value = damp(opening.value, Number(hovered), hovered ? 9 : 6, dt);
  uniforms.time.value = time / 1000;

  core.position.z = opening.value * 0.35;
  core.scale.setScalar(1 + opening.value * 0.12 + burst * 0.13);
  core.material.emissiveIntensity = 0.58 + opening.value * 0.79 + burst * 0.66;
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

  // Spring pop + radial burst on shards/satellites + spaceship afterburner boost
  activeGroup.userData.burst = 1;
  for (const s of ships) {
    if (s.parent === activeGroup) s.boost = Math.min(2.2, s.boost + 1.35);
  }
  if (!activeGroup.userData.orbitalShell) {
    const targetObj = hit?.object || activeGroup;
    if (!targetObj.userData.baseScale) targetObj.userData.baseScale = targetObj.scale.clone();
    targetObj.userData.pop = 1;
  }

  // Clean emissive bloom on click
  materials.accent.emissiveIntensity = 1.6;
  travelLight.intensity = 130;
}

addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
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

function resetPointer() {
  cursorGlow?.classList.remove('is-visible', 'is-text-glow', 'is-link-glow');
  ndc.set(9, 9);
  pointerX = pointerY = 0;
}
document.addEventListener('pointerleave', resetPointer);
addEventListener('pointercancel', resetPointer);
addEventListener('blur', resetPointer);

addEventListener('click', event => {
  if (!renderer || reducedMotion || mobile()) return;
  if (isOverInteractiveDom(event.target) || getSelection()?.toString()) return;
  const activeGroup = groups[Math.max(0, activeChapter)];
  if (!activeGroup) return;
  const clickNdc = new THREE.Vector2(
    (event.clientX / innerWidth) * 2 - 1,
    -(event.clientY / innerHeight) * 2 + 1,
  );
  const hit = pickWorldElement(activeGroup, clickNdc);
  if (hit) triggerElementInteraction(hit);
});

let lastTime = 0;
function render(time = 0) {
  requestAnimationFrame(render);
  if (document.hidden) return;
  const delta = Math.min(32, time - lastTime || 16);
  const dt = delta / 1000;
  lastTime = time;

  const exp = k => 1 - Math.exp(-k * dt);
  smoothPointerX += (pointerX - smoothPointerX) * exp(8);
  smoothPointerY += (pointerY - smoothPointerY) * exp(8);
  const compact = mobile();
  const targetX = compact ? 0.5 : 1.6 + smoothPointerX;
  const targetY = compact ? 1.75 : smoothPointerY;
  camera.lookAt(targetX, targetY, camera.position.z - 16);
  // Bring preview panels into view as the camera approaches their chapter.
  for (const group of groups) {
    if (!group.userData.distanceReveal) continue;
    const reveal = 1 - THREE.MathUtils.smoothstep(camera.position.z - group.position.z, 26, 37);
    group.visible = reveal > 0;
    if (group.visible) group.scale.setScalar(reveal * group.userData.viewportScale);
  }

  if (cursorGlow) {
    if (glowX < -500) { glowX = glowTargetX; glowY = glowTargetY; }
    glowX += (glowTargetX - glowX) * exp(18);
    glowY += (glowTargetY - glowY) * exp(18);
    cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
  }

  if (!reducedMotion) {
    for (const item of rotators) {
      const impulse = rotatorImpulses.get(item.object) || 0;
      item.object.rotation.y += (item.speed + impulse) * delta;
      if (Math.abs(impulse) > 0.00005) {
        rotatorImpulses.set(item.object, impulse * Math.exp(-4.5 * dt));
      } else if (impulse !== 0) {
        rotatorImpulses.set(item.object, 0);
      }
    }

    const activeGroup = groups[Math.max(0, activeChapter)];
    const activeOrbital = activeGroup?.userData.orbitalShell;
    let hit;
    if (activeGroup && !compact) {
      const tilt = activeOrbital ? 0.4 : 1;
      activeGroup.rotation.y += (smoothPointerX * 0.36 * tilt - activeGroup.rotation.y) * exp(6);
      activeGroup.rotation.x += (-smoothPointerY * 0.28 * tilt - activeGroup.rotation.x) * exp(6);
      if (ndc.x <= 1) hit = pickWorldElement(activeGroup, ndc);
    }
    const hitMesh = hit?.object ?? null;
    if (hitMesh !== hoveredMesh) {
      hoveredMesh = hitMesh;
      document.body.classList.toggle('is-world-hover', Boolean(hoveredMesh));
    }

    let burstAmt = 0;
    if (activeGroup) {
      burstAmt = (activeGroup.userData.burst || 0) * Math.exp(-4.2 * dt);
      activeGroup.userData.burst = burstAmt;

      activeGroup.traverse(obj => {
        if (obj.userData.parallax) {
          if (!obj.userData.baseOffset) obj.userData.baseOffset = obj.position.clone();
          const px = smoothPointerX * obj.userData.parallax * 0.55;
          const py = -smoothPointerY * obj.userData.parallax * 0.42;
          obj.position.x = obj.userData.baseOffset.x + px;
          obj.position.y = obj.userData.baseOffset.y + py;
        }
        const isHovered = obj === hoveredMesh && obj !== activeOrbital?.target;
        if (obj.userData.pop > 0.001 || isHovered) {
          if (!obj.userData.baseScale) obj.userData.baseScale = obj.scale.clone();
          obj.userData.pop = (obj.userData.pop || 0) * Math.exp(-5 * dt);
          const boost = 1 + obj.userData.pop * 0.18 + (isHovered ? 0.06 : 0);
          obj.scale.copy(obj.userData.baseScale).multiplyScalar(boost);
        } else if (obj.userData.baseScale) {
          obj.scale.lerp(obj.userData.baseScale, exp(10));
        }
      });

      // Subtle two-edge frame glow facing cursor direction
      const normX = Math.max(-1, Math.min(1, smoothPointerX / 0.45));
      const normY = Math.max(-1, Math.min(1, smoothPointerY / 0.275));
      const rightWeight = Math.max(0, normX);
      const leftWeight = Math.max(0, -normX);
      const bottomWeight = Math.max(0, normY);
      const topWeight = Math.max(0, -normY);
      for (const gf of glowFrames) {
        if (gf.parent !== activeGroup) continue;
        const applyEdge = (edge, w) => {
          const targetOp = 0.14 + w * 0.46;
          edge.mat.opacity += (targetOp - edge.mat.opacity) * exp(9);
          edge.mat.color.copy(gf.baseColor).lerp(gf.hotColor, w * 0.85);
        };
        applyEdge(gf.top, topWeight);
        applyEdge(gf.right, rightWeight);
        applyEdge(gf.bottom, bottomWeight);
        applyEdge(gf.left, leftWeight);
      }
    }
    for (const orbital of orbitalShells) {
      updateOrbitalShell(orbital, hit, time, dt, orbital === activeOrbital ? burstAmt : 0);
    }

    materials.accent.color.lerp(targetAccentColor, exp(7));
    travelLight.color.lerp(targetAccentColor, exp(7));

    // Orbit subtle glowing spaceships smoothly around their chapter assemblies
    for (const s of ships) {
      s.boost *= Math.exp(-3.2 * dt);
      s.phase += (s.speed + s.boost) * dt;
      const a = s.phase;
      const na = a + 0.04;
      const posX = Math.cos(a) * s.rx + smoothPointerX * 0.35;
      const posY = Math.sin(a * 1.1 + 0.4) * s.ry - smoothPointerY * 0.28;
      const posZ = Math.sin(a) * s.rz;
      const nextX = Math.cos(na) * s.rx + smoothPointerX * 0.35;
      const nextY = Math.sin(na * 1.1 + 0.4) * s.ry - smoothPointerY * 0.28;
      const nextZ = Math.sin(na) * s.rz;

      s.ship.position.set(posX, posY, posZ);
      const worldTarget = s.parent.localToWorld(new THREE.Vector3(nextX, nextY, nextZ));
      s.ship.lookAt(worldTarget);
      s.ship.rotateZ(-0.24 - s.boost * 0.12);

      const pulse = 0.48 + 0.1 * Math.sin(time * 0.008) + s.boost * 0.28;
      s.engineGlow.material.opacity = Math.min(0.9, pulse);
      const glowSize = 0.6 + s.boost * 0.32 + 0.05 * Math.sin(time * 0.011);
      s.engineGlow.scale.set(glowSize, glowSize, 1);
      const plumeStretch = 0.94 + 0.12 * Math.sin(time * 0.014) + s.boost * 0.55;
      s.plume.scale.set(1, 1, plumeStretch);
      s.plume.material.opacity = Math.min(0.75, 0.38 + s.boost * 0.25 + 0.05 * Math.sin(time * 0.012));
      s.innerPlume.scale.set(1, 1, plumeStretch);
      s.innerPlume.material.opacity = Math.min(0.92, 0.64 + s.boost * 0.22);
    }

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
  } else {
    for (const orbital of orbitalShells) updateOrbitalShell(orbital, null, time, dt, 0);
  }

  travelLight.position.x = (compact ? 0 : 3.5) + smoothPointerX * 7;
  travelLight.position.y = (compact ? 2 : 1.5) - smoothPointerY * 5;
  travelLight.position.z = camera.position.z - 10;
  renderer.render(scene, camera);
}
if (renderer) requestAnimationFrame(render);
