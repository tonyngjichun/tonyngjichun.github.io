---
layout: page
title: Attribution Galaxy 3D
permalink: /attribution-galaxy/
description: Trace which training and inference-context sources shaped a generated 3D artifact, or mute sources in Counterfactual Lab to watch attribution live.
meta_description: Interactive 3D WebGL data attribution and counterfactual influence game by Tony Ng.
nav: false
---

<section class="game-wrapper game-wrapper-3d">
  <div class="game-top-bar">
    <div class="game-switcher" aria-label="Fun Corner games">
      <a href="{{ '/play/' | relative_url }}">Diffusion Sculpt</a>
      <a class="active" href="{{ '/attribution-galaxy/' | relative_url }}">Attribution Galaxy</a>
      <a href="{{ '/wake-vortex/' | relative_url }}">Wake Vortex</a>
      <a href="{{ '/slipstream-apex/' | relative_url }}">Slipstream Apex</a>
    </div>
    <div class="game-mode-pills" role="group" aria-label="Game mode">
      <button type="button" class="game-pill active" id="modeTrace" data-mode="trace">Trace Challenge</button>
      <button type="button" class="game-pill" id="modeUnlearn" data-mode="unlearn">Counterfactual Lab</button>
    </div>
  </div>

  <p class="game-instructions" id="attrInstructions">
    Inspect the central <strong>Generated 3D Artifact</strong> and click the <strong>3 orbiting data &amp; context sources</strong> whose visual motifs shaped it. Drag empty space to orbit 360°, or switch to <em>Counterfactual Lab</em> to mute training/inference sources and watch the sculpture morph live.
  </p>

  <div class="game-stage" id="attrStage">
    <canvas id="attrCanvas" class="game-canvas game-canvas-3d"></canvas>

    <div class="game-hud game-hud-top">
      <div class="hud-chip">
        <span class="hud-label" id="attrMetric1Label">Picks</span>
        <strong id="attrMetric1">0 / 3</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label" id="attrMetric2Label">Score</span>
        <strong id="attrMetric2">0</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label" id="attrMetric3Label">Streak</span>
        <strong id="attrMetric3">0</strong>
      </div>
      <div class="hud-chip">
        <span class="hud-label">Best</span>
        <strong id="attrBest">0</strong>
      </div>
    </div>

    <div class="hud-hover-pill" id="attrHoverPill" aria-live="polite">
      Hover an orbiting cluster to inspect its training motif
    </div>

    <div class="game-hud-progress" aria-hidden="true">
      <div class="game-hud-progress-fill" id="attrProgressBar"></div>
    </div>

    <div class="game-banner game-banner-toast" id="attrToast" aria-live="polite">
      <div class="game-banner-toast-text">
        <span class="game-banner-kicker" id="attrToastKicker">PROVENANCE REVEALED</span>
        <strong id="attrToastTitle">3 / 3 Exact Attribution!</strong>
        <span id="attrToastSub">Influence beams unlocked · Orbit to inspect weights</span>
      </div>
      <div class="game-banner-toast-actions">
        <button type="button" id="nextArtifactBtn" class="game-banner-btn">Next Artifact &rarr;</button>
        <button type="button" id="dismissAttrToast" class="game-banner-close" aria-label="Close summary">&times;</button>
      </div>
    </div>

    <div class="game-hud-hint" id="attrHint">
      Click 3 orbiting clusters · Drag background to orbit 360° · Scroll to zoom
    </div>
  </div>

  <div class="attr-cluster-chips" id="attrClusterChips" aria-label="Training data clusters"></div>

  <div class="game-controls game-controls-3d">
    <div class="game-control game-control-actions">
      <button id="checkAttrBtn" type="button">Verify Attribution</button>
      <button id="newArtifactBtn" type="button" class="secondary-btn">New Artifact</button>
      <button id="restoreAllBtn" type="button" class="secondary-btn" style="display:none;">Restore All Clusters</button>
      <button id="soundToggleAttr" type="button" class="secondary-btn" aria-pressed="true">Sound: On</button>
    </div>
  </div>
</section>

<script type="module" src="{{ '/assets/js/attribution_game.js?v=3d7' | relative_url }}"></script>
