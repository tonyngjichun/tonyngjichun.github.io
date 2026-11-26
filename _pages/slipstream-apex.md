---
layout: page
title: Slipstream Apex 3D
permalink: /slipstream-apex/
description: "Formula 1 aerodynamics meets 3D arcade racing: harvest slipstream tow on straights, then peel out of turbulent dirty air before corners to keep front downforce."
meta_description: Interactive 3D WebGL Formula 1 slipstream and dirty-air aerodynamics game by Tony Ng.
nav: false
---

<section class="game-wrapper game-wrapper-3d">
  <div class="game-top-bar">
    <div class="game-switcher" aria-label="Fun Corner games">
      <a href="{{ '/play/' | relative_url }}">Diffusion Sculpt</a>
      <a href="{{ '/attribution-galaxy/' | relative_url }}">Attribution Galaxy</a>
      <a href="{{ '/wake-vortex/' | relative_url }}">Wake Vortex</a>
      <a class="active" href="{{ '/slipstream-apex/' | relative_url }}">Slipstream Apex</a>
    </div>
    <div class="game-mode-pills" role="group" aria-label="Race mode">
      <button type="button" class="game-pill active" id="modeRace" data-mode="race">Grand Prix Run</button>
      <button type="button" class="game-pill" id="modeAero" data-mode="aero">Aero Test</button>
    </div>
  </div>

  <p class="game-instructions" id="f1Instructions">
    <strong>Steer</strong> with Mouse, Touch, or <code>A</code>/<code>D</code> (Arrow keys). Tuck inside a rival's wake plume on straights for <strong>Slipstream + DRS</strong>, then dive into <strong>Clean Air</strong> before fast corners so dirty air doesn't kill your front downforce. Hold <strong>Click / Space</strong> for ERS Overtake!
  </p>

  <div class="game-stage" id="f1Stage">
    <canvas id="f1Canvas" class="game-canvas game-canvas-3d"></canvas>

    <div class="game-hud game-hud-top">
      <div class="hud-chip">
        <span class="hud-label">Speed</span>
        <strong id="f1Speed">280 km/h</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Downforce</span>
        <strong id="f1Downforce">100%</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Score</span>
        <strong id="f1Score">0</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Passes</span>
        <strong id="f1Passes">0</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Best</span>
        <strong id="f1Best">0</strong>
      </div>
    </div>

    <div class="hud-aero-badge clean" id="f1AeroBadge" aria-live="polite">CLEAN AIR</div>
    <div class="hud-callout" id="f1Callout" aria-live="polite"></div>

    <div class="game-hud-progress" aria-hidden="true">
      <div class="game-hud-progress-fill" id="ersBar" style="width: 100%;"></div>
    </div>

    <div class="game-banner" id="f1Banner" aria-live="polite">
      <span class="game-banner-kicker">FORMULA 1 AERODYNAMICS</span>
      <strong id="f1BannerTitle">Lights Out &amp; Away We Go</strong>
      <span id="f1BannerSub">Tow in slipstream on straights · Hunt clean air in corners · Clip golden apex kerbs</span>
      <button type="button" id="startRaceBtn" class="game-banner-btn">Start Grand Prix &rarr;</button>
    </div>

    <div class="game-hud-hint" id="f1Hint">
      Steer: Mouse / Touch / A-D · ERS Boost: Hold Click or Space
    </div>
  </div>

  <div class="game-controls game-controls-3d">
    <div class="game-control">
      <label for="wingSlider">Wing setup (Drag ↔ Grip)</label>
    </div>
    <div class="game-control game-control-slider">
      <input id="wingSlider" class="game-slider" type="range" min="0" max="100" value="50">
    </div>
    <div class="game-control game-control-value">
      <span id="wingValue">50%</span>
    </div>

    <div class="game-control game-control-upload">
      <label for="f1Color">Livery color</label>
      <input id="f1Color" type="color" value="#f6a149">
    </div>

    <div class="game-control game-control-actions">
      <button id="ersBtn" type="button">ERS Overtake</button>
      <button id="resetRaceBtn" type="button" class="secondary-btn">Restart Run</button>
      <button id="soundToggleF1" type="button" class="secondary-btn" aria-pressed="true">Sound: On</button>
    </div>
  </div>
</section>

<script type="module" src="{{ '/assets/js/slipstream_game.js?v=3d5' | relative_url }}"></script>
