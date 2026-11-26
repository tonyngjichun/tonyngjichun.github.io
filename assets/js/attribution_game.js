import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

(() => {
  const canvas = document.getElementById("attrCanvas");
  const stage = document.getElementById("attrStage");
  if (!canvas || !stage) return;

  // DOM references
  const metric1Label = document.getElementById("attrMetric1Label");
  const metric1El = document.getElementById("attrMetric1");
  const metric2Label = document.getElementById("attrMetric2Label");
  const metric2El = document.getElementById("attrMetric2");
  const metric3Label = document.getElementById("attrMetric3Label");
  const metric3El = document.getElementById("attrMetric3");
  const bestEl = document.getElementById("attrBest");
  const hoverPill = document.getElementById("attrHoverPill");
  const progressBar = document.getElementById("attrProgressBar");
  const toastEl = document.getElementById("attrToast");
  const toastKicker = document.getElementById("attrToastKicker");
  const toastTitle = document.getElementById("attrToastTitle");
  const toastSub = document.getElementById("attrToastSub");
  const nextArtifactBtn = document.getElementById("nextArtifactBtn");
  const dismissToastBtn = document.getElementById("dismissAttrToast");
  const instructionsEl = document.getElementById("attrInstructions");
  const hintEl = document.getElementById("attrHint");

  const chipsWrap = document.getElementById("attrClusterChips");
  const checkBtn = document.getElementById("checkAttrBtn");
  const newArtifactBtn = document.getElementById("newArtifactBtn");
  const restoreAllBtn = document.getElementById("restoreAllBtn");
  const soundToggle = document.getElementById("soundToggleAttr");
  const modeButtons = document.querySelectorAll(".game-pill[data-mode]");

  // WebGL setup with clean fallback
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (err) {
    stage.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#f4efe7;padding:2rem;text-align:center;">WebGL is unavailable in this browser. Enable hardware acceleration to play Attribution Galaxy 3D.</div>`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x070e17, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070e17, 0.032);

  const camera = new THREE.PerspectiveCamera(46, 16 / 10, 0.1, 100);

  // Lighting
  scene.add(new THREE.HemisphereLight(0xbbe0ff, 0x162230, 0.9));
  const keyLight = new THREE.DirectionalLight(0xffd7a8, 1.45);
  keyLight.position.set(8, 12, 9);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x57c7e5, 0.75);
  fillLight.position.set(-9, -6, -8);
  scene.add(fillLight);

  // Subtle Web Audio synthesizer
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

  const playTone = (freq, dur = 0.18, type = "sine", vol = 0.05) => {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.03);
  };

  const playWinChord = (hits) => {
    const notes = hits === 3 ? [392, 493.88, 587.33, 783.99] : hits === 2 ? [349.23, 440, 523.25] : [261.63, 293.66];
    notes.forEach((f, idx) => {
      setTimeout(() => playTone(f, 0.55, "triangle", 0.055), idx * 65);
    });
  };

  // Ambient cosmic starfield + tilted orbital track ring
  const starCount = 460;
  const starArr = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const r = 12 + Math.random() * 20;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    starArr[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starArr[i * 3 + 1] = r * Math.cos(ph);
    starArr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starArr, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9bb7d4, size: 0.07, transparent: true, opacity: 0.45 })));

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.55, 0.014, 12, 120),
    new THREE.MeshBasicMaterial({ color: 0xf6a149, transparent: true, opacity: 0.18 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  scene.add(orbitRing);

  // 8 Training Data Concept Clusters: each creates a distinct visual motif on the center artifact
  const CLUSTERS = [
    { id: "crystals", name: "Cyan Crystals", color: "#57c7e5", hex: 0x57c7e5, hint: "Sharp faceted cyan crystal shards" },
    { id: "rings", name: "Solar Rings", color: "#f6a149", hex: 0xf6a149, hint: "Tilted golden planetary rings" },
    { id: "ribbons", name: "Coral Knot", color: "#ff6f61", hex: 0xff6f61, hint: "Looped coral torus-knot core" },
    { id: "helix", name: "Emerald Helix", color: "#2ecc71", hex: 0x2ecc71, hint: "Twisting vertical emerald strands" },
    { id: "spikes", name: "Origami Spikes", color: "#ffd166", hex: 0xffd166, hint: "Radial golden star-burst cones" },
    { id: "lattice", name: "Indigo Cage", color: "#7c83fd", hex: 0x7c83fd, hint: "Outer geodesic wireframe cage" },
    { id: "embers", name: "Ember Halo", color: "#ff9234", hex: 0xff9234, hint: "Swirling orange firefly particle cloud" },
    { id: "waves", name: "Violet Ripples", color: "#c77dff", hex: 0xc77dff, hint: "Stacked pulsating violet wave rings" },
  ];

  // Helper: build distinct 3D motif mesh (used both for the orbiting cluster icon & on the central Generated Artifact!)
  const buildMotifGroup = (clusterId, hex, isCenter) => {
    const g = new THREE.Group();
    const s = isCenter ? 1.0 : 0.44;

    if (clusterId === "crystals") {
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.35, flatShading: true });
      const count = isCenter ? 10 : 5;
      for (let i = 0; i < count; i += 1) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry((isCenter ? 0.42 : 0.36) * s, 0), mat);
        const a = (i / count) * Math.PI * 2;
        const elev = (i % 2 === 0 ? 1 : -1) * (isCenter ? 0.55 : 0.22);
        const rad = isCenter ? 1.05 : 0.22;
        shard.position.set(Math.cos(a) * rad, elev, Math.sin(a) * rad);
        shard.scale.set(0.65, 1.55, 0.65);
        shard.lookAt(0, 0, 0);
        g.add(shard);
      }
    } else if (clusterId === "rings") {
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.55 });
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.72 * s, 0.065 * s, 14, 64), mat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.38 * s, 0.04 * s, 12, 56), mat);
      r1.rotation.set(1.18, 0.35, 0);
      r2.rotation.set(-1.02, -0.45, 0.3);
      g.add(r1, r2);
    } else if (clusterId === "ribbons") {
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.3, roughness: 0.32, metalness: 0.22 });
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.92 * s, 0.22 * s, 84, 14, 2, 3), mat);
      g.add(knot);
    } else if (clusterId === "helix") {
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.25 });
      const beads = isCenter ? 28 : 14;
      const beadGeo = new THREE.SphereGeometry(0.11 * s, 10, 10);
      for (let i = 0; i < beads; i += 1) {
        const t = (i / (beads - 1)) * 2 - 1;
        const a = t * Math.PI * 2.2;
        const r = (isCenter ? 0.92 : 0.72) * s;
        const b1 = new THREE.Mesh(beadGeo, mat);
        b1.position.set(Math.cos(a) * r, t * 1.65 * s, Math.sin(a) * r);
        const b2 = new THREE.Mesh(beadGeo, mat);
        b2.position.set(Math.cos(a + Math.PI) * r, t * 1.65 * s, Math.sin(a + Math.PI) * r);
        g.add(b1, b2);
      }
    } else if (clusterId === "spikes") {
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.3, roughness: 0.24, metalness: 0.4, flatShading: true });
      const coneGeo = new THREE.ConeGeometry(0.18 * s, 1.35 * s, 4);
      const dirs = [
        [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
        [0.7, 0.7, 0.7], [-0.7, 0.7, 0.7], [0.7, -0.7, 0.7], [-0.7, -0.7, 0.7],
        [0.7, 0.7, -0.7], [-0.7, 0.7, -0.7], [0.7, -0.7, -0.7], [-0.7, -0.7, -0.7],
      ];
      dirs.forEach(([dx, dy, dz]) => {
        const cone = new THREE.Mesh(coneGeo, mat);
        const v = new THREE.Vector3(dx, dy, dz).normalize();
        cone.position.copy(v).multiplyScalar(1.05 * s);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
        g.add(cone);
      });
    } else if (clusterId === "lattice") {
      const ico = new THREE.IcosahedronGeometry(1.62 * s, 1);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(ico),
        new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.88 })
      );
      g.add(wire);
    } else if (clusterId === "embers") {
      const n = isCenter ? 280 : 80;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1) {
        const r = (isCenter ? 1.25 : 0.85) * s + Math.random() * 0.75 * s;
        const a = Math.random() * Math.PI * 2;
        const y = (Math.random() - 0.5) * 1.9 * s;
        arr[i * 3] = Math.cos(a) * r;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = Math.sin(a) * r;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const pts = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ color: hex, size: isCenter ? 0.14 : 0.1, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      g.add(pts);
    } else {
      // "waves": stacked pulsating violet wave discs
      const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending });
      [-0.62, 0, 0.62].forEach((yy, idx) => {
        const rad = (idx === 1 ? 1.75 : 1.28) * s;
        const disc = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.045 * s, 10, 56), mat);
        disc.rotation.x = Math.PI / 2;
        disc.position.y = yy * s;
        g.add(disc);
      });
    }

    return g;
  };

  // Central Generated 3D Artifact container
  const centerGroup = new THREE.Group();
  scene.add(centerGroup);

  // Neutral smooth core pearl at center
  const baseCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.68, 3),
    new THREE.MeshStandardMaterial({ color: 0x1b2d42, emissive: 0x0e1d2e, roughness: 0.35, metalness: 0.45 })
  );
  centerGroup.add(baseCore);

  // Attach one toggleable/scalable motif layer per cluster on the central artifact
  const centerMotifs = {};
  CLUSTERS.forEach((c) => {
    const motif = buildMotifGroup(c.id, c.hex, true);
    motif.scale.setScalar(0.001);
    motif.visible = false;
    centerGroup.add(motif);
    centerMotifs[c.id] = { group: motif, currentScale: 0.001, targetScale: 0.001 };
  });

  // 8 Orbiting Training Cluster Nodes + Curved 3D Bezier Influence Beams
  const clusterNodes = [];
  const hitMeshes = [];
  const beams = [];

  CLUSTERS.forEach((c, idx) => {
    const angle = (idx / CLUSTERS.length) * Math.PI * 2;
    const nodeGroup = new THREE.Group();
    const x = Math.cos(angle) * 4.55;
    const z = Math.sin(angle) * 4.55;
    const y = Math.sin(angle * 2) * 0.65;
    nodeGroup.position.set(x, y, z);

    // Translucent node pedestal halo
    const haloMat = new THREE.MeshBasicMaterial({ color: c.hex, transparent: true, opacity: 0.24, side: THREE.DoubleSide });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 36), haloMat);
    nodeGroup.add(halo);

    // Selection ring (lights up bright amber/green when selected or verified)
    const selRingMat = new THREE.MeshBasicMaterial({ color: 0xffd09c, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const selRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 36), selRingMat);
    nodeGroup.add(selRing);

    // Distinct 3D mini-motif inside the node
    const icon = buildMotifGroup(c.id, c.hex, false);
    nodeGroup.add(icon);

    // Invisible click sphere for easy raycast picking
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.userData.clusterIndex = idx;
    nodeGroup.add(hitSphere);
    hitMeshes.push(hitSphere);

    scene.add(nodeGroup);

    // Curved 3D influence beam from cluster node -> center artifact
    const mid = new THREE.Vector3(x * 0.48, y + 1.15, z * 0.48);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y, z), mid, new THREE.Vector3(0, 0, 0));
    const curvePts = curve.getPoints(36);
    const beamGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    const beamMat = new THREE.LineBasicMaterial({ color: c.hex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
    const beamLine = new THREE.Line(beamGeo, beamMat);
    scene.add(beamLine);

    // Traveling energy pulse dot along each beam
    const pulseDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      new THREE.MeshBasicMaterial({ color: c.hex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
    );
    scene.add(pulseDot);

    clusterNodes.push({
      cluster: c,
      idx,
      angle,
      baseY: y,
      group: nodeGroup,
      icon,
      halo,
      haloMat,
      selRing,
      selRingMat,
    });
    beams.push({ curve, line: beamLine, mat: beamMat, dot: pulseDot, weight: 0, visible: false, phase: Math.random() });
  });

  // State
  let mode = "trace"; // "trace" | "unlearn"
  let activeWeights = new Array(CLUSTERS.length).fill(0);
  let mutedSet = new Set();
  let selectedSet = new Set();
  let revealed = false;
  let score = 0;
  let streak = 0;
  let bestScore = parseInt(localStorage.getItem("attrGalaxy3dBest") || "0", 10) || 0;
  if (bestEl) bestEl.textContent = String(bestScore);
  let hoveredIdx = -1;

  // Build interactive pill chips below stage (mirrors the 8 orbiting 3D nodes!)
  const chipButtons = [];
  if (chipsWrap) {
    chipsWrap.innerHTML = "";
    CLUSTERS.forEach((c, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "attr-chip-btn";
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<span class="attr-dot" style="background:${c.color}"></span><span class="attr-chip-name">${c.name}</span>`;
      btn.addEventListener("click", () => handleClusterClick(idx));
      btn.addEventListener("mouseenter", () => setHovered(idx));
      btn.addEventListener("mouseleave", () => setHovered(-1));
      chipsWrap.appendChild(btn);
      chipButtons.push(btn);
    });
  }

  const setHovered = (idx) => {
    hoveredIdx = idx;
    if (!hoverPill) return;
    if (idx < 0) {
      hoverPill.textContent =
        mode === "unlearn"
          ? "Click any orbiting source (or chip below) to mute its training/inference influence"
          : "Hover an orbiting source cluster to inspect its motif";
    } else {
      const c = CLUSTERS[idx];
      const wPct = Math.round(activeWeights[idx] * 100);
      if (mode === "unlearn" || revealed) {
        const status = mutedSet.has(idx) ? "MUTED" : `${wPct}% influence`;
        hoverPill.textContent = `${c.name}: ${c.hint} (${status})`;
      } else {
        hoverPill.textContent = `${c.name}: ${c.hint}`;
      }
    }
  };

  const syncCenterTargets = () => {
    let remainingInfluence = 0;
    let totalTruth = 0;
    let activeCount = 0;

    CLUSTERS.forEach((c, idx) => {
      const w = activeWeights[idx];
      totalTruth += w;
      const isMuted = mode === "unlearn" && mutedSet.has(idx);
      const eff = isMuted ? 0 : w;
      remainingInfluence += eff;
      if (eff > 0.01) activeCount += 1;

      const cm = centerMotifs[c.id];
      cm.targetScale = eff > 0.01 ? 0.72 + eff * 0.72 : 0.001;

      // Update influence beam visibility
      const showBeam = (mode === "unlearn" && eff > 0.01) || (mode === "trace" && revealed && w > 0.01);
      beams[idx].weight = eff;
      beams[idx].visible = showBeam;
    });

    if (mode === "unlearn") {
      const removedPct = totalTruth > 0 ? Math.round((1 - remainingInfluence / totalTruth) * 100) : 0;
      if (metric1Label) metric1Label.textContent = "Active Sources";
      if (metric1El) metric1El.textContent = String(activeCount);
      if (metric2Label) metric2Label.textContent = "Shift (Δ)";
      if (metric2El) metric2El.textContent = `${removedPct}%`;
      if (metric3Label) metric3Label.textContent = "Muted";
      if (metric3El) metric3El.textContent = String(mutedSet.size);
      if (progressBar) progressBar.style.width = `${removedPct}%`;
    } else {
      if (metric1Label) metric1Label.textContent = "Picks";
      if (metric1El) metric1El.textContent = `${selectedSet.size} / 3`;
      if (metric2Label) metric2Label.textContent = "Score";
      if (metric2El) metric2El.textContent = String(score);
      if (metric3Label) metric3Label.textContent = "Streak";
      if (metric3El) metric3El.textContent = String(streak);
      if (progressBar) progressBar.style.width = `${Math.round((selectedSet.size / 3) * 100)}%`;
    }
  };

  const syncChipsAndNodes = () => {
    CLUSTERS.forEach((c, idx) => {
      const btn = chipButtons[idx];
      const node = clusterNodes[idx];
      const isTruth = activeWeights[idx] > 0.01;
      const wPct = Math.round(activeWeights[idx] * 100);

      if (btn) {
        btn.classList.remove("selected", "correct", "wrong", "muted");
        const nameEl = btn.querySelector(".attr-chip-name");
        if (mode === "unlearn") {
          if (mutedSet.has(idx)) btn.classList.add("muted");
          else if (isTruth) btn.classList.add("selected");
          if (nameEl) nameEl.textContent = isTruth ? `${c.name} (${wPct}%)` : c.name;
        } else if (revealed) {
          if (isTruth) btn.classList.add("correct");
          else if (selectedSet.has(idx)) btn.classList.add("wrong");
          if (nameEl) nameEl.textContent = isTruth ? `${c.name} (${wPct}%)` : c.name;
        } else {
          if (selectedSet.has(idx)) btn.classList.add("selected");
          if (nameEl) nameEl.textContent = c.name;
        }
      }

      // Node visual feedback
      if (mode === "unlearn") {
        const isMuted = mutedSet.has(idx);
        node.icon.visible = !isMuted;
        node.haloMat.opacity = isMuted ? 0.08 : isTruth ? 0.55 : 0.16;
        node.selRingMat.color.setHex(c.hex);
        node.selRingMat.opacity = !isMuted && isTruth ? 0.85 : 0;
      } else if (revealed) {
        node.icon.visible = true;
        if (isTruth) {
          node.selRingMat.color.setHex(0x2ecc71);
          node.selRingMat.opacity = 0.95;
          node.haloMat.opacity = 0.55;
        } else if (selectedSet.has(idx)) {
          node.selRingMat.color.setHex(0xff5c5c);
          node.selRingMat.opacity = 0.85;
          node.haloMat.opacity = 0.25;
        } else {
          node.selRingMat.opacity = 0;
          node.haloMat.opacity = 0.14;
        }
      } else {
        node.icon.visible = true;
        node.selRingMat.color.setHex(0xffd09c);
        node.selRingMat.opacity = selectedSet.has(idx) ? 0.95 : 0;
        node.haloMat.opacity = selectedSet.has(idx) ? 0.5 : 0.22;
      }
    });
  };

  const generateNewArtifact = () => {
    activeWeights.fill(0);
    selectedSet.clear();
    mutedSet.clear();
    revealed = false;
    if (toastEl) toastEl.classList.remove("visible");

    const indices = CLUSTERS.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    if (mode === "trace") {
      const picks = indices.slice(0, 3);
      const raw = [0.46 + Math.random() * 0.08, 0.31 + Math.random() * 0.06, 0.19 + Math.random() * 0.05];
      const sum = raw[0] + raw[1] + raw[2];
      picks.forEach((ci, k) => {
        activeWeights[ci] = raw[k] / sum;
      });
    } else {
      // Unlearn Lab starts with 4 rich active training sources
      const picks = indices.slice(0, 4);
      const raw = [0.35, 0.28, 0.22, 0.15];
      picks.forEach((ci, k) => {
        activeWeights[ci] = raw[k];
      });
    }

    syncCenterTargets();
    syncChipsAndNodes();
    setHovered(-1);
  };

  const verifyAttribution = () => {
    if (mode !== "trace" || revealed || selectedSet.size === 0) return;
    revealed = true;

    let hits = 0;
    selectedSet.forEach((idx) => {
      if (activeWeights[idx] > 0.01) hits += 1;
    });

    if (hits === 3) {
      streak += 1;
      score += 300 * streak;
    } else if (hits === 2) {
      streak = 0;
      score += 120;
    } else if (hits === 1) {
      streak = 0;
      score += 40;
    } else {
      streak = 0;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem("attrGalaxy3dBest", String(bestScore));
      if (bestEl) bestEl.textContent = String(bestScore);
    }

    const truthNames = CLUSTERS.map((c, i) => ({ name: c.name, w: activeWeights[i] }))
      .filter((x) => x.w > 0.01)
      .sort((a, b) => b.w - a.w)
      .map((x) => `${x.name} (${Math.round(x.w * 100)}%)`)
      .join(" · ");

    if (toastKicker) toastKicker.textContent = hits === 3 ? "EXACT PROVENANCE!" : "PROVENANCE REVEALED";
    if (toastTitle) toastTitle.textContent = `${hits} / 3 Sources Traced`;
    if (toastSub) toastSub.textContent = truthNames;
    if (toastEl) toastEl.classList.add("visible");

    playWinChord(hits);
    syncCenterTargets();
    syncChipsAndNodes();
  };

  const handleClusterClick = (idx) => {
    ensureAudio();
    if (mode === "unlearn") {
      if (mutedSet.has(idx)) {
        mutedSet.delete(idx);
        playTone(523.25, 0.16, "sine", 0.045);
      } else {
        // If cluster wasn't active yet, activate it so users can also mix new sources in Unlearn Lab!
        if (activeWeights[idx] <= 0.01) {
          activeWeights[idx] = 0.25;
          // Renormalize active weights
          const s = activeWeights.reduce((a, b) => a + b, 0) || 1;
          for (let i = 0; i < activeWeights.length; i += 1) activeWeights[i] /= s;
          playTone(587.33, 0.16, "triangle", 0.045);
        } else {
          mutedSet.add(idx);
          playTone(220, 0.18, "sine", 0.045);
        }
      }
      syncCenterTargets();
      syncChipsAndNodes();
      setHovered(idx);
      return;
    }

    if (revealed) return;
    if (selectedSet.has(idx)) {
      selectedSet.delete(idx);
      playTone(310, 0.12, "sine", 0.04);
    } else if (selectedSet.size < 3) {
      selectedSet.add(idx);
      playTone(440 + selectedSet.size * 70, 0.14, "triangle", 0.045);
    }
    syncCenterTargets();
    syncChipsAndNodes();

    if (selectedSet.size === 3) {
      verifyAttribution();
    }
  };

  const switchMode = (newMode) => {
    mode = newMode;
    modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    if (checkBtn) checkBtn.style.display = mode === "trace" ? "" : "none";
    if (restoreAllBtn) restoreAllBtn.style.display = mode === "unlearn" ? "" : "none";
    if (instructionsEl) {
      instructionsEl.innerHTML =
        mode === "unlearn"
          ? "<strong>Counterfactual Lab:</strong> Click any active orbiting source to <em>mute</em> its training or inference-context influence and watch the generated 3D sculpture morph live, or click an inactive source to inject its motif!"
          : "Inspect the central <strong>Generated 3D Artifact</strong> and click the <strong>3 orbiting data &amp; context sources</strong> whose visual motifs shaped it. Drag empty space to orbit 360°, or switch to <em>Counterfactual Lab</em> to mute sources and watch the sculpture morph live.";
    }
    if (hintEl) {
      hintEl.textContent =
        mode === "unlearn"
          ? "Click sources to mute or inject motifs · Drag to orbit 360°"
          : "Click 3 orbiting sources · Drag background to orbit 360° · Scroll to zoom";
    }
    generateNewArtifact();
  };

  // Camera orbit & raycasting
  const orbit = {
    theta: 0.35,
    phi: 1.08,
    radius: 10.6,
    targetTheta: 0.35,
    targetPhi: 1.08,
    targetRadius: 10.6,
  };

  const raycaster = new THREE.Raycaster();
  const pointer = { down: false, dragged: false, lastX: 0, lastY: 0, ndcX: 0, ndcY: 0 };

  const pickClusterAt = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointer.ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: pointer.ndcX, y: pointer.ndcY }, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    return hits.length > 0 ? hits[0].object.userData.clusterIndex : -1;
  };

  canvas.addEventListener("pointerdown", (e) => {
    ensureAudio();
    pointer.down = true;
    pointer.dragged = false;
    pointer.lastX = e.clientX;
    pointer.lastY = e.clientY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  canvas.addEventListener("pointermove", (e) => {
    if (pointer.down) {
      const dx = e.clientX - pointer.lastX;
      const dy = e.clientY - pointer.lastY;
      if (Math.hypot(dx, dy) > 3) pointer.dragged = true;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      orbit.targetTheta -= dx * 0.0075;
      orbit.targetPhi = Math.max(0.42, Math.min(2.35, orbit.targetPhi - dy * 0.0065));
      canvas.style.cursor = "grabbing";
    } else {
      const idx = pickClusterAt(e.clientX, e.clientY);
      if (idx !== hoveredIdx) setHovered(idx);
      canvas.style.cursor = idx >= 0 ? "pointer" : "grab";
    }
  });

  const endPointer = (e) => {
    if (pointer.down && !pointer.dragged && e) {
      const idx = pickClusterAt(e.clientX, e.clientY);
      if (idx >= 0) handleClusterClick(idx);
    }
    pointer.down = false;
    canvas.style.cursor = "grab";
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      orbit.targetRadius = Math.max(6.4, Math.min(14.5, orbit.targetRadius + Math.sign(e.deltaY) * 0.55));
    },
    { passive: false }
  );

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

  // Button wiring
  modeButtons.forEach((b) => b.addEventListener("click", () => switchMode(b.dataset.mode)));
  if (checkBtn) checkBtn.addEventListener("click", verifyAttribution);
  if (newArtifactBtn) newArtifactBtn.addEventListener("click", generateNewArtifact);
  if (nextArtifactBtn) nextArtifactBtn.addEventListener("click", generateNewArtifact);
  if (dismissToastBtn) dismissToastBtn.addEventListener("click", () => toastEl && toastEl.classList.remove("visible"));
  if (restoreAllBtn) {
    restoreAllBtn.addEventListener("click", () => {
      mutedSet.clear();
      syncCenterTargets();
      syncChipsAndNodes();
    });
  }
  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    });
  }

  generateNewArtifact();

  const clock = new THREE.Clock();

  const animate = () => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (!pointer.down) {
      orbit.targetTheta += dt * 0.14;
    }
    orbit.theta += (orbit.targetTheta - orbit.theta) * 0.1;
    orbit.phi += (orbit.targetPhi - orbit.phi) * 0.1;
    orbit.radius += (orbit.targetRadius - orbit.radius) * 0.1;

    const sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      orbit.radius * sinPhi * Math.sin(orbit.theta),
      orbit.radius * Math.cos(orbit.phi),
      orbit.radius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(0, 0, 0);

    // Gentle rotation & counterfactual morphing of central generated artifact
    centerGroup.rotation.y = t * 0.45;
    centerGroup.rotation.x = Math.sin(t * 0.5) * 0.14;
    baseCore.rotation.z = -t * 0.3;

    CLUSTERS.forEach((c) => {
      const cm = centerMotifs[c.id];
      cm.currentScale += (cm.targetScale - cm.currentScale) * 0.1;
      if (cm.currentScale < 0.015) {
        cm.group.visible = false;
      } else {
        cm.group.visible = true;
        cm.group.scale.setScalar(cm.currentScale);
      }
    });

    // Animate orbiting nodes & influence beams
    clusterNodes.forEach((node, idx) => {
      node.group.position.y = node.baseY + Math.sin(t * 1.4 + idx) * 0.14;
      node.icon.rotation.y = t * 0.8 + idx;
      node.icon.rotation.x = Math.sin(t * 0.6 + idx) * 0.25;
      node.halo.lookAt(camera.position);
      node.selRing.lookAt(camera.position);

      const isHov = idx === hoveredIdx;
      const targetS = isHov ? 1.2 : 1.0;
      node.group.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), 0.16);

      const beam = beams[idx];
      const targetOpacity = beam.visible ? 0.32 + beam.weight * 0.65 : 0;
      beam.mat.opacity += (targetOpacity - beam.mat.opacity) * 0.12;
      if (beam.mat.opacity > 0.03) {
        beam.phase = (beam.phase + dt * (0.45 + beam.weight * 0.65)) % 1;
        beam.curve.getPoint(beam.phase, beam.dot.position);
        beam.dot.material.opacity = beam.mat.opacity;
        beam.dot.visible = true;
      } else {
        beam.dot.visible = false;
      }
    });

    renderer.render(scene, camera);
  };

  animate();
})();
