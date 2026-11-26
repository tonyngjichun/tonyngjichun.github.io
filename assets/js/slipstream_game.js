import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

(() => {
  const canvas = document.getElementById("f1Canvas");
  const stage = document.getElementById("f1Stage");
  if (!canvas || !stage) return;

  // DOM references
  const speedEl = document.getElementById("f1Speed");
  const downforceEl = document.getElementById("f1Downforce");
  const scoreEl = document.getElementById("f1Score");
  const passesEl = document.getElementById("f1Passes");
  const bestEl = document.getElementById("f1Best");
  const aeroBadge = document.getElementById("f1AeroBadge");
  const calloutEl = document.getElementById("f1Callout");
  const ersBar = document.getElementById("ersBar");
  const bannerEl = document.getElementById("f1Banner");
  const startBtn = document.getElementById("startRaceBtn");
  const instructionsEl = document.getElementById("f1Instructions");

  const wingSlider = document.getElementById("wingSlider");
  const wingValueEl = document.getElementById("wingValue");
  const f1ColorInput = document.getElementById("f1Color");
  const ersBtn = document.getElementById("ersBtn");
  const resetBtn = document.getElementById("resetRaceBtn");
  const soundToggle = document.getElementById("soundToggleF1");
  const modeButtons = document.querySelectorAll(".game-pill[data-mode]");

  // WebGL setup
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (err) {
    stage.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#f4efe7;padding:2rem;text-align:center;">WebGL is unavailable in this browser. Enable hardware acceleration to play Slipstream Apex 3D.</div>`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x070d16, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070d16, 0.0155);

  const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.1, 180);
  camera.position.set(0, 3.25, 6.8);

  // Night-race floodlight lighting
  scene.add(new THREE.HemisphereLight(0xaad4ff, 0x161f2b, 0.9));
  const sunLight = new THREE.DirectionalLight(0xffd29d, 1.55);
  sunLight.position.set(14, 24, 12);
  scene.add(sunLight);
  const rimLight = new THREE.DirectionalLight(0x57c7e5, 0.65);
  rimLight.position.set(-12, 8, -14);
  scene.add(rimLight);

  // Subtle Web Audio synth
  let audioCtx = null;
  let soundEnabled = true;

  const ensureAudio = () => {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  };

  const playChime = (freqs, dur = 0.28) => {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t0 = ctx.currentTime + idx * 0.05;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.055, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    });
  };

  // Callout toast helper
  let calloutTimer = null;
  const showCallout = (text) => {
    if (!calloutEl) return;
    calloutEl.textContent = text;
    calloutEl.classList.add("visible");
    if (calloutTimer) clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => calloutEl.classList.remove("visible"), 1150);
  };

  // Dynamic curving 3D F1 road ribbon (70 segments stretching 140m ahead)
  const ROAD_SEGS = 70;
  const ROAD_STEP = 2.0;
  const ROAD_HALF_W = 5.6;

  const buildStripMesh = (colorHex, opacity = 1.0, yOff = 0, useVertexColors = false) => {
    const vertCount = (ROAD_SEGS + 1) * 2;
    const pos = new Float32Array(vertCount * 3);
    const norms = new Float32Array(vertCount * 3);
    for (let i = 0; i < vertCount; i += 1) {
      norms[i * 3] = 0;
      norms[i * 3 + 1] = 1;
      norms[i * 3 + 2] = 0;
    }
    const indices = [];
    for (let i = 0; i < ROAD_SEGS; i += 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(norms, 3));
    let cols = null;
    if (useVertexColors) {
      cols = new Float32Array(vertCount * 3);
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    }
    geo.setIndex(indices);
    const mat = useVertexColors
      ? new THREE.MeshBasicMaterial({
          vertexColors: true,
          transparent: opacity < 1,
          opacity,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: opacity < 1,
          opacity,
          side: THREE.DoubleSide,
        });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yOff;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { pos, cols, geo, mesh };
  };

  const asphaltStrip = buildStripMesh(0x1b2736, 1.0, 0, false);
  const leftKerbStrip = buildStripMesh(0xe0483e, 0.96, 0.02, true);
  const rightKerbStrip = buildStripMesh(0xe0483e, 0.96, 0.02, true);
  const centerLineStrip = buildStripMesh(0xf4efe7, 0.45, 0.025, true);
  const apexGlowStrip = buildStripMesh(0xf6a149, 0.62, 0.03, false);

  // Track-side floodlight gantry arches scrolling with curvature
  const gantries = [];
  const pillarGeo = new THREE.BoxGeometry(0.32, 5.2, 0.32);
  const beamGeo = new THREE.BoxGeometry(ROAD_HALF_W * 2 + 1.6, 0.34, 0.45);
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x1d2d3f, roughness: 0.5, metalness: 0.4 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xf6a149 });
  for (let i = 0; i < 6; i += 1) {
    const g = new THREE.Group();
    const lp = new THREE.Mesh(pillarGeo, gantryMat);
    lp.position.set(-(ROAD_HALF_W + 0.65), 2.6, 0);
    const rp = new THREE.Mesh(pillarGeo, gantryMat);
    rp.position.set(ROAD_HALF_W + 0.65, 2.6, 0);
    const top = new THREE.Mesh(beamGeo, gantryMat);
    top.position.set(0, 5.2, 0);
    const led = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.52), ledMat);
    led.position.set(0, 5.02, 0);
    g.add(lp, rp, top, led);
    g.position.z = -18 - i * 24;
    scene.add(g);
    gantries.push(g);
  }

  // Horizon night glow & ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshBasicMaterial({ color: 0x09121e })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  scene.add(ground);

  // Stylized 3D Formula 1 Car Builder
  const buildF1Car = (liveryHex, isPlayer = false) => {
    const group = new THREE.Group();
    const liveryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(liveryHex),
      roughness: 0.28,
      metalness: 0.35,
      flatShading: true,
    });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x131922, roughness: 0.55, metalness: 0.25 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.85, metalness: 0.05 });

    // Monocoque fuselage + nosecone
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 2.7), liveryMat);
    chassis.position.set(0, 0.34, 0.05);
    group.add(chassis);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 4), liveryMat);
    nose.rotation.x = -Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.scale.set(1.0, 1.0, 0.55);
    nose.position.set(0, 0.28, -1.82);
    group.add(nose);

    // Sidepods
    const podGeo = new THREE.BoxGeometry(0.46, 0.28, 1.55);
    const lPod = new THREE.Mesh(podGeo, liveryMat);
    lPod.position.set(-0.54, 0.3, 0.22);
    const rPod = new THREE.Mesh(podGeo, liveryMat);
    rPod.position.set(0.54, 0.3, 0.22);
    group.add(lPod, rPod);

    // Floor plank
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 2.4), carbonMat);
    floor.position.set(0, 0.14, 0.15);
    group.add(floor);

    // Front wing & endplates
    const fWing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.42), liveryMat);
    fWing.position.set(0, 0.16, -2.18);
    const fEndL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.46), carbonMat);
    fEndL.position.set(-0.94, 0.24, -2.16);
    const fEndR = fEndL.clone();
    fEndR.position.x = 0.94;
    group.add(fWing, fEndL, fEndR);

    // Cockpit + Halo + Airbox
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.72), carbonMat);
    cockpit.position.set(0, 0.56, 0.12);
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.78), liveryMat);
    airbox.position.set(0, 0.64, 0.65);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 8, 20, Math.PI), carbonMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.62, -0.05);
    group.add(cockpit, airbox, halo);

    // Rear wing + animated DRS upper flap!
    const rEndL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.54), carbonMat);
    rEndL.position.set(-0.62, 0.62, 1.46);
    const rEndR = rEndL.clone();
    rEndR.position.x = 0.62;
    const rWingBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.36), carbonMat);
    rWingBase.position.set(0, 0.72, 1.46);
    const drsFlap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.24), liveryMat);
    drsFlap.position.set(0, 0.85, 1.54);
    group.add(rEndL, rEndR, rWingBase, drsFlap);

    // Rear rain light LED
    const rainLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: isPlayer ? 0xff3b30 : 0xff5a4f })
    );
    rainLed.position.set(0, 0.34, 1.52);
    group.add(rainLed);

    // 4 Wide F1 Slick Tires
    const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.36, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const wheelCoords = [
      [-0.86, 0.32, -1.35],
      [0.86, 0.32, -1.35],
      [-0.9, 0.34, 1.05],
      [0.9, 0.34, 1.05],
    ];
    wheelCoords.forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(tireGeo, tireMat);
      wheel.position.set(wx, wy, wz);
      group.add(wheel);
    });

    // Optional ERS exhaust glow for player
    let ersGlow = null;
    if (isPlayer) {
      ersGlow = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.1, 10),
        new THREE.MeshBasicMaterial({ color: 0xffd09c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
      );
      ersGlow.rotation.x = Math.PI / 2;
      ersGlow.position.set(0, 0.28, 2.05);
      group.add(ersGlow);
    }

    return { group, liveryMat, drsFlap, ersGlow };
  };

  const initialLivery = f1ColorInput ? f1ColorInput.value : "#f6a149";
  const playerCar = buildF1Car(initialLivery, true);
  scene.add(playerCar.group);

  // Build 4 Rival F1 Cars, each trailing a luminous 3D Dirty-Air / Slipstream Wake Plume!
  const rivalColors = [0xd9383a, 0x00a19c, 0x2a66f5, 0x169c65];
  const rivals = [];

  const createWakePlume = () => {
    const g = new THREE.Group();
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x57c7e5,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.45, 17, 16, 1, true), coneMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.62, 10.0);
    g.add(cone);

    // Swirling wake rings inside the dirty-air plume
    const wakeRings = [];
    for (let k = 0; k < 5; k += 1) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x57c7e5,
        transparent: true,
        opacity: 0.38 - k * 0.05,
        blending: THREE.AdditiveBlending,
      });
      const rMesh = new THREE.Mesh(new THREE.TorusGeometry(0.55 + k * 0.18, 0.035, 8, 24), rMat);
      rMesh.position.set(0, 0.62, 2.5 + k * 3.2);
      g.add(rMesh);
      wakeRings.push({ mesh: rMesh, mat: rMat, offset: k });
    }
    return { group: g, coneMat, wakeRings };
  };

  for (let i = 0; i < 4; i += 1) {
    const car = buildF1Car(rivalColors[i % rivalColors.length], false);
    const wake = createWakePlume();
    car.group.add(wake.group);
    scene.add(car.group);
    rivals.push({
      car,
      wake,
      laneX: (i % 2 === 0 ? -1 : 1) * (1.7 + Math.random() * 1.6),
      z: -32 - i * 34,
      speedRel: 0.76 + (i % 3) * 0.04,
      passed: false,
      collided: false,
    });
  }

  // Live 3D airflow speed-lines / aero streamlines
  const STREAM_COUNT = 260;
  const streamPos = new Float32Array(STREAM_COUNT * 3);
  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute("position", new THREE.BufferAttribute(streamPos, 3));
  for (let i = 0; i < STREAM_COUNT; i += 1) {
    streamPos[i * 3] = (Math.random() - 0.5) * 14;
    streamPos[i * 3 + 1] = 0.25 + Math.random() * 3.8;
    streamPos[i * 3 + 2] = -Math.random() * 110 + 6;
  }
  const streamMat = new THREE.PointsMaterial({
    color: 0x8ee2f8,
    size: 0.13,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Points(streamGeo, streamMat));

  // Game & aero physics state
  let mode = "race"; // "race" | "aero"
  let started = false;
  let wingSetup = 0.5; // 0 = low drag (high top speed), 1 = high downforce (high corner grip)
  let score = 0;
  let passes = 0;
  let bestScore = parseInt(localStorage.getItem("slipstreamApex3dBest") || "0", 10) || 0;
  if (bestEl) bestEl.textContent = String(bestScore);

  let distance = 0;
  let speedKmh = 280;
  let downforcePct = 100;
  let ersCharge = 1.0;
  let ersActive = false;
  let apexCooldown = 0;

  const carState = {
    x: 0,
    vx: 0,
    targetX: 0,
    yaw: 0,
  };

  const keys = { left: false, right: false, space: false };

  // Continuous circuit curvature function (smooth straights -> fast S-bends -> hairpins)
  const getCurveAtDist = (d) => {
    const wave1 = Math.sin(d * 0.0085);
    const wave2 = Math.sin(d * 0.021 + 1.3);
    const raw = wave1 * 0.72 + wave2 * 0.42;
    // Create clean straightaways when raw amplitude is small
    if (Math.abs(raw) < 0.26) return 0;
    return (raw - Math.sign(raw) * 0.26) * 1.15;
  };

  const roadOffsetX = (z, curveVal) => {
    const dz = -z;
    return curveVal * 0.00145 * dz * dz;
  };

  const updateRoadGeometry = (curveVal) => {
    const halfW = ROAD_HALF_W;
    const kerbW = 0.55;
    const inCorner = Math.abs(curveVal) > 0.16;
    const apexSign = curveVal > 0 ? 1 : -1;

    for (let i = 0; i <= ROAD_SEGS; i += 1) {
      const z = 8 - i * ROAD_STEP;
      const cx = roadOffsetX(z, curveVal);
      const v0 = i * 6;
      const v1 = v0 + 3;

      // Asphalt
      asphaltStrip.pos[v0] = cx - halfW;
      asphaltStrip.pos[v0 + 1] = 0;
      asphaltStrip.pos[v0 + 2] = z;
      asphaltStrip.pos[v1] = cx + halfW;
      asphaltStrip.pos[v1 + 1] = 0;
      asphaltStrip.pos[v1 + 2] = z;

      // Left kerb
      leftKerbStrip.pos[v0] = cx - halfW - kerbW;
      leftKerbStrip.pos[v0 + 1] = 0;
      leftKerbStrip.pos[v0 + 2] = z;
      leftKerbStrip.pos[v1] = cx - halfW + 0.05;
      leftKerbStrip.pos[v1 + 1] = 0;
      leftKerbStrip.pos[v1 + 2] = z;

      // Right kerb
      rightKerbStrip.pos[v0] = cx + halfW - 0.05;
      rightKerbStrip.pos[v0 + 1] = 0;
      rightKerbStrip.pos[v0 + 2] = z;
      rightKerbStrip.pos[v1] = cx + halfW + kerbW;
      rightKerbStrip.pos[v1 + 1] = 0;
      rightKerbStrip.pos[v1 + 2] = z;

      // Center racing guide strip (scrolling dashed white/asphalt pattern)
      centerLineStrip.pos[v0] = cx - 0.1;
      centerLineStrip.pos[v0 + 1] = 0;
      centerLineStrip.pos[v0 + 2] = z;
      centerLineStrip.pos[v1] = cx + 0.1;
      centerLineStrip.pos[v1 + 1] = 0;
      centerLineStrip.pos[v1 + 2] = z;

      // Scrolling alternating red/white F1 kerbs & dashed center strip
      const stripePhase = Math.floor((i * ROAD_STEP + distance) / 3.6);
      const isRed = ((stripePhase % 2) + 2) % 2 === 0;
      const kr = isRed ? 0.92 : 0.95;
      const kg = isRed ? 0.27 : 0.94;
      const kb = isRed ? 0.25 : 0.91;
      leftKerbStrip.cols[v0] = kr; leftKerbStrip.cols[v0 + 1] = kg; leftKerbStrip.cols[v0 + 2] = kb;
      leftKerbStrip.cols[v1] = kr; leftKerbStrip.cols[v1 + 1] = kg; leftKerbStrip.cols[v1 + 2] = kb;
      rightKerbStrip.cols[v0] = kr; rightKerbStrip.cols[v0 + 1] = kg; rightKerbStrip.cols[v0 + 2] = kb;
      rightKerbStrip.cols[v1] = kr; rightKerbStrip.cols[v1 + 1] = kg; rightKerbStrip.cols[v1 + 2] = kb;

      const isDash = ((Math.floor((i * ROAD_STEP + distance) / 5.0) % 2) + 2) % 2 === 0;
      const dr = isDash ? 0.96 : 0.11;
      const dg = isDash ? 0.94 : 0.15;
      const db = isDash ? 0.9 : 0.21;
      centerLineStrip.cols[v0] = dr; centerLineStrip.cols[v0 + 1] = dg; centerLineStrip.cols[v0 + 2] = db;
      centerLineStrip.cols[v1] = dr; centerLineStrip.cols[v1 + 1] = dg; centerLineStrip.cols[v1 + 2] = db;

      // Golden inside-apex clipping zone strip
      const apexInner = apexSign > 0 ? cx + halfW - 1.45 : cx - halfW + 0.15;
      const apexOuter = apexSign > 0 ? cx + halfW - 0.15 : cx - halfW + 1.45;
      apexGlowStrip.pos[v0] = apexInner;
      apexGlowStrip.pos[v0 + 1] = 0;
      apexGlowStrip.pos[v0 + 2] = z;
      apexGlowStrip.pos[v1] = apexOuter;
      apexGlowStrip.pos[v1 + 1] = 0;
      apexGlowStrip.pos[v1 + 2] = z;
    }

    asphaltStrip.geo.attributes.position.needsUpdate = true;
    leftKerbStrip.geo.attributes.position.needsUpdate = true;
    leftKerbStrip.geo.attributes.color.needsUpdate = true;
    rightKerbStrip.geo.attributes.position.needsUpdate = true;
    rightKerbStrip.geo.attributes.color.needsUpdate = true;
    centerLineStrip.geo.attributes.position.needsUpdate = true;
    centerLineStrip.geo.attributes.color.needsUpdate = true;
    apexGlowStrip.geo.attributes.position.needsUpdate = true;
    apexGlowStrip.mesh.visible = inCorner;
  };

  const resetRun = () => {
    score = 0;
    passes = 0;
    distance = 0;
    ersCharge = 1.0;
    speedKmh = 280;
    carState.x = 0;
    carState.vx = 0;
    carState.targetX = 0;
    if (scoreEl) scoreEl.textContent = "0";
    if (passesEl) passesEl.textContent = "0";
    rivals.forEach((r, i) => {
      r.laneX = (i % 2 === 0 ? -1 : 1) * (1.8 + (i % 2) * 0.9);
      r.z = -30 - i * 32;
      r.passed = false;
      r.collided = false;
    });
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
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(handleResize).observe(stage);
  window.addEventListener("resize", handleResize);

  // Controls wiring
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      started = true;
      if (bannerEl) bannerEl.classList.remove("visible");
      if (instructionsEl) {
        instructionsEl.innerHTML =
          mode === "aero"
            ? "<strong>Aero Test:</strong> Exaggerated streamlines &amp; live telemetry. Sweep the <em>Wing Setup</em> slider to feel low-drag top speed vs. high-downforce cornering grip inside dirty air!"
            : "<strong>Steer</strong> with Mouse, Touch, or <code>A</code>/<code>D</code> (Arrow keys). Tuck inside a rival's wake plume on straights for <strong>Slipstream + DRS</strong>, then dive into <strong>Clean Air</strong> before fast corners so dirty air doesn't kill your front downforce. Hold <strong>Click / Space</strong> for ERS Overtake!";
      }
      resetRun();
    });
  });

  if (startBtn) {
    startBtn.addEventListener("click", () => {
      ensureAudio();
      started = true;
      if (bannerEl) bannerEl.classList.remove("visible");
      resetRun();
    });
  }

  if (wingSlider) {
    wingSlider.addEventListener("input", (e) => {
      wingSetup = parseFloat(e.target.value) / 100;
      if (wingValueEl) wingValueEl.textContent = `${Math.round(wingSetup * 100)}%`;
    });
  }

  if (f1ColorInput) {
    f1ColorInput.addEventListener("input", (e) => {
      playerCar.liveryMat.color.set(e.target.value);
    });
  }

  if (ersBtn) {
    ersBtn.addEventListener("pointerdown", () => {
      ensureAudio();
      ersActive = true;
    });
    ersBtn.addEventListener("pointerup", () => (ersActive = false));
    ersBtn.addEventListener("pointerleave", () => (ersActive = false));
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      started = true;
      if (bannerEl) bannerEl.classList.remove("visible");
      resetRun();
    });
  }

  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    });
  }

  // Pointer & keyboard steering
  const mapPointerX = (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    return Math.max(-ROAD_HALF_W + 0.9, Math.min(ROAD_HALF_W - 0.9, nx * (ROAD_HALF_W - 0.4)));
  };

  canvas.addEventListener("pointermove", (e) => {
    carState.targetX = mapPointerX(e);
  });

  canvas.addEventListener("pointerdown", (e) => {
    ensureAudio();
    carState.targetX = mapPointerX(e);
    if (!started) {
      started = true;
      if (bannerEl) bannerEl.classList.remove("visible");
    }
    ersActive = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  const endPointer = (e) => {
    ersActive = false;
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", endPointer);

  window.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", " "].includes(e.key) && document.activeElement === document.body) {
      e.preventDefault();
    }
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (e.key === " " || e.key === "w" || e.key === "W" || e.key === "ArrowUp") {
      keys.space = true;
      if (!started) {
        started = true;
        if (bannerEl) bannerEl.classList.remove("visible");
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    if (e.key === " " || e.key === "w" || e.key === "W" || e.key === "ArrowUp") keys.space = false;
  });

  if (bannerEl) bannerEl.classList.add("visible");
  resetRun();

  const clock = new THREE.Clock();

  const animate = () => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (keys.left) carState.targetX = Math.max(-ROAD_HALF_W + 0.9, carState.targetX - dt * 11.5);
    if (keys.right) carState.targetX = Math.min(ROAD_HALF_W - 0.9, carState.targetX + dt * 11.5);
    if (!started) {
      carState.targetX = Math.sin(t * 0.75) * 2.4;
    }

    const curve = getCurveAtDist(distance);
    const inCorner = Math.abs(curve) > 0.16;

    // Check whether player is inside any rival's trailing wake plume
    let inWake = false;
    for (let i = 0; i < rivals.length; i += 1) {
      const r = rivals[i];
      if (r.z < -2.2 && r.z > -22.5 && Math.abs(carState.x - r.laneX) < 1.55) {
        inWake = true;
        break;
      }
    }

    // Core F1 Aero Physics: Slipstream on straights vs. Dirty-Air downforce loss in corners!
    const isSlipstream = inWake && !inCorner;
    const isDirtyCorner = inWake && inCorner;

    const targetDownforce = isDirtyCorner
      ? 42 + wingSetup * 22
      : inCorner
      ? 86 + wingSetup * 14
      : 94 + wingSetup * 6;
    downforcePct += (targetDownforce - downforcePct) * 0.12;

    const wantsErs = (ersActive || keys.space) && ersCharge > 0.04 && started;
    if (wantsErs) {
      ersCharge = Math.max(0, ersCharge - dt * 0.36);
    } else {
      ersCharge = Math.min(1, ersCharge + dt * (isSlipstream ? 0.34 : 0.09));
    }
    if (ersBar) ersBar.style.width = `${Math.round(ersCharge * 100)}%`;

    // Target speed in km/h (Low drag setup boosts straight speed; Slipstream & ERS surge!)
    let targetSpeed = 296 - wingSetup * 26;
    if (isSlipstream) targetSpeed += 44;
    if (wantsErs) targetSpeed += 38;
    if (isDirtyCorner) targetSpeed -= 18;
    if (!started) targetSpeed = 235;
    speedKmh += (targetSpeed - speedKmh) * 0.08;

    const worldSpeed = speedKmh * 0.175;
    distance += worldSpeed * dt;

    // Lateral steering + realistic cornering centrifugal push & dirty-air understeer!
    const gripFactor = 0.55 + (downforcePct / 100) * 0.65 + wingSetup * 0.25;
    const centrifugalPush = -curve * (speedKmh / 290) * (1.95 / gripFactor);
    const aeroShake = isDirtyCorner ? Math.sin(t * 36) * 0.45 : 0;

    carState.vx += ((carState.targetX - carState.x) * (12.5 * gripFactor) + centrifugalPush * 5.2 + aeroShake - carState.vx * 6.2) * dt;
    carState.x += carState.vx * dt;

    // Soft barrier clamp
    const limitX = ROAD_HALF_W - 0.85;
    if (Math.abs(carState.x) > limitX) {
      carState.x = Math.sign(carState.x) * limitX;
      carState.vx *= -0.25;
      speedKmh = Math.max(195, speedKmh - 14);
    }

    // Update player F1 car transform & DRS rear wing flap
    playerCar.group.position.set(carState.x, 0, 0);
    const targetYaw = -carState.vx * 0.032 + curve * 0.06;
    carState.yaw += (targetYaw - carState.yaw) * 0.16;
    playerCar.group.rotation.set(0, carState.yaw, -carState.vx * 0.014);

    // DRS opens during Slipstream or ERS!
    const drsOpen = isSlipstream || wantsErs;
    const targetFlapRot = drsOpen ? 0.58 : 0.05;
    playerCar.drsFlap.rotation.x += (targetFlapRot - playerCar.drsFlap.rotation.x) * 0.22;
    if (playerCar.ersGlow) {
      playerCar.ersGlow.material.opacity = wantsErs ? 0.78 : isSlipstream ? 0.35 : 0;
      playerCar.ersGlow.scale.setScalar(wantsErs ? 1.25 : 0.85);
    }

    // Dynamic chase camera FOV & subtle banking
    const targetFov = wantsErs ? 75 : isSlipstream ? 69 : 59;
    camera.fov += (targetFov - camera.fov) * 0.1;
    camera.updateProjectionMatrix();
    camera.position.x += (carState.x * 0.58 - camera.position.x) * 0.1;
    camera.lookAt(carState.x * 0.45 + roadOffsetX(-22, curve) * 0.38, 0.85, -22);

    // Bend road ribbon & scroll overhead DRS gantries
    updateRoadGeometry(curve);
    for (let i = 0; i < gantries.length; i += 1) {
      const g = gantries[i];
      g.position.z += worldSpeed * dt;
      if (g.position.z > 10) g.position.z -= 144;
      g.position.x = roadOffsetX(g.position.z, curve);
    }

    // Update rival F1 cars, wake colors, overtakes & collisions
    for (let i = 0; i < rivals.length; i += 1) {
      const r = rivals[i];
      const rivalSpeed = worldSpeed * r.speedRel;
      r.z += (worldSpeed - rivalSpeed) * dt;
      const rx = roadOffsetX(r.z, curve) + r.laneX;
      r.car.group.position.set(rx, 0, r.z);
      r.car.group.rotation.y = curve * 0.08;

      // Wake plume color shifts: warm amber on straights (Slipstream!), crimson-cyan in corners (Dirty Air!)
      const wakeHex = inCorner ? 0xff5a5f : 0xf6a149;
      r.wake.coneMat.color.setHex(wakeHex);
      r.wake.coneMat.opacity = mode === "aero" ? 0.28 : 0.17;
      r.wake.wakeRings.forEach((wr) => {
        wr.mat.color.setHex(inCorner ? 0xff6b6b : 0x57c7e5);
        wr.mesh.rotation.z = t * (3.2 + wr.offset * 0.6);
        wr.mesh.position.x = Math.sin(t * 5 + wr.offset) * (inCorner ? 0.26 : 0.1);
      });

      // Check clean overtake or bump
      if (started && !r.collided && Math.abs(r.z) < 2.2 && Math.abs(carState.x - r.laneX) < 1.35) {
        r.collided = true;
        speedKmh = Math.max(185, speedKmh - 42);
        carState.vx += (carState.x >= r.laneX ? 1 : -1) * 7.5;
        showCallout("WHEEL BUMP!");
        playChime([160, 110], 0.22);
      }

      if (started && !r.passed && r.z > 2.4) {
        r.passed = true;
        passes += 1;
        score += 250;
        ersCharge = Math.min(1, ersCharge + 0.25);
        if (passesEl) passesEl.textContent = String(passes);
        showCallout("OVERTAKE +250!");
        playChime([523.25, 659.25, 783.99], 0.28);
      }

      if (r.z > 14) {
        let farthest = -115;
        for (let j = 0; j < rivals.length; j += 1) {
          if (rivals[j].z < farthest) farthest = rivals[j].z;
        }
        r.z = farthest - (26 + Math.random() * 14);
        r.laneX = (Math.random() - 0.5) * (ROAD_HALF_W * 1.45);
        r.passed = false;
        r.collided = false;
      }
    }

    // Golden inside-apex bonus when cleanly clipping corner kerb!
    apexCooldown = Math.max(0, apexCooldown - dt);
    if (started && inCorner && !isDirtyCorner && apexCooldown <= 0) {
      const apexSide = curve > 0 ? 1 : -1;
      const distFromInside = apexSide > 0 ? ROAD_HALF_W - carState.x : carState.x + ROAD_HALF_W;
      if (distFromInside < 2.0) {
        apexCooldown = 2.6;
        score += 150;
        ersCharge = Math.min(1, ersCharge + 0.22);
        showCallout("PERFECT APEX +150!");
        playChime([587.33, 880], 0.22);
      }
    }

    // Passive score accumulation while driving fast
    if (started) {
      score += Math.round(speedKmh * dt * 0.12);
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("slipstreamApex3dBest", String(bestScore));
        if (bestEl) bestEl.textContent = String(bestScore);
      }
      if (scoreEl) scoreEl.textContent = String(score);
    }

    // Update 3D airflow streamlines
    streamMat.color.setHex(isDirtyCorner ? 0xff7070 : isSlipstream || wantsErs ? 0xffd09c : 0x8ee2f8);
    streamMat.opacity = mode === "aero" ? 0.82 : isSlipstream || wantsErs ? 0.72 : 0.45;
    for (let i = 0; i < STREAM_COUNT; i += 1) {
      const i3 = i * 3;
      streamPos[i3 + 2] += worldSpeed * dt * (wantsErs ? 1.55 : 1.15);
      if (isDirtyCorner) {
        streamPos[i3] += Math.sin(t * 14 + i) * dt * 2.4;
      }
      if (streamPos[i3 + 2] > 10) {
        const nz = -95 - Math.random() * 20;
        streamPos[i3] = roadOffsetX(nz, curve) + (Math.random() - 0.5) * 14;
        streamPos[i3 + 1] = 0.2 + Math.random() * 3.8;
        streamPos[i3 + 2] = nz;
      }
    }
    streamGeo.attributes.position.needsUpdate = true;

    // Update Telemetry HUD & Aero State Badge
    if (speedEl) speedEl.textContent = `${Math.round(speedKmh)} km/h`;
    if (downforceEl) downforceEl.textContent = `${Math.round(downforcePct)}%`;

    if (aeroBadge) {
      aeroBadge.classList.remove("clean", "slipstream", "dirty");
      if (isDirtyCorner) {
        aeroBadge.classList.add("dirty");
        aeroBadge.textContent = "DIRTY AIR · LOW DF";
      } else if (isSlipstream) {
        aeroBadge.classList.add("slipstream");
        aeroBadge.textContent = "SLIPSTREAM + DRS";
      } else if (wantsErs) {
        aeroBadge.classList.add("slipstream");
        aeroBadge.textContent = "ERS OVERTAKE";
      } else {
        aeroBadge.classList.add("clean");
        aeroBadge.textContent = "CLEAN AIR";
      }
    }

    renderer.render(scene, camera);
  };

  animate();
})();
