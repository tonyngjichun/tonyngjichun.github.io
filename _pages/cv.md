---
layout: page
title: "CV"
permalink: /cv/
description: Structured HTML curriculum vitae, plus a <a href="/assets/pdf/Tony_NG_CV.pdf" target="_blank" rel="noopener noreferrer">downloadable PDF version</a>.
meta_description: Curriculum Vitae of Tony Ng, Senior Research Scientist at Google DeepMind, formerly Meta, Synthesia, and Imperial College London.
nav: true
nav_order: 3
---

<section class="cv-hero">
  <div>
    <h2>Curriculum Vitae</h2>
    <p>
      HTML CV updated April 2026 (downloadable PDF last exported February 2026).
    </p>
    <div class="cv-actions">
      <a class="primary" href="{{ '/assets/pdf/Tony_NG_CV.pdf' | relative_url }}" target="_blank" rel="noopener noreferrer">Download PDF</a>
      <a href="{{ '/publications/' | relative_url }}">View Publications</a>
    </div>
  </div>
  <div class="cv-contact">
    <p class="cv-contact-label"><strong>Contact &amp; Profiles</strong></p>
    <p><a href="mailto:tonyngjichun@gmail.com">tonyngjichun@gmail.com</a></p>
    <p><a href="https://www.linkedin.com/in/tony-ng-b88b1512b" target="_blank" rel="noopener noreferrer">LinkedIn</a></p>
    <p><a href="https://github.com/tonyngjichun" target="_blank" rel="noopener noreferrer">GitHub</a></p>
    <p><a href="https://scholar.google.com/citations?user=P4S4IokAAAAJ&hl=en" target="_blank" rel="noopener noreferrer">Google Scholar</a></p>
  </div>
</section>

<section class="cv-sections">
  {% include cv_sections.html %}
</section>

<details class="cv-pdf-details">
  <summary>Preview PDF inline</summary>
  <iframe class="cv-embed" src="{{ '/assets/pdf/Tony_NG_CV.pdf#view=FitH' | relative_url }}" title="Tony Ng CV PDF" loading="lazy"></iframe>
</details>
