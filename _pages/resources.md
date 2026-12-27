---
permalink: /resources/
title: "Resources"
title_zh: "资源"
description: "Open materials, talks, and teaching artifacts by Junhua Yao."
excerpt: "Public-facing resources, talks, and notes."
layout: editorial
lede: "Teaching materials, talks, and public notes on AI, embodied intelligence, and world models."
og_image: /assets/images/og/resources.png
---

{% assign home = site.data.home %}
{% assign ai101 = home.featured_outputs | where: "id", "ai101" | first %}
{% assign slides = home.resources.items | where: "title", "World models slide deck" | first %}
{% assign musings = home.featured_outputs | where: "id", "world-model-musings" | first %}
{% assign archive = home.resources.items | where: "title", "Jottings archive" | first %}

<div class="resource-intro">
  <div class="editorial-copy">
    <p>I treat public materials as part of the research loop. If an idea cannot be explained clearly to a curious reader, it is often not ready for stronger claims either.</p>
  </div>
  <figure class="resource-intro__specimen">
    <img src="{{ '/assets/images/specimens/optical-prism.webp' | relative_url }}" alt="" width="597" height="616" decoding="async">
  </figure>
</div>

{% if ai101 %}
<section class="resource-feature" aria-labelledby="resource-feature-title">
  <div class="resource-feature__layout">
    <div class="resource-feature__main">
      <div class="resource-feature__meta">
        <span class="resource-feature__type">{{ ai101.type }}</span>
        <span class="resource-feature__status">{{ ai101.status }}</span>
      </div>
      <h2 id="resource-feature-title" class="resource-feature__title">{{ ai101.title }}</h2>
      <p class="resource-feature__description">{{ ai101.description }}</p>
      <div class="button-row resource-feature__actions">
        {% for link in ai101.links %}
          {% if link.external %}
            {% assign feature_href = link.url %}
          {% else %}
            {% assign feature_href = link.url | relative_url %}
          {% endif %}
          <a
            class="button-link"
            href="{{ feature_href }}"
            {% if link.external %}target="_blank" rel="noopener noreferrer"{% endif %}
          >
            {{ link.label }} <span aria-hidden="true">{% if link.external %}↗{% else %}→{% endif %}</span>
          </a>
        {% endfor %}
      </div>
    </div>
    <div class="resource-feature__aside">
      <figure class="resource-feature__specimen">
        <img src="{{ '/assets/images/specimens/tactile-caliper.webp' | relative_url }}" alt="" width="800" height="563" loading="lazy" decoding="async">
      </figure>
      <dl class="resource-feature__specs">
        <div class="resource-feature__spec">
          <dt>Audience</dt>
          <dd>Secondary students &amp; educators</dd>
        </div>
        <div class="resource-feature__spec">
          <dt>Format</dt>
          <dd>Open-access repository &amp; guided builds</dd>
        </div>
        <div class="resource-feature__spec">
          <dt>Focus</dt>
          <dd>Intuition, mechanisms, runnable exercises</dd>
        </div>
      </dl>
    </div>
  </div>
</section>
{% endif %}

<section class="resource-directory" aria-labelledby="resource-directory-title">
  <h2 id="resource-directory-title" class="resource-directory__heading">Talks, writing, and notes</h2>
  <ul class="resource-directory__list">
    {% if slides %}
    <li class="resource-directory__item">
      <div class="resource-directory__meta">
        <span class="resource-directory__type">{{ slides.type }}</span>
        <span class="resource-directory__context">{{ slides.audience }}</span>
      </div>
      <div class="resource-directory__body">
        <h3 class="resource-directory__title">{{ slides.title }}</h3>
        <p class="resource-directory__description">{{ slides.description }}</p>
      </div>
      <div class="resource-directory__actions">
        {% for link in slides.links %}
          {% if link.external %}
            {% assign item_href = link.url %}
          {% else %}
            {% assign item_href = link.url | relative_url %}
          {% endif %}
          <a
            class="button-link button-link--ghost"
            href="{{ item_href }}"
            {% if link.external %}target="_blank" rel="noopener noreferrer"{% endif %}
          >
            {{ link.label }} <span aria-hidden="true">{% if link.external %}↗{% else %}→{% endif %}</span>
          </a>
        {% endfor %}
      </div>
    </li>
    {% endif %}

    {% if musings %}
    <li class="resource-directory__item">
      <div class="resource-directory__meta">
        <span class="resource-directory__type">{{ musings.type }}</span>
        <span class="resource-directory__context">{{ musings.status }}</span>
      </div>
      <div class="resource-directory__body">
        <h3 class="resource-directory__title">{{ musings.title }}</h3>
        <p class="resource-directory__description">{{ musings.description }}</p>
      </div>
      <div class="resource-directory__actions">
        {% assign primary_link = musings.links | first %}
        {% if primary_link %}
          {% if primary_link.external %}
            {% assign musings_href = primary_link.url %}
          {% else %}
            {% assign musings_href = primary_link.url | relative_url %}
          {% endif %}
          <a
            class="button-link button-link--ghost"
            href="{{ musings_href }}"
            {% if primary_link.external %}target="_blank" rel="noopener noreferrer"{% endif %}
          >
            {{ primary_link.label }} <span aria-hidden="true">{% if primary_link.external %}↗{% else %}→{% endif %}</span>
          </a>
        {% endif %}
      </div>
    </li>
    {% endif %}

    {% if archive %}
    <li class="resource-directory__item">
      <div class="resource-directory__meta">
        <span class="resource-directory__type">{{ archive.type }}</span>
        <span class="resource-directory__context">{{ archive.audience }}</span>
      </div>
      <div class="resource-directory__body">
        <h3 class="resource-directory__title">{{ archive.title }}</h3>
        <p class="resource-directory__description">{{ archive.description }}</p>
      </div>
      <div class="resource-directory__actions">
        {% for link in archive.links %}
          {% if link.external %}
            {% assign archive_href = link.url %}
          {% else %}
            {% assign archive_href = link.url | relative_url %}
          {% endif %}
          <a
            class="button-link button-link--ghost"
            href="{{ archive_href }}"
            {% if link.external %}target="_blank" rel="noopener noreferrer"{% endif %}
          >
            {{ link.label }} <span aria-hidden="true">{% if link.external %}↗{% else %}→{% endif %}</span>
          </a>
        {% endfor %}
      </div>
    </li>
    {% endif %}
  </ul>
</section>
