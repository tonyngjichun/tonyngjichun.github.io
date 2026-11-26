---
layout: page
title: Diffusion Sculpt 3D
permalink: /play/
description: Sculpt hidden 3D latent geometries out of Gaussian noise using a 3D denoising beam, or watch flow matching converge automatically.
meta_description: Interactive 3D WebGL diffusion point-cloud denoising game by Tony Ng.
nav: false
---

<section class="game-wrapper game-wrapper-3d">
  <div class="game-top-bar">
    <div class="game-switcher" aria-label="Fun Corner games">
      <a class="active" href="{{ '/play/' | relative_url }}">Diffusion Sculpt</a>
      <a href="{{ '/attribution-galaxy/' | relative_url }}">Attribution Galaxy</a>
      <a href="{{ '/wake-vortex/' | relative_url }}">Wake Vortex</a>
      <a href="{{ '/slipstream-apex/' | relative_url }}">Slipstream Apex</a>
    </div>
    <div class="game-mode-pills" role="group" aria-label="Interaction mode">
      <button type="button" class="game-pill active" id="modeBrush" data-mode="brush">Denoise Brush</button>
      <button type="button" class="game-pill" id="modeOrbit" data-mode="orbit">Orbit Camera</button>
    </div>
  </div>

  <p class="game-instructions">
    <strong>Drag</strong> to sweep away 3D Gaussian noise and reveal the hidden shape (right-drag or switch to <em>Orbit Camera</em> to spin 360°). Scroll to add/remove global noise, or hit <strong>Auto-Denoise</strong> to watch reverse diffusion solve it.
  </p>

  <div class="game-stage" id="diffusionStage">
    <canvas id="diffusionCanvas" class="game-canvas game-canvas-3d"></canvas>

    <div class="game-hud game-hud-top">
      <div class="hud-chip">
        <span class="hud-label">Latent Shape</span>
        <strong id="shapeName">Torus Knot</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Denoised</span>
        <strong id="denoisePct">0%</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Solved</span>
        <strong id="solvedCount">0</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Time</span>
        <strong id="solveTimer">0.0s</strong>
      </div>
    </div>

    <div class="game-hud-progress" aria-hidden="true">
      <div class="game-hud-progress-fill" id="denoiseBar"></div>
    </div>

    <div class="game-banner game-banner-toast" id="convergeBanner" aria-live="polite">
      <div class="game-banner-toast-text">
        <span class="game-banner-kicker">CONVERGED</span>
        <strong id="convergeTitle">Torus Knot Restored!</strong>
        <span id="convergeSub">Solved in 0.0s</span>
      </div>
      <div class="game-banner-toast-actions">
        <button type="button" id="nextShapeBtn" class="game-banner-btn">Next Shape &rarr;</button>
        <button type="button" id="dismissBannerBtn" class="game-banner-close" aria-label="Admire sculpture">&times;</button>
      </div>
    </div>

    <div class="game-hud-hint" id="diffusionHint">
      Drag to denoise · Right-drag to orbit · Scroll for noise t
    </div>
  </div>

  <div class="game-presets" role="group" aria-label="3D target sculptures">
    <button type="button" class="preset-btn active" data-shape="torus">Torus Knot</button>
    <button type="button" class="preset-btn" data-shape="jet">Origami Jet</button>
    <button type="button" class="preset-btn" data-shape="helix">Double Helix</button>
    <button type="button" class="preset-btn" data-shape="saturn">Saturn Rings</button>
    <button type="button" class="preset-btn" data-shape="neural">Neural Core</button>
  </div>

  <div class="game-controls game-controls-3d">
    <div class="game-control">
      <label for="noiseSlider">Global noise (t)</label>
    </div>
    <div class="game-control game-control-slider">
      <input id="noiseSlider" class="game-slider" type="range" min="0" max="100" value="95">
    </div>
    <div class="game-control game-control-value">
      <span id="noiseValue">0.95</span>
    </div>

    <div class="game-control">
      <label for="brushSlider">Brush radius</label>
    </div>
    <div class="game-control game-control-slider">
      <input id="brushSlider" class="game-slider" type="range" min="15" max="100" value="48">
    </div>
    <div class="game-control game-control-value">
      <span id="brushValue">48</span>
    </div>

    <div class="game-control game-control-upload">
      <label for="imageUpload">3D photo relief</label>
      <input id="imageUpload" type="file" accept="image/*">
    </div>

    <div class="game-control game-control-actions">
      <button id="autoDenoiseBtn" type="button">Auto-Denoise (ODE)</button>
      <button id="resetNoise" type="button" class="secondary-btn">Re-noise</button>
      <button id="soundToggleDiff" type="button" class="secondary-btn" aria-pressed="true">Sound: On</button>
    </div>
  </div>
</section>

<script type="module" src="{{ '/assets/js/diffusion_game.js?v=3d2' | relative_url }}"></script>
