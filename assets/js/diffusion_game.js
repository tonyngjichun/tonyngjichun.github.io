import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

(() => {
  const canvas = document.getElementById("diffusionCanvas");
  const stage = document.getElementById("diffusionStage");
  if (!canvas || !stage) return;

  // DOM references
  const shapeNameEl = document.getElementById("shapeName");
  const denoisePctEl = document.getElementById("denoisePct");
  const solvedCountEl = document.getElementById("solvedCount");
  const solveTimerEl = document.getElementById("solveTimer");
  const denoiseBar = document.getElementById("denoiseBar");
  const convergeBanner = document.getElementById("convergeBanner");
  const convergeTitle = document.getElementById("convergeTitle");
  const convergeSub = document.getElementById("convergeSub");
  const nextShapeBtn = document.getElementById("nextShapeBtn");
  const dismissBannerBtn = document.getElementById("dismissBannerBtn");
  const hintEl = document.getElementById("diffusionHint");

  const noiseSlider = document.getElementById("noiseSlider");
  const noiseValueEl = document.getElementById("noiseValue");
  const brushSlider = document.getElementById("brushSlider");
  const brushValueEl = document.getElementById("brushValue");
  const imageUpload = document.getElementById("imageUpload");
  const autoDenoiseBtn = document.getElementById("autoDenoiseBtn");
  const resetBtn = document.getElementById("resetNoise");
  const soundToggle = document.getElementById("soundToggleDiff");
  const modeButtons = document.querySelectorAll(".game-pill[data-mode]");
  const presetButtons = document.querySelectorAll(".preset-btn[data-shape]");

  // WebGL setup with clean fallback
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (err) {
    stage.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#f4efe7;padding:2rem;text-align:center;">WebGL is unavailable in this browser. Enable hardware acceleration to play Diffusion Sculpt 3D.</div>`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x070e17, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070e17, 0.052);

  const camera = new THREE.PerspectiveCamera(48, 16 / 10, 0.1, 80);

  // Subtle ambient starfield + latent coordinate rings for spatial 3D grounding
  const bgGroup = new THREE.Group();
  scene.add(bgGroup);

  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const r = 10 + Math.random() * 18;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0x8ea9c4, size: 0.06, transparent: true, opacity: 0.45 });
  bgGroup.add(new THREE.Points(starGeo, starMat));

  const equatorRing = new THREE.Mesh(
    new THREE.RingGeometry(4.25, 4.28, 96),
    new THREE.MeshBasicMaterial({ color: 0xf6a149, side: THREE.DoubleSide, transparent: true, opacity: 0.14 })
  );
  equatorRing.rotation.x = Math.PI / 2;
  equatorRing.position.y = -2.25;
  bgGroup.add(equatorRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.35, 2.37, 72),
    new THREE.MeshBasicMaterial({ color: 0x57c7e5, side: THREE.DoubleSide, transparent: true, opacity: 0.1 })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = -2.25;
  bgGroup.add(innerRing);

  // Celebratory shockwave ring
  const shockwave = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.035, 16, 72),
    new THREE.MeshBasicMaterial({ color: 0xffd09c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
  );
  shockwave.visible = false;
  scene.add(shockwave);
  let shockwaveAge = -1;

  // 3D Denoising beam cursor reticle
  const reticleGroup = new THREE.Group();
  const reticleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.0, 48),
    new THREE.MeshBasicMaterial({ color: 0xf6a149, side: THREE.DoubleSide, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
  );
  const reticleCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd09c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
  );
  reticleGroup.add(reticleRing, reticleCore);
  reticleGroup.visible = false;
  scene.add(reticleGroup);

  // Subtle Web Audio synthesizer
  let audioCtx = null;
  let soundEnabled = true;
  let lastChimeMs = 0;
  const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

  const ensureAudio = () => {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  };

  const playSparkle = (progress) => {
    const now = performance.now();
    if (!soundEnabled || now - lastChimeMs < 95) return;
    lastChimeMs = now;
    const ctx = ensureAudio();
    if (!ctx) return;
    const idx = Math.min(pentatonic.length - 1, Math.floor(progress * pentatonic.length));
    const freq = pentatonic[idx] * (0.98 + Math.random() * 0.04);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  };

  const playConvergeChord = () => {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t0 = ctx.currentTime + i * 0.06;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.055, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.95);
    });
  };

  // Particle cloud buffers (7,200 particles)
  const COUNT = 7200;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);

  const targetPos = new Float32Array(COUNT * 3);
  const targetCol = new Float32Array(COUNT * 3);
  const noisePos = new Float32Array(COUNT * 3);
  const swirlAxis = new Float32Array(COUNT * 3);
  const cleanState = new Float32Array(COUNT);
  const lockFlash = new Float32Array(COUNT);
  const phaseArr = new Float32Array(COUNT);

  const randGaussian = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  };

  const reseedGaussian = () => {
    for (let i = 0; i < COUNT; i += 1) {
      const i3 = i * 3;
      noisePos[i3] = randGaussian() * 2.45;
      noisePos[i3 + 1] = randGaussian() * 2.15;
      noisePos[i3 + 2] = randGaussian() * 2.45;

      const ax = randGaussian();
      const ay = randGaussian();
      const az = randGaussian();
      const len = Math.hypot(ax, ay, az) || 1;
      swirlAxis[i3] = ax / len;
      swirlAxis[i3 + 1] = ay / len;
      swirlAxis[i3 + 2] = az / len;
      phaseArr[i] = Math.random() * Math.PI * 2;
    }
  };

  // Shape generators
  const SHAPES = [
    { id: "torus", label: "Torus Knot" },
    { id: "jet", label: "Origami Jet" },
    { id: "helix", label: "Double Helix" },
    { id: "saturn", label: "Saturn Rings" },
    { id: "neural", label: "Neural Core" },
  ];

  const tmpColor = new THREE.Color();

  const generateShape = (shapeId) => {
    for (let i = 0; i < COUNT; i += 1) {
      const i3 = i * 3;
      let x = 0;
      let y = 0;
      let z = 0;

      if (shapeId === "torus") {
        const u = (i / COUNT) * Math.PI * 2 * 3 + Math.random() * 0.08;
        const v = Math.random() * Math.PI * 2;
        const p = 2;
        const q = 3;
        const R = 1.65;
        const rTube = 0.42 + 0.08 * Math.sin(u * 4);
        const cosPu = Math.cos(p * u);
        const sinPu = Math.sin(p * u);
        const cosQu = Math.cos(q * u);
        const sinQu = Math.sin(q * u);
        const coreR = R + 0.65 * cosQu;
        const cx = coreR * cosPu;
        const cy = 0.65 * sinQu;
        const cz = coreR * sinPu;

        // Local frame approximation for tube cross-section
        const nr = Math.cos(v) * rTube;
        const ny = Math.sin(v) * rTube;
        x = cx + nr * cosPu;
        y = cy + ny;
        z = cz + nr * sinPu;

        const hue = (0.06 + 0.52 * (0.5 + 0.5 * Math.sin(u * 0.5))) % 1;
        tmpColor.setHSL(hue, 0.85, 0.62);
      } else if (shapeId === "jet") {
        // 3D Origami Paper Jet with swept delta wings, central keel & twin stabilizers
        const part = Math.random();
        if (part < 0.58) {
          // Left & right swept delta wings
          const side = Math.random() < 0.5 ? -1 : 1;
          const u = Math.random(); // 0 nose -> 1 tail
          const v = Math.random(); // 0 root -> 1 wingtip
          const span = u * 2.55;
          x = side * v * span;
          z = -2.2 + u * 4.4;
          y = 0.28 - v * 0.26 + (1 - u) * 0.14 + Math.sin(v * Math.PI) * 0.14;
          tmpColor.setHSL(0.08 + v * 0.04, 0.9, 0.58 + (1 - v) * 0.16);
        } else if (part < 0.84) {
          // Sharp central keel fold underneath
          const u = Math.random();
          const v = Math.random();
          const side = Math.random() < 0.5 ? -1 : 1;
          x = side * (1 - v) * 0.18 * u;
          z = -2.2 + u * 4.35;
          y = 0.25 - v * (0.68 * Math.pow(u, 0.75));
          tmpColor.setHSL(0.54, 0.75, 0.62);
        } else if (part < 0.94) {
          // Leading edge highlight rims
          const side = Math.random() < 0.5 ? -1 : 1;
          const u = Math.random();
          x = side * u * 2.55;
          z = -2.2 + u * 4.4;
          y = 0.02 + (1 - u) * 0.14;
          tmpColor.setRGB(1.0, 0.9, 0.72);
        } else {
          // Glowing jet wake sparks at tail
          const r = Math.random() * 0.45;
          const a = Math.random() * Math.PI * 2;
          x = Math.cos(a) * r;
          y = -0.1 + Math.sin(a) * r * 0.6;
          z = 2.25 + Math.random() * 1.1;
          tmpColor.setHSL(0.52, 0.95, 0.7);
        }
        // Slight bank/pitch for dynamic 3D hero silhouette
        const pitch = -0.22;
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);
        const y2 = y * cp - z * sp;
        const z2 = y * sp + z * cp;
        y = y2;
        z = z2;
      } else if (shapeId === "helix") {
        // 3D DNA Double Helix with glowing base-pair rungs
        const part = Math.random();
        if (part < 0.68) {
          const strand = Math.random() < 0.5 ? 0 : Math.PI;
          const h = (Math.random() - 0.5) * 4.6;
          const angle = h * 1.75 + strand;
          const tubeR = 0.16 * Math.sqrt(Math.random());
          const tubeA = Math.random() * Math.PI * 2;
          const R = 1.25;
          x = (R + tubeR * Math.cos(tubeA)) * Math.cos(angle);
          y = h + tubeR * Math.sin(tubeA);
          z = (R + tubeR * Math.cos(tubeA)) * Math.sin(angle);
          tmpColor.setHSL(strand === 0 ? 0.08 : 0.53, 0.88, 0.62);
        } else {
          const rungIdx = Math.floor(Math.random() * 18);
          const h = -2.1 + (rungIdx / 17) * 4.2;
          const angle = h * 1.75;
          const tRung = Math.random() * 2 - 1;
          x = tRung * 1.22 * Math.cos(angle) + (Math.random() - 0.5) * 0.06;
          y = h + (Math.random() - 0.5) * 0.06;
          z = tRung * 1.22 * Math.sin(angle) + (Math.random() - 0.5) * 0.06;
          tmpColor.setHSL(0.11 + (tRung * 0.5 + 0.5) * 0.42, 0.82, 0.68);
        }
      } else if (shapeId === "saturn") {
        const part = Math.random();
        if (part < 0.48) {
          // Oblate banded planet core
          const u = Math.random() * Math.PI * 2;
          const v = Math.acos(2 * Math.random() - 1);
          const R = 1.25;
          x = R * Math.sin(v) * Math.cos(u);
          y = R * 0.88 * Math.cos(v);
          z = R * Math.sin(v) * Math.sin(u);
          const band = 0.5 + 0.5 * Math.sin(y * 7.5);
          tmpColor.setHSL(0.08 + band * 0.04, 0.85, 0.52 + band * 0.22);
        } else {
          // Concentric planetary rings with Cassini gap
          let r = 1.65 + Math.random() * 1.65;
          if (r > 2.42 && r < 2.66) r += 0.28;
          const a = Math.random() * Math.PI * 2;
          x = r * Math.cos(a);
          y = (Math.random() - 0.5) * 0.06;
          z = r * Math.sin(a);
          const band = (r - 1.65) / 1.85;
          tmpColor.setHSL(0.09 + band * 0.44, 0.72, 0.66 - band * 0.1);
        }
        // Tilt Saturn 26 degrees
        const tilt = 0.46;
        const ct = Math.cos(tilt);
        const st = Math.sin(tilt);
        const y2 = y * ct - z * st;
        const z2 = y * st + z * ct;
        y = y2;
        z = z2;
      } else {
        // "neural": Geodesic outer lattice + glowing synaptic hub core
        const part = Math.random();
        if (part < 0.35) {
          // Inner glowing sphere core
          const u = Math.random() * Math.PI * 2;
          const v = Math.acos(2 * Math.random() - 1);
          const r = 0.78 + Math.random() * 0.16;
          x = r * Math.sin(v) * Math.cos(u);
          y = r * Math.cos(v);
          z = r * Math.sin(v) * Math.sin(u);
          tmpColor.setHSL(0.08, 0.95, 0.64);
        } else if (part < 0.76) {
          // Outer latitude/longitude geodesic neural shell
          const rings = 10;
          const rIdx = Math.floor(Math.random() * rings);
          const phi = ((rIdx + 0.5) / rings) * Math.PI;
          const theta = Math.random() * Math.PI * 2;
          const R = 2.15;
          x = R * Math.sin(phi) * Math.cos(theta);
          y = R * Math.cos(phi);
          z = R * Math.sin(phi) * Math.sin(theta);
          tmpColor.setHSL(0.53, 0.85, 0.62);
        } else {
          // Synaptic pathways radiating from core to 12 icosahedral nodes
          const nodeIdx = Math.floor(Math.random() * 12);
          const golden = (1 + Math.sqrt(5)) / 2;
          const verts = [
            [-1, golden, 0], [1, golden, 0], [-1, -golden, 0], [1, -golden, 0],
            [0, -1, golden], [0, 1, golden], [0, -1, -golden], [0, 1, -golden],
            [golden, 0, -1], [golden, 0, 1], [-golden, 0, -1], [-golden, 0, 1],
          ];
          const v = verts[nodeIdx];
          const len = Math.hypot(v[0], v[1], v[2]);
          const tRay = 0.4 + Math.random() * 0.65;
          const jitter = 0.08;
          x = (v[0] / len) * 2.15 * tRay + (Math.random() - 0.5) * jitter;
          y = (v[1] / len) * 2.15 * tRay + (Math.random() - 0.5) * jitter;
          z = (v[2] / len) * 2.15 * tRay + (Math.random() - 0.5) * jitter;
          tmpColor.setHSL(0.09 + tRay * 0.42, 0.92, 0.68);
        }
      }

      targetPos[i3] = x;
      targetPos[i3 + 1] = y;
      targetPos[i3 + 2] = z;
      targetCol[i3] = tmpColor.r;
      targetCol[i3 + 1] = tmpColor.g;
      targetCol[i3 + 2] = tmpColor.b;
    }
  };

  // Turn an uploaded 2D photo into a 3D depth-extruded glowing point-cloud relief!
  const generatePhotoRelief = (img) => {
    const sampleW = 120;
    const sampleH = 60;
    const off = document.createElement("canvas");
    off.width = sampleW;
    off.height = sampleH;
    const octx = off.getContext("2d");

    const imgRatio = img.width / img.height;
    const targetRatio = sampleW / sampleH;
    let sw = img.width;
    let sh = img.height;
    let sx = 0;
    let sy = 0;
    if (imgRatio > targetRatio) {
      sw = img.height * targetRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) / 2;
    }
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleW, sampleH);
    const data = octx.getImageData(0, 0, sampleW, sampleH).data;

    for (let i = 0; i < COUNT; i += 1) {
      const px = i % sampleW;
      const py = Math.floor(i / sampleW) % sampleH;
      const idx = (py * sampleW + px) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      const i3 = i * 3;
      targetPos[i3] = ((px / (sampleW - 1)) - 0.5) * 5.2;
      targetPos[i3 + 1] = (0.5 - (py / (sampleH - 1))) * 3.1;
      targetPos[i3 + 2] = (lum - 0.5) * 1.45;

      // Boost dark pixels slightly so the 3D relief stays luminous
      targetCol[i3] = Math.min(1, r * 0.92 + 0.08);
      targetCol[i3 + 1] = Math.min(1, g * 0.92 + 0.08);
      targetCol[i3 + 2] = Math.min(1, b * 0.92 + 0.08);
    }
  };

  // Custom circular soft-glow particle shader
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  particleGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const particleMat = new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      varying vec3 vColor;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z)), 2.0, 26.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.06, d);
        float alpha = core * core * 0.92;
        gl_FragColor = vec4(vColor * (0.85 + core * 0.45), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });

  const cloudPoints = new THREE.Points(particleGeo, particleMat);
  scene.add(cloudPoints);

  // Game & camera state
  let currentShapeIdx = 0;
  let currentShapeLabel = SHAPES[0].label;
  let globalNoise = 0.95;
  let targetNoise = 0.95;
  let brushRadiusWorld = 1.05;
  let interactionMode = "brush"; // "brush" | "orbit"
  let isAutoDenoising = false;
  let solvedCount = 0;
  let hasConverged = false;
  let timerStarted = false;
  let timerStartMs = 0;
  let elapsedSec = 0;

  // Spherical orbit camera with smooth inertia
  const orbit = {
    theta: 0.45,
    phi: 1.28,
    radius: 7.4,
    targetTheta: 0.45,
    targetPhi: 1.28,
    targetRadius: 7.4,
    autoSpin: true,
  };

  const pointer = {
    ndcX: 0,
    ndcY: 0,
    inside: false,
    down: false,
    orbiting: false,
    lastX: 0,
    lastY: 0,
  };

  const raycaster = new THREE.Raycaster();
  const cursorPlane = new THREE.Plane();
  const planeNormal = new THREE.Vector3();
  const cursorWorld = new THREE.Vector3();

  const updateCamera = () => {
    orbit.theta += (orbit.targetTheta - orbit.theta) * 0.12;
    orbit.phi += (orbit.targetPhi - orbit.phi) * 0.12;
    orbit.radius += (orbit.targetRadius - orbit.radius) * 0.12;

    const sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      orbit.radius * sinPhi * Math.sin(orbit.theta),
      orbit.radius * Math.cos(orbit.phi),
      orbit.radius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(0, 0, 0);
  };

  const resetShapeState = (shapeId, customLabel = null) => {
    if (shapeId !== "photo") {
      const idx = SHAPES.findIndex((s) => s.id === shapeId);
      if (idx >= 0) currentShapeIdx = idx;
      currentShapeLabel = SHAPES[currentShapeIdx].label;
      generateShape(SHAPES[currentShapeIdx].id);
      presetButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.shape === SHAPES[currentShapeIdx].id);
      });
    } else {
      currentShapeLabel = customLabel || "3D Photo Relief";
      presetButtons.forEach((btn) => btn.classList.remove("active"));
    }

    reseedGaussian();
    cleanState.fill(0);
    lockFlash.fill(0);
    targetNoise = 0.95;
    globalNoise = 0.95;
    if (noiseSlider) noiseSlider.value = "95";
    if (noiseValueEl) noiseValueEl.textContent = "0.95";
    isAutoDenoising = false;
    hasConverged = false;
    timerStarted = false;
    elapsedSec = 0;
    if (shapeNameEl) shapeNameEl.textContent = currentShapeLabel;
    if (solveTimerEl) solveTimerEl.textContent = "0.0s";
    if (convergeBanner) convergeBanner.classList.remove("visible");
  };

  // Resize handling
  const handleResize = () => {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    particleMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
  };
  handleResize();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(handleResize).observe(stage);
  }
  window.addEventListener("resize", handleResize);

  // Controls wiring
  const updateModeUI = (mode) => {
    interactionMode = mode;
    modeButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.mode === mode));
    canvas.style.cursor = mode === "orbit" ? "grab" : "crosshair";
    if (hintEl) {
      hintEl.textContent =
        mode === "orbit"
          ? "Drag to orbit 360° · Scroll to zoom/noise · Switch back to Denoise Brush"
          : "Drag to denoise · Right-drag to orbit · Scroll for noise t";
    }
  };

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => updateModeUI(btn.dataset.mode));
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => resetShapeState(btn.dataset.shape));
  });

  if (noiseSlider) {
    noiseSlider.addEventListener("input", (e) => {
      isAutoDenoising = false;
      targetNoise = parseFloat(e.target.value) / 100;
      if (noiseValueEl) noiseValueEl.textContent = targetNoise.toFixed(2);
    });
  }

  if (brushSlider) {
    const syncBrush = () => {
      const val = parseFloat(brushSlider.value);
      brushRadiusWorld = 0.45 + (val / 100) * 1.45;
      if (brushValueEl) brushValueEl.textContent = String(Math.round(val));
    };
    brushSlider.addEventListener("input", syncBrush);
    syncBrush();
  }

  if (imageUpload) {
    imageUpload.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        generatePhotoRelief(img);
        URL.revokeObjectURL(url);
        resetShapeState("photo", "3D Photo Relief");
        // Orient camera nicely facing the 3D relief
        orbit.targetTheta = 0.18;
        orbit.targetPhi = 1.45;
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    });
  }

  if (autoDenoiseBtn) {
    autoDenoiseBtn.addEventListener("click", () => {
      ensureAudio();
      if (!timerStarted && !hasConverged) {
        timerStarted = true;
        timerStartMs = performance.now();
      }
      isAutoDenoising = true;
      if (convergeBanner) convergeBanner.classList.remove("visible");
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      reseedGaussian();
      cleanState.fill(0);
      lockFlash.fill(0);
      targetNoise = 0.95;
      if (noiseSlider) noiseSlider.value = "95";
      if (noiseValueEl) noiseValueEl.textContent = "0.95";
      isAutoDenoising = false;
      hasConverged = false;
      timerStarted = false;
      elapsedSec = 0;
      if (solveTimerEl) solveTimerEl.textContent = "0.0s";
      if (convergeBanner) convergeBanner.classList.remove("visible");
    });
  }

  if (nextShapeBtn) {
    nextShapeBtn.addEventListener("click", () => {
      const nextIdx = (currentShapeIdx + 1) % SHAPES.length;
      resetShapeState(SHAPES[nextIdx].id);
    });
  }

  if (dismissBannerBtn) {
    dismissBannerBtn.addEventListener("click", () => {
      if (convergeBanner) convergeBanner.classList.remove("visible");
    });
  }

  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    });
  }

  // Pointer & wheel interaction
  const updateNDC = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("pointerdown", (e) => {
    ensureAudio();
    updateNDC(e);
    pointer.inside = true;
    pointer.down = true;
    pointer.lastX = e.clientX;
    pointer.lastY = e.clientY;
    pointer.orbiting = interactionMode === "orbit" || e.button === 2 || e.shiftKey;
    if (pointer.orbiting) {
      orbit.autoSpin = false;
      canvas.style.cursor = "grabbing";
    } else if (!timerStarted && !hasConverged) {
      timerStarted = true;
      timerStartMs = performance.now();
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  canvas.addEventListener("pointermove", (e) => {
    updateNDC(e);
    pointer.inside = true;
    if (pointer.down && pointer.orbiting) {
      const dx = e.clientX - pointer.lastX;
      const dy = e.clientY - pointer.lastY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      orbit.targetTheta -= dx * 0.008;
      orbit.targetPhi = Math.max(0.28, Math.min(Math.PI - 0.28, orbit.targetPhi - dy * 0.007));
    }
  });

  const endPointer = (e) => {
    pointer.down = false;
    pointer.orbiting = false;
    canvas.style.cursor = interactionMode === "orbit" ? "grab" : "crosshair";
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
    pointer.down = false;
    pointer.orbiting = false;
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (interactionMode === "orbit") {
        orbit.targetRadius = Math.max(4.4, Math.min(12.0, orbit.targetRadius + Math.sign(e.deltaY) * 0.45));
      } else {
        isAutoDenoising = false;
        const delta = Math.sign(e.deltaY);
        targetNoise = Math.max(0, Math.min(1, targetNoise + delta * 0.04));
        if (noiseSlider) noiseSlider.value = String(Math.round(targetNoise * 100));
        if (noiseValueEl) noiseValueEl.textContent = targetNoise.toFixed(2);
      }
    },
    { passive: false }
  );

  // Main animation loop
  const clock = new THREE.Clock();
  const rayOrigin = new THREE.Vector3();
  const rayDir = new THREE.Vector3();

  resetShapeState("torus");

  const animate = () => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const tNow = clock.elapsedTime;

    if (orbit.autoSpin && !pointer.orbiting) {
      orbit.targetTheta += dt * (hasConverged ? 0.42 : 0.16);
    }
    updateCamera();

    // Update global noise smoothly
    globalNoise += (targetNoise - globalNoise) * 0.12;

    // Auto-Denoise ODE reverse trajectory
    if (isAutoDenoising) {
      let remaining = 0;
      for (let i = 0; i < COUNT; i += 1) {
        if (cleanState[i] < 1) {
          // Staggered wave along Z/phase for mesmerizing flow-matching convergence
          const waveSpeed = 0.55 + 0.35 * Math.sin(phaseArr[i] + tNow * 2.0);
          const prev = cleanState[i];
          cleanState[i] = Math.min(1, prev + dt * waveSpeed);
          if (prev < 0.85 && cleanState[i] >= 0.85) lockFlash[i] = 1.0;
          if (cleanState[i] < 0.99) remaining += 1;
        }
      }
      if (remaining === 0) isAutoDenoising = false;
    }

    // Update 3D denoising ray & brush reticle
    let brushingNow = false;
    if (pointer.inside && interactionMode === "brush" && !pointer.orbiting) {
      raycaster.setFromCamera({ x: pointer.ndcX, y: pointer.ndcY }, camera);
      rayOrigin.copy(raycaster.ray.origin);
      rayDir.copy(raycaster.ray.direction);

      camera.getWorldDirection(planeNormal).negate();
      cursorPlane.setFromNormalAndCoplanarPoint(planeNormal, new THREE.Vector3(0, 0, 0));
      if (raycaster.ray.intersectPlane(cursorPlane, cursorWorld)) {
        reticleGroup.position.copy(cursorWorld);
        reticleGroup.lookAt(camera.position);
        const pulse = pointer.down ? 1.0 + 0.08 * Math.sin(tNow * 14) : 1.0;
        reticleRing.scale.setScalar(brushRadiusWorld * pulse);
        reticleCore.scale.setScalar(pointer.down ? 1.4 : 0.75);
        reticleGroup.visible = true;
      }
      if (pointer.down) brushingNow = true;
    } else {
      reticleGroup.visible = false;
    }

    // Update every latent particle
    const brushR2 = brushRadiusWorld * brushRadiusWorld;
    let sumClean = 0;
    let newlyLocked = 0;

    for (let i = 0; i < COUNT; i += 1) {
      const i3 = i * 3;
      const tx = targetPos[i3];
      const ty = targetPos[i3 + 1];
      const tz = targetPos[i3 + 2];

      let c = cleanState[i];
      const effNoise = globalNoise * (1 - c);

      // Curved flow-matching trajectory between Gaussian noise and clean 3D manifold
      const s = effNoise * effNoise;
      const swirlMag = effNoise * (1 - effNoise) * 1.15;
      const shimmer = effNoise * 0.14;
      const ph = phaseArr[i] + tNow * 1.6;

      const px = tx * (1 - effNoise) + noisePos[i3] * effNoise + swirlAxis[i3] * swirlMag + Math.sin(ph) * shimmer;
      const py = ty * (1 - effNoise) + noisePos[i3 + 1] * effNoise + swirlAxis[i3 + 1] * swirlMag + Math.cos(ph * 1.13) * shimmer;
      const pz = tz * (1 - effNoise) + noisePos[i3 + 2] * effNoise + swirlAxis[i3 + 2] * swirlMag + Math.sin(ph * 0.87) * shimmer;

      // Apply 3D ray denoising beam
      if (brushingNow && c < 1) {
        const vx = px - rayOrigin.x;
        const vy = py - rayOrigin.y;
        const vz = pz - rayOrigin.z;
        const proj = vx * rayDir.x + vy * rayDir.y + vz * rayDir.z;
        if (proj > 0) {
          const dx = vx - rayDir.x * proj;
          const dy = vy - rayDir.y * proj;
          const dz = vz - rayDir.z * proj;
          const dist2 = dx * dx + dy * dy + dz * dz;
          if (dist2 < brushR2) {
            const falloff = 1 - Math.sqrt(dist2) / brushRadiusWorld;
            const prev = c;
            c = Math.min(1, c + dt * (2.6 + falloff * 3.4));
            cleanState[i] = c;
            if (prev < 0.82 && c >= 0.82) {
              lockFlash[i] = 1.0;
              newlyLocked += 1;
            }
          }
        }
      }

      if (lockFlash[i] > 0) {
        lockFlash[i] = Math.max(0, lockFlash[i] - dt * 2.4);
      }

      positions[i3] = px;
      positions[i3 + 1] = py;
      positions[i3 + 2] = pz;

      // Color interpolation: noisy cool slate-blue -> warm golden lock flash -> true target color
      const flash = lockFlash[i];
      const noiseTintR = 0.34;
      const noiseTintG = 0.49;
      const noiseTintB = 0.68;
      const keep = 1 - effNoise * 0.78;
      colors[i3] = Math.min(1, targetCol[i3] * keep + noiseTintR * (1 - keep) + flash * 0.55);
      colors[i3 + 1] = Math.min(1, targetCol[i3 + 1] * keep + noiseTintG * (1 - keep) + flash * 0.35);
      colors[i3 + 2] = Math.min(1, targetCol[i3 + 2] * keep + noiseTintB * (1 - keep) + flash * 0.1);

      sizes[i] = 1.55 + (1 - s) * 0.75 + flash * 2.2;
      sumClean += 1 - effNoise;
    }

    particleGeo.attributes.position.needsUpdate = true;
    particleGeo.attributes.color.needsUpdate = true;
    particleGeo.attributes.aSize.needsUpdate = true;

    const progress = sumClean / COUNT;
    const pct = Math.round(progress * 100);
    if (denoisePctEl) denoisePctEl.textContent = `${pct}%`;
    if (denoiseBar) denoiseBar.style.width = `${pct}%`;

    if (newlyLocked > 6) {
      playSparkle(progress);
    }

    if (timerStarted && !hasConverged) {
      elapsedSec = (performance.now() - timerStartMs) / 1000;
      if (solveTimerEl) solveTimerEl.textContent = `${elapsedSec.toFixed(1)}s`;
    }

    // Trigger celebratory convergence at >= 95%
    if (!hasConverged && progress >= 0.95) {
      hasConverged = true;
      isAutoDenoising = false;
      cleanState.fill(1);
      solvedCount += 1;
      if (solvedCountEl) solvedCountEl.textContent = String(solvedCount);
      shockwaveAge = 0;
      shockwave.visible = true;
      shockwave.scale.setScalar(0.2);
      shockwave.lookAt(camera.position);
      playConvergeChord();
      if (convergeTitle) convergeTitle.textContent = `${currentShapeLabel} Restored!`;
      if (convergeSub) {
        convergeSub.textContent = timerStarted
          ? `Converged cleanly in ${elapsedSec.toFixed(1)}s`
          : "Latent manifold converged cleanly";
      }
      if (convergeBanner) convergeBanner.classList.add("visible");
    }

    // Animate shockwave pulse
    if (shockwaveAge >= 0) {
      shockwaveAge += dt;
      const p = shockwaveAge / 1.05;
      if (p >= 1) {
        shockwave.visible = false;
        shockwaveAge = -1;
      } else {
        shockwave.scale.setScalar(0.3 + p * 4.8);
        shockwave.material.opacity = (1 - p) * 0.85;
        shockwave.lookAt(camera.position);
      }
    }

    bgGroup.rotation.y = tNow * 0.03;
    renderer.render(scene, camera);
  };

  animate();
})();
