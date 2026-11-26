import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

(() => {
  const canvas = document.getElementById("vortexCanvas");
  const stage = document.getElementById("vortexStage");
  if (!canvas || !stage) return;

  // DOM references
  const scoreEl = document.getElementById("vortexScore");
  const comboEl = document.getElementById("vortexCombo");
  const speedEl = document.getElementById("vortexSpeed");
  const bestEl = document.getElementById("vortexBest");
  const boostBar = document.getElementById("boostBar");
  const bannerEl = document.getElementById("vortexBanner");
  const bannerTitle = document.getElementById("vortexBannerTitle");
  const bannerSub = document.getElementById("vortexBannerSub");
  const startBtn = document.getElementById("startFlightBtn");
  const instructionsEl = document.getElementById("vortexInstructions");
  const hintEl = document.getElementById("vortexHint");

  const turbSlider = document.getElementById("turbulenceSlider");
  const turbValueEl = document.getElementById("turbulenceValue");
  const planeColorInput = document.getElementById("planeColor");
  const boostBtn = document.getElementById("boostBtn");
  const clearBtn = document.getElementById("clearVortices");
  const soundToggle = document.getElementById("soundToggleVortex");
  const modeButtons = document.querySelectorAll(".game-pill[data-mode]");

  // WebGL setup with clean fallback
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (err) {
    stage.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#f4efe7;padding:2rem;text-align:center;">WebGL is unavailable in this browser. Enable hardware acceleration to play Wake Vortex 3D.</div>`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x08111c, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x08111c, 0.022);

  const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.1, 160);
  camera.position.set(0, 2.2, 8.2);

  // Lighting: warm twilight sun + cool ambient sky bounce
  const hemiLight = new THREE.HemisphereLight(0xaad6ff, 0x1a2636, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffcb8c, 1.5);
  sunLight.position.set(12, 18, 10);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x57c7e5, 0.7);
  rimLight.position.set(-10, -4, -12);
  scene.add(rimLight);

  // Subtle Web Audio synthesizer
  let audioCtx = null;
  let soundEnabled = true;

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

  const playRingChime = (combo) => {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const base = 440 * Math.pow(1.06, Math.min(12, combo - 1));
    [base, base * 1.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t0 = ctx.currentTime + i * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.06, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.35);
    });
  };

  const playBuffetThump = () => {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(52, ctx.currentTime + 0.22);
    gain.gain.setValueAtTime(0.055, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  };

  // Infinite scrolling aerodynamic corridor grid & scenic twilight monoliths
  const floorGroup = new THREE.Group();
  scene.add(floorGroup);
  const gridA = new THREE.GridHelper(120, 48, 0xf6a149, 0x1b334b);
  gridA.position.set(0, -4.4, -30);
  gridA.material.transparent = true;
  gridA.material.opacity = 0.35;
  const gridB = new THREE.GridHelper(120, 48, 0xf6a149, 0x1b334b);
  gridB.position.set(0, -4.4, -150);
  gridB.material.transparent = true;
  gridB.material.opacity = 0.35;
  floorGroup.add(gridA, gridB);

  // Horizon sun glow disc
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(14, 48),
    new THREE.MeshBasicMaterial({ color: 0xf6a149, transparent: true, opacity: 0.14, fog: false })
  );
  sunDisc.position.set(0, 6, -110);
  scene.add(sunDisc);

  // Low-poly flanking canyon spires for speed sensation
  const spires = [];
  const spireGeo = new THREE.ConeGeometry(2.6, 12, 5);
  const spireMat = new THREE.MeshStandardMaterial({
    color: 0x102030,
    roughness: 0.85,
    metalness: 0.15,
    flatShading: true,
  });
  for (let i = 0; i < 24; i += 1) {
    const mesh = new THREE.Mesh(spireGeo, spireMat);
    const side = i % 2 === 0 ? -1 : 1;
    mesh.position.set(side * (10.5 + Math.random() * 14), -4.4 + Math.random() * 2.5, -i * 6.5 - 10);
    mesh.scale.set(0.8 + Math.random() * 1.4, 0.7 + Math.random() * 1.6, 0.8 + Math.random() * 1.4);
    mesh.rotation.y = Math.random() * Math.PI;
    scene.add(mesh);
    spires.push(mesh);
  }

  // Detailed 3D Origami Paper Plane
  const buildPaperPlane = (hexColor) => {
    const group = new THREE.Group();

    // Custom folded paper geometry (pointing along -Z)
    const verts = new Float32Array([
      // Left outer wing
      0, 0.04, -1.25,   -1.18, 0.12, 0.72,   -0.22, 0.16, 0.65,
      // Right outer wing
      0, 0.04, -1.25,    0.22, 0.16, 0.65,    1.18, 0.12, 0.72,
      // Left inner fold down to keel
      0, 0.04, -1.25,   -0.22, 0.16, 0.65,    0, -0.34, 0.56,
      // Right inner fold down to keel
      0, 0.04, -1.25,    0, -0.34, 0.56,      0.22, 0.16, 0.65,
      // Subtle angled wingtip winglets
      -1.18, 0.12, 0.72,  -1.26, 0.28, 0.78,  -0.86, 0.13, 0.25,
       1.18, 0.12, 0.72,   0.86, 0.13, 0.25,   1.26, 0.28, 0.78,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hexColor),
      roughness: 0.36,
      metalness: 0.12,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geo, bodyMat);
    group.add(mesh);

    // Crisp edge crease lines
    const edgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 12),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })
    );
    group.add(edgeLines);

    // Subtle glowing fuselage slipstream core
    const engineGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending })
    );
    engineGlow.position.set(0, -0.05, 0.58);
    group.add(engineGlow);

    return { group, bodyMat, engineGlow };
  };

  const initialColor = planeColorInput ? planeColorInput.value : "#f6a149";
  const planeObj = buildPaperPlane(initialColor);
  scene.add(planeObj.group);

  // Dual helical 3D wingtip wake-vortex contrails
  const TRAIL_LEN = 54;
  const createTrail = (hexColor) => {
    const arr = new Float32Array(TRAIL_LEN * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(hexColor),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    scene.add(line);
    return { arr, geo, mat, line };
  };

  const leftTrail = createTrail(initialColor);
  const rightTrail = createTrail(initialColor);

  // 650 Live 3D airflow streamline / tracer particles
  const FLOW_COUNT = 650;
  const flowPos = new Float32Array(FLOW_COUNT * 3);
  const flowCol = new Float32Array(FLOW_COUNT * 3);
  for (let i = 0; i < FLOW_COUNT; i += 1) {
    flowPos[i * 3] = (Math.random() - 0.5) * 20;
    flowPos[i * 3 + 1] = -3.6 + Math.random() * 9.5;
    flowPos[i * 3 + 2] = -Math.random() * 85 + 6;
    const isAmber = Math.random() < 0.3;
    flowCol[i * 3] = isAmber ? 0.96 : 0.45;
    flowCol[i * 3 + 1] = isAmber ? 0.65 : 0.82;
    flowCol[i * 3 + 2] = isAmber ? 0.32 : 0.95;
  }
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute("position", new THREE.BufferAttribute(flowPos, 3));
  flowGeo.setAttribute("color", new THREE.BufferAttribute(flowCol, 3));
  const flowMat = new THREE.PointsMaterial({
    size: 0.13,
    vertexColors: true,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Points(flowGeo, flowMat));

  // Ring burst spark particles
  const BURST_COUNT = 64;
  const burstPos = new Float32Array(BURST_COUNT * 3);
  const burstVel = new Float32Array(BURST_COUNT * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    color: 0xffd09c,
    size: 0.24,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  scene.add(burstPoints);
  let burstLife = 0;

  const triggerBurst = (x, y, z, colorHex = 0xffd09c) => {
    burstMat.color.setHex(colorHex);
    burstLife = 1.0;
    for (let i = 0; i < BURST_COUNT; i += 1) {
      const i3 = i * 3;
      burstPos[i3] = x;
      burstPos[i3 + 1] = y;
      burstPos[i3 + 2] = z;
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.5) * Math.PI;
      const spd = 2.8 + Math.random() * 5.2;
      burstVel[i3] = Math.cos(a) * Math.cos(elev) * spd;
      burstVel[i3 + 1] = Math.sin(elev) * spd;
      burstVel[i3 + 2] = Math.sin(a) * Math.cos(elev) * spd;
    }
    burstGeo.attributes.position.needsUpdate = true;
  };

  // Golden collectible wind rings (Flight Run mode)
  const rings = [];
  const ringTorusGeo = new THREE.TorusGeometry(1.55, 0.085, 14, 42);
  const ringInnerGeo = new THREE.TorusGeometry(1.22, 0.025, 10, 36);

  const spawnRing = (zPos) => {
    const group = new THREE.Group();
    const outer = new THREE.Mesh(
      ringTorusGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf6a149,
        emissive: 0xd56c10,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.35,
      })
    );
    const inner = new THREE.Mesh(
      ringInnerGeo,
      new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0.5 })
    );
    group.add(outer, inner);
    const x = (Math.random() - 0.5) * 9.5;
    const y = -1.6 + Math.random() * 5.4;
    group.position.set(x, y, zPos);
    scene.add(group);
    rings.push({ group, collected: false, missed: false });
  };

  // 3D Swirling Wake Vortices (used in BOTH Flight Run and Vortex Lab!)
  const vortices = [];
  const vortexOuterGeo = new THREE.TorusGeometry(1.45, 0.05, 12, 36);
  const vortexInnerGeo = new THREE.TorusGeometry(0.82, 0.04, 10, 28);

  const spawnVortex = (x, y, z, strength = 1.0, isLab = false) => {
    const group = new THREE.Group();
    const color = strength >= 0 ? 0x57c7e5 : 0xf6a149;
    const outer = new THREE.Mesh(
      vortexOuterGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isLab ? 0.62 : 0.48,
        blending: THREE.AdditiveBlending,
      })
    );
    const inner = new THREE.Mesh(
      vortexInnerGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: isLab ? 0.55 : 0.38,
        blending: THREE.AdditiveBlending,
      })
    );
    group.add(outer, inner);
    group.position.set(x, y, z);
    scene.add(group);
    vortices.push({
      group,
      strength,
      radius: 1.5,
      hit: false,
      slingshot: false,
      isLab,
    });
    if (isLab && vortices.length > 26) {
      const old = vortices.shift();
      scene.remove(old.group);
    }
  };

  // Game state
  let mode = "flight"; // "flight" | "lab"
  let flightStarted = false;
  let turbulence = 0.35;
  let score = 0;
  let combo = 1;
  let bestScore = parseInt(localStorage.getItem("wakeVortex3dBest") || "0", 10) || 0;
  if (bestEl) bestEl.textContent = String(bestScore);

  let boostEnergy = 1.0;
  let boosting = false;
  let hitSpin = 0;

  const plane = {
    x: 0,
    y: 0.8,
    vx: 0,
    vy: 0,
    roll: 0,
    pitch: 0,
    targetX: 0,
    targetY: 0.8,
  };

  const keys = { left: false, right: false, up: false, down: false, space: false };
  const labPointer = { dragging: false, lastX: 0, lastY: 0 };

  const clearAllObjects = () => {
    while (rings.length) scene.remove(rings.pop().group);
    while (vortices.length) scene.remove(vortices.pop().group);
  };

  const initFlightCourse = () => {
    clearAllObjects();
    score = 0;
    combo = 1;
    boostEnergy = 1.0;
    hitSpin = 0;
    if (scoreEl) scoreEl.textContent = "0";
    if (comboEl) comboEl.textContent = "x1";
    for (let i = 0; i < 6; i += 1) {
      spawnRing(-22 - i * 19);
    }
    for (let i = 0; i < 5; i += 1) {
      const x = (Math.random() - 0.5) * 10;
      const y = -1.6 + Math.random() * 5.2;
      spawnVortex(x, y, -32 - i * 22, (Math.random() < 0.5 ? 1 : -1) * (1.2 + turbulence), false);
    }
  };

  const initLabTunnel = () => {
    clearAllObjects();
    // Seed a pair of counter-rotating wingtip-style vortices to demonstrate immediately
    spawnVortex(-2.4, 0.9, -4.5, 2.0, true);
    spawnVortex(2.4, 0.9, -4.5, -2.0, true);
  };

  const switchMode = (newMode) => {
    mode = newMode;
    modeButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.mode === mode));
    if (mode === "lab") {
      flightStarted = true;
      if (bannerEl) bannerEl.classList.remove("visible");
      initLabTunnel();
      if (instructionsEl) {
        instructionsEl.innerHTML =
          "<strong>Vortex Lab:</strong> Click &amp; drag across the 3D wind tunnel to paint counter-rotating 3D wake vortices. Move your cursor to fly your paper plane through the live Biot-Savart airflow!";
      }
      if (hintEl) hintEl.textContent = "Drag to paint 3D vortex rings · Move cursor to steer · Scroll for turbulence";
    } else {
      initFlightCourse();
      if (!flightStarted && bannerEl) bannerEl.classList.add("visible");
      if (instructionsEl) {
        instructionsEl.innerHTML =
          "<strong>Move mouse / touch</strong> (or WASD / Arrows) to steer your 3D paper plane through golden rings. <strong>Hold Click / Space</strong> for Slipstream Boost, and watch out for cyan wake-vortex cores!";
      }
      if (hintEl) hintEl.textContent = "Steer: Mouse / Touch / WASD · Boost: Hold Click or Space";
    }
  };

  // Resize handling
  const handleResize = () => {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  handleResize();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(handleResize).observe(stage);
  }
  window.addEventListener("resize", handleResize);

  // UI listeners
  modeButtons.forEach((btn) => btn.addEventListener("click", () => switchMode(btn.dataset.mode)));

  if (startBtn) {
    startBtn.addEventListener("click", () => {
      ensureAudio();
      flightStarted = true;
      if (bannerEl) bannerEl.classList.remove("visible");
      initFlightCourse();
    });
  }

  if (turbSlider) {
    turbSlider.addEventListener("input", (e) => {
      turbulence = parseFloat(e.target.value) / 100;
      if (turbValueEl) turbValueEl.textContent = `${Math.round(turbulence * 100)}%`;
    });
  }

  if (planeColorInput) {
    planeColorInput.addEventListener("input", (e) => {
      const c = new THREE.Color(e.target.value);
      planeObj.bodyMat.color.copy(c);
      leftTrail.mat.color.copy(c);
      rightTrail.mat.color.copy(c);
    });
  }

  if (boostBtn) {
    const startBoost = () => {
      ensureAudio();
      boosting = true;
    };
    const endBoost = () => {
      boosting = false;
    };
    boostBtn.addEventListener("pointerdown", startBoost);
    boostBtn.addEventListener("pointerup", endBoost);
    boostBtn.addEventListener("pointerleave", endBoost);
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (mode === "lab") {
        clearAllObjects();
      } else {
        flightStarted = true;
        if (bannerEl) bannerEl.classList.remove("visible");
        initFlightCourse();
      }
    });
  }

  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    });
  }

  // Pointer steering + boost / lab painting
  const mapPointerToPlane = (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    return {
      x: Math.max(-6.2, Math.min(6.2, nx * 6.5)),
      y: Math.max(-2.6, Math.min(4.6, ny * 3.6 + 1.0)),
    };
  };

  canvas.addEventListener("pointermove", (e) => {
    const pos = mapPointerToPlane(e);
    plane.targetX = pos.x;
    plane.targetY = pos.y;

    if (mode === "lab" && labPointer.dragging) {
      const dx = pos.x - labPointer.lastX;
      const dy = pos.y - labPointer.lastY;
      if (Math.hypot(dx, dy) > 0.7) {
        const str = Math.max(-2.6, Math.min(2.6, (dx - dy) * 1.4)) || 1.8;
        spawnVortex(pos.x, pos.y, -4.5 + (Math.random() - 0.5) * 4, str, true);
        labPointer.lastX = pos.x;
        labPointer.lastY = pos.y;
      }
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    ensureAudio();
    const pos = mapPointerToPlane(e);
    plane.targetX = pos.x;
    plane.targetY = pos.y;

    if (mode === "flight") {
      if (!flightStarted) {
        flightStarted = true;
        if (bannerEl) bannerEl.classList.remove("visible");
      }
      boosting = true;
    } else {
      labPointer.dragging = true;
      labPointer.lastX = pos.x;
      labPointer.lastY = pos.y;
      spawnVortex(pos.x, pos.y, -4.5, 2.0, true);
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  const endPointer = (e) => {
    boosting = false;
    labPointer.dragging = false;
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", endPointer);

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      turbulence = Math.max(0, Math.min(1, turbulence + Math.sign(e.deltaY) * 0.04));
      if (turbSlider) turbSlider.value = String(Math.round(turbulence * 100));
      if (turbValueEl) turbValueEl.textContent = `${Math.round(turbulence * 100)}%`;
    },
    { passive: false }
  );

  // Keyboard support
  window.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key) && document.activeElement === document.body) {
      e.preventDefault();
    }
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = true;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = true;
    if (e.key === " ") {
      keys.space = true;
      if (mode === "flight" && !flightStarted) {
        flightStarted = true;
        if (bannerEl) bannerEl.classList.remove("visible");
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = false;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = false;
    if (e.key === " ") keys.space = false;
  });

  // 3D Biot-Savart tangential vortex velocity induced at (x, y, z)
  const computeVortexFlow = (x, y, z) => {
    let fx = 0;
    let fy = 0;
    for (let i = 0; i < vortices.length; i += 1) {
      const v = vortices[i];
      const dx = x - v.group.position.x;
      const dy = y - v.group.position.y;
      const dz = z - v.group.position.z;
      const dist2 = dx * dx + dy * dy + dz * dz * 0.45 + 0.85;
      const factor = (v.strength * (0.65 + turbulence * 1.6)) / dist2;
      fx += -dy * factor;
      fy += dx * factor;
    }
    return { fx, fy };
  };

  // Seed initial course and show sleek launch overlay
  initFlightCourse();
  if (bannerEl) bannerEl.classList.add("visible");

  // Wingtip trail helper vectors
  const leftTipLocal = new THREE.Vector3(-1.22, 0.24, 0.76);
  const rightTipLocal = new THREE.Vector3(1.22, 0.24, 0.76);
  const leftTipWorld = new THREE.Vector3();
  const rightTipWorld = new THREE.Vector3();

  // Initialize trails at plane origin
  for (let i = 0; i < TRAIL_LEN; i += 1) {
    leftTrail.arr[i * 3] = -1.2;
    leftTrail.arr[i * 3 + 1] = 0.8;
    leftTrail.arr[i * 3 + 2] = i * 0.25;
    rightTrail.arr[i * 3] = 1.2;
    rightTrail.arr[i * 3 + 1] = 0.8;
    rightTrail.arr[i * 3 + 2] = i * 0.25;
  }

  const clock = new THREE.Clock();

  const animate = () => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    // Keyboard steering overrides target smoothly
    if (keys.left) plane.targetX = Math.max(-6.2, plane.targetX - dt * 9.5);
    if (keys.right) plane.targetX = Math.min(6.2, plane.targetX + dt * 9.5);
    if (keys.up) plane.targetY = Math.min(4.6, plane.targetY + dt * 7.5);
    if (keys.down) plane.targetY = Math.max(-2.6, plane.targetY - dt * 7.5);

    // Gentle autopilot figure-8 while waiting on launch banner
    if (mode === "flight" && !flightStarted) {
      plane.targetX = Math.sin(t * 0.9) * 3.0;
      plane.targetY = 1.0 + Math.cos(t * 1.3) * 1.1;
    }

    // Slipstream Boost energy & forward speed
    const wantsBoost = (boosting || keys.space) && boostEnergy > 0.04 && flightStarted;
    if (wantsBoost) {
      boostEnergy = Math.max(0, boostEnergy - dt * 0.42);
    } else {
      boostEnergy = Math.min(1, boostEnergy + dt * 0.16);
    }
    if (boostBar) boostBar.style.width = `${Math.round(boostEnergy * 100)}%`;

    const baseSpeed = mode === "lab" ? 16 : flightStarted ? 26 + Math.min(16, score / 450) : 18;
    const forwardSpeed = wantsBoost ? baseSpeed * 1.72 : baseSpeed;
    const knots = Math.round(forwardSpeed * 1.65);
    if (speedEl) speedEl.textContent = `${knots} kt`;

    // Dynamic FOV punch during Slipstream Boost
    const targetFov = wantsBoost ? 74 : 58;
    camera.fov += (targetFov - camera.fov) * 0.12;
    camera.updateProjectionMatrix();

    // Aerodynamic forces (steering spring + 3D Biot-Savart vortex swirl + ambient turbulence)
    const flow = computeVortexFlow(plane.x, plane.y, 0);
    const swirlDamp = wantsBoost ? 0.35 : 1.0;
    const gustX = Math.sin(t * 3.7) * turbulence * 0.65;
    const gustY = Math.cos(t * 2.9) * turbulence * 0.55;

    plane.vx += ((plane.targetX - plane.x) * 14.0 + (flow.fx + gustX) * 5.5 * swirlDamp - plane.vx * 5.2) * dt;
    plane.vy += ((plane.targetY - plane.y) * 14.0 + (flow.fy + gustY) * 5.5 * swirlDamp - plane.vy * 5.2) * dt;

    plane.x = Math.max(-6.8, Math.min(6.8, plane.x + plane.vx * dt));
    plane.y = Math.max(-2.9, Math.min(5.0, plane.y + plane.vy * dt));

    // Roll, pitch & vortex buffet spin
    hitSpin *= Math.pow(0.08, dt);
    const targetRoll = Math.max(-1.05, Math.min(1.05, -plane.vx * 0.12 - flow.fx * 0.08)) + hitSpin;
    const targetPitch = Math.max(-0.55, Math.min(0.55, plane.vy * 0.085));
    plane.roll += (targetRoll - plane.roll) * 0.16;
    plane.pitch += (targetPitch - plane.pitch) * 0.16;

    planeObj.group.position.set(plane.x, plane.y, 0);
    planeObj.group.rotation.set(plane.pitch, -plane.vx * 0.03, plane.roll);
    planeObj.engineGlow.scale.setScalar(wantsBoost ? 1.85 : 0.95);

    // Follow camera with smooth parallax lag
    camera.position.x += (plane.x * 0.42 - camera.position.x) * 0.08;
    camera.position.y += (plane.y * 0.38 + 1.9 - camera.position.y) * 0.08;
    camera.lookAt(plane.x * 0.45, plane.y * 0.45, -14);

    // Update dual helical wingtip contrails
    planeObj.group.updateMatrixWorld();
    leftTipWorld.copy(leftTipLocal).applyMatrix4(planeObj.group.matrixWorld);
    rightTipWorld.copy(rightTipLocal).applyMatrix4(planeObj.group.matrixWorld);

    for (let i = TRAIL_LEN - 1; i > 0; i -= 1) {
      const i3 = i * 3;
      const p3 = (i - 1) * 3;
      const age = i / TRAIL_LEN;
      const helixR = (0.04 + age * 0.12) * (0.5 + turbulence);
      const helixA = t * 10 - i * 0.45;
      leftTrail.arr[i3] = leftTrail.arr[p3] + Math.cos(helixA) * helixR * 0.16;
      leftTrail.arr[i3 + 1] = leftTrail.arr[p3 + 1] + Math.sin(helixA) * helixR * 0.16;
      leftTrail.arr[i3 + 2] = leftTrail.arr[p3 + 2] + forwardSpeed * dt * 0.72;

      rightTrail.arr[i3] = rightTrail.arr[p3] + Math.cos(-helixA) * helixR * 0.16;
      rightTrail.arr[i3 + 1] = rightTrail.arr[p3 + 1] + Math.sin(-helixA) * helixR * 0.16;
      rightTrail.arr[i3 + 2] = rightTrail.arr[p3 + 2] + forwardSpeed * dt * 0.72;
    }
    leftTrail.arr[0] = leftTipWorld.x;
    leftTrail.arr[1] = leftTipWorld.y;
    leftTrail.arr[2] = leftTipWorld.z;
    rightTrail.arr[0] = rightTipWorld.x;
    rightTrail.arr[1] = rightTipWorld.y;
    rightTrail.arr[2] = rightTipWorld.z;
    leftTrail.geo.attributes.position.needsUpdate = true;
    rightTrail.geo.attributes.position.needsUpdate = true;

    // Scroll floor grids & flanking canyon spires
    gridA.position.z += forwardSpeed * dt;
    gridB.position.z += forwardSpeed * dt;
    if (gridA.position.z > 60) gridA.position.z -= 240;
    if (gridB.position.z > 60) gridB.position.z -= 240;

    for (let i = 0; i < spires.length; i += 1) {
      const s = spires[i];
      s.position.z += forwardSpeed * dt;
      if (s.position.z > 14) {
        s.position.z -= 156;
      }
    }

    // Update 650 3D airflow tracer particles reacting to live Biot-Savart vortices
    for (let i = 0; i < FLOW_COUNT; i += 1) {
      const i3 = i * 3;
      let fx = flowPos[i3];
      let fy = flowPos[i3 + 1];
      let fz = flowPos[i3 + 2];

      const vFlow = computeVortexFlow(fx, fy, fz);
      fx += vFlow.fx * dt * 2.2;
      fy += vFlow.fy * dt * 2.2;
      fz += forwardSpeed * dt * 1.15;

      if (fz > 10) {
        fx = (Math.random() - 0.5) * 20;
        fy = -3.6 + Math.random() * 9.5;
        fz = -80 - Math.random() * 14;
      }
      flowPos[i3] = fx;
      flowPos[i3 + 1] = fy;
      flowPos[i3 + 2] = fz;
    }
    flowGeo.attributes.position.needsUpdate = true;

    // Update collectible wind rings (Flight Run mode)
    if (mode === "flight") {
      for (let i = 0; i < rings.length; i += 1) {
        const r = rings[i];
        r.group.position.z += forwardSpeed * dt;
        r.group.rotation.z += dt * 1.1;

        if (flightStarted && !r.collected && Math.abs(r.group.position.z) < 1.35) {
          const d = Math.hypot(plane.x - r.group.position.x, plane.y - r.group.position.y);
          if (d < 1.85) {
            r.collected = true;
            score += 100 * combo;
            combo = Math.min(12, combo + 1);
            boostEnergy = Math.min(1, boostEnergy + 0.25);
            if (score > bestScore) {
              bestScore = score;
              localStorage.setItem("wakeVortex3dBest", String(bestScore));
              if (bestEl) bestEl.textContent = String(bestScore);
            }
            if (scoreEl) scoreEl.textContent = String(score);
            if (comboEl) comboEl.textContent = `x${combo}`;
            triggerBurst(r.group.position.x, r.group.position.y, 0, 0xffd09c);
            playRingChime(combo);
            r.group.visible = false;
          }
        }

        if (r.group.position.z > 8) {
          if (flightStarted && !r.collected && !r.missed) {
            combo = 1;
            if (comboEl) comboEl.textContent = "x1";
          }
          // Respawn far ahead along a smooth weaving flight path
          let farthestZ = -90;
          for (let j = 0; j < rings.length; j += 1) {
            if (rings[j].group.position.z < farthestZ) farthestZ = rings[j].group.position.z;
          }
          r.group.position.set(
            (Math.random() - 0.5) * 9.5,
            -1.6 + Math.random() * 5.4,
            farthestZ - 19
          );
          r.collected = false;
          r.missed = false;
          r.group.visible = true;
        }
      }
    }

    // Update 3D wake vortices
    for (let i = 0; i < vortices.length; i += 1) {
      const v = vortices[i];
      v.group.rotation.z += dt * v.strength * 2.4;

      if (!v.isLab) {
        v.group.position.z += forwardSpeed * dt;
        if (flightStarted && Math.abs(v.group.position.z) < 1.3) {
          const d = Math.hypot(plane.x - v.group.position.x, plane.y - v.group.position.y);
          if (d < 1.15 && !v.hit) {
            // Core vortex hit: aerodynamic roll buffet
            v.hit = true;
            if (!wantsBoost) {
              hitSpin = (v.strength >= 0 ? 1 : -1) * 5.8;
              combo = 1;
              if (comboEl) comboEl.textContent = "x1";
              triggerBurst(plane.x, plane.y, 0, 0x57c7e5);
              playBuffetThump();
            }
          } else if (d >= 1.15 && d < 2.6 && !v.slingshot && !v.hit) {
            // Outer updraft slingshot bonus!
            v.slingshot = true;
            score += 50;
            boostEnergy = Math.min(1, boostEnergy + 0.14);
            if (score > bestScore) {
              bestScore = score;
              localStorage.setItem("wakeVortex3dBest", String(bestScore));
              if (bestEl) bestEl.textContent = String(bestScore);
            }
            if (scoreEl) scoreEl.textContent = String(score);
          }
        }

        if (v.group.position.z > 8) {
          v.group.position.set(
            (Math.random() - 0.5) * 10.5,
            -1.7 + Math.random() * 5.4,
            -98 - Math.random() * 24
          );
          v.strength = (Math.random() < 0.5 ? 1 : -1) * (1.2 + turbulence * 1.6);
          v.hit = false;
          v.slingshot = false;
        }
      }
    }

    // Animate burst sparks
    if (burstLife > 0) {
      burstLife = Math.max(0, burstLife - dt * 1.8);
      burstMat.opacity = burstLife;
      for (let i = 0; i < BURST_COUNT; i += 1) {
        const i3 = i * 3;
        burstPos[i3] += burstVel[i3] * dt;
        burstPos[i3 + 1] += burstVel[i3 + 1] * dt;
        burstPos[i3 + 2] += burstVel[i3 + 2] * dt;
      }
      burstGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  };

  animate();
})();
