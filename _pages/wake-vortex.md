---
layout: page
title: Wake Vortex 3D
permalink: /wake-vortex/
description: Pilot a 3D origami paper plane through golden wind rings and swirling wake vortices, or switch to Vortex Lab to paint 3D eddies.
meta_description: Interactive 3D WebGL paper plane and wake vortex aerodynamics game by Tony Ng.
nav: false
---

<section class="game-wrapper game-wrapper-3d">
  <div class="game-top-bar">
    <div class="game-switcher" aria-label="Fun Corner games">
      <a href="{{ '/play/' | relative_url }}">Diffusion Sculpt</a>
      <a href="{{ '/attribution-galaxy/' | relative_url }}">Attribution Galaxy</a>
      <a class="active" href="{{ '/wake-vortex/' | relative_url }}">Wake Vortex</a>
      <a href="{{ '/slipstream-apex/' | relative_url }}">Slipstream Apex</a>
    </div>
    <div class="game-mode-pills" role="group" aria-label="Game mode">
      <button type="button" class="game-pill active" id="modeFlight" data-mode="flight">Flight Run</button>
      <button type="button" class="game-pill" id="modeLab" data-mode="lab">Vortex Lab</button>
    </div>
  </div>

  <p class="game-instructions" id="vortexInstructions">
    <strong>Move mouse / touch</strong> (or WASD / Arrows) to steer your 3D paper plane through golden rings. <strong>Hold Click / Space</strong> for Slipstream Boost, and watch out for cyan wake-vortex cores!
  </p>

  <div class="game-stage" id="vortexStage">
    <canvas id="vortexCanvas" class="game-canvas game-canvas-3d"></canvas>

    <div class="game-hud game-hud-top">
      <div class="hud-chip">
        <span class="hud-label">Score</span>
        <strong id="vortexScore">0</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Combo</span>
        <strong id="vortexCombo">x1</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Airspeed</span>
        <strong id="vortexSpeed">42 kt</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Best</span>
        <strong id="vortexBest">0</strong>
      </div>
    </div>

    <div class="game-hud-progress" aria-hidden="true">
      <div class="game-hud-progress-fill" id="boostBar" style="width: 100%;"></div>
    </div>

    <div class="game-banner" id="vortexBanner" aria-live="polite">
      <span class="game-banner-kicker">AERODYNAMIC RUN</span>
      <strong id="vortexBannerTitle">Ready for Takeoff</strong>
      <span id="vortexBannerSub">Fly through amber rings · Ride outer updrafts · Dodge vortex cores</span>
      <button type="button" id="startFlightBtn" class="game-banner-btn">Launch Flight &rarr;</button>
    </div>

    <div class="game-hud-hint" id="vortexHint">
      Steer: Mouse / Touch / WASD · Boost: Hold Click or Space
    </div>
  </div>

  <div class="game-controls game-controls-3d">
    <div class="game-control">
      <label for="turbulenceSlider">Turbulence</label>
    </div>
    <div class="game-control game-control-slider">
      <input id="turbulenceSlider" class="game-slider" type="range" min="0" max="100" value="35">
    </div>
    <div class="game-control game-control-value">
      <span id="turbulenceValue">35%</span>
    </div>

    <div class="game-control game-control-upload">
      <label for="planeColor">Plane color</label>
      <input id="planeColor" type="color" value="#f6a149">
    </div>

    <div class="game-control game-control-actions">
      <button id="boostBtn" type="button">Slipstream Boost</button>
      <button id="clearVortices" type="button" class="secondary-btn">Reset / Clear</button>
      <button id="soundToggleVortex" type="button" class="secondary-btn" aria-pressed="true">Sound: On</button>
    </div>
  </div>
</section>

<script type="module" src="{{ '/assets/js/wake_vortex.js?v=3d2' | relative_url }}"></script>
