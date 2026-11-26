---
layout: page
permalink: /publications/
title: Publications
description: Full list of papers and patents. See also my <a href="https://scholar.google.com/citations?user=P4S4IokAAAAJ&hl=en" target="_blank" rel="noopener noreferrer">Google Scholar profile</a>.
meta_description: Publications and patents by Tony Ng across CVPR, ECCV, NeurIPS, 3DV, and ACCV in generative AI, multimodal models, visual localization, and privacy.
years: [2026, 2023, 2022, 2021, 2020]
nav: true
nav_order: 2
---

<div class="publications">
  <div class="pub-filters" role="group" aria-label="Filter publications by topic">
    <button type="button" class="pub-filter-btn active" data-filter="all">All</button>
    <button type="button" class="pub-filter-btn" data-filter="generative">Generative &amp; Multimodal</button>
    <button type="button" class="pub-filter-btn" data-filter="localization">Localization &amp; 3D</button>
    <button type="button" class="pub-filter-btn" data-filter="privacy">Privacy</button>
  </div>

{% for y in page.years %}
  <div class="pub-year-group" data-year="{{ y }}">
    <h2 class="year">{{ y }}</h2>
    {% bibliography -f papers -q @*[year={{ y }}]* %}
  </div>
{% endfor %}

</div>
