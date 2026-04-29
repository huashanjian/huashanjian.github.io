---
version: alpha
name: Wonder Before Scale
description: Editorial design system for Junhua Yao's personal research homepage, combining academic seriousness, public pedagogy, bilingual warmth, and quiet frontier energy.
colors:
  primary: "#15756F"
  on-primary: "#F8FCFB"
  primary-container: "#DCEFEA"
  on-primary-container: "#124B47"
  secondary: "#1E2B37"
  on-secondary: "#F7F3EC"
  secondary-container: "#E8E0D5"
  on-secondary-container: "#3C4957"
  tertiary: "#C87542"
  on-tertiary: "#FFF8F3"
  tertiary-container: "#F6E4D6"
  on-tertiary-container: "#6A3516"
  neutral: "#F7F3EC"
  neutral-strong: "#EDE4D8"
  neutral-soft: "#FCFAF6"
  background: "#F7F3EC"
  on-background: "#1E2B37"
  surface: "#FCFAF6"
  surface-dim: "#F0E8DD"
  surface-container: "#F7EFE5"
  surface-container-high: "#FFFDFA"
  surface-variant: "#E4D8C9"
  on-surface: "#1E2B37"
  on-surface-variant: "#5B6876"
  outline: "#C8BBAA"
  outline-variant: "#DDD2C5"
  depth: "#675BA8"
  depth-container: "#EEEAF9"
  focus: "#E09A4E"
  focus-container: "#F9EBD8"
  success: "#2E7D60"
  success-container: "#DAEEE6"
typography:
  display-xl:
    fontFamily: '"Fraunces", "Iowan Old Style", "Times New Roman", serif'
    fontSize: 5rem
    fontWeight: 700
    lineHeight: 0.94
    letterSpacing: -0.05em
  display-lg:
    fontFamily: '"Fraunces", "Iowan Old Style", "Times New Roman", serif'
    fontSize: 3.5rem
    fontWeight: 700
    lineHeight: 1
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: '"Fraunces", "Iowan Old Style", "Times New Roman", serif'
    fontSize: 2.4rem
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: -0.03em
  headline-md:
    fontFamily: '"IBM Plex Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: -0.02em
  body-lg:
    fontFamily: '"IBM Plex Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.68
  body-md:
    fontFamily: '"IBM Plex Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.7
  body-sm:
    fontFamily: '"IBM Plex Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.6
  quote-cn:
    fontFamily: '"Songti SC", "STSong", "Noto Serif SC", serif'
    fontSize: 1.375rem
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0em
  meta-mono:
    fontFamily: '"IBM Plex Mono", "SFMono-Regular", Consolas, monospace'
    fontSize: 0.8125rem
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: 0.08em
  kicker:
    fontFamily: '"IBM Plex Mono", "SFMono-Regular", Consolas, monospace'
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.12em
  button-label:
    fontFamily: '"IBM Plex Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 0.9375rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.01em
  card-title:
    fontFamily: '"Fraunces", "Iowan Old Style", "Times New Roman", serif'
    fontSize: 1.375rem
    fontWeight: 600
    lineHeight: 1.18
    letterSpacing: -0.02em
  caption:
    fontFamily: '"IBM Plex Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.55
rounded:
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  full: 999px
spacing:
  unit: 8px
  page-gutter-mobile: 20px
  page-gutter-desktop: 32px
  section-gap: 88px
  section-gap-tight: 64px
  card-gap: 16px
  grid-gap: 24px
  stack-gap: 12px
  card-padding: 24px
  card-padding-roomy: 32px
  button-padding-inline: 20px
  hero-gap: 32px
  max-copy-measure: 68
components:
  site-shell:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
    padding: "{spacing.page-gutter-desktop}"
  site-header:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.full}"
    padding: 12px
  hero-display:
    textColor: "{colors.on-background}"
    typography: "{typography.display-xl}"
  hero-quote-block:
    backgroundColor: "{colors.focus-container}"
    textColor: "{colors.on-background}"
    rounded: "{rounded.sm}"
    padding: 20px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-label}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 20px
  button-primary-hover:
    backgroundColor: "{colors.on-primary-container}"
  button-ghost:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface}"
    typography: "{typography.button-label}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 20px
  button-ghost-hover:
    backgroundColor: "{colors.primary-container}"
  signal-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 12px
  research-card:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  news-timeline-item:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body-md}"
    padding: 16px
  resource-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  jotting-card:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  experience-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  editorial-callout:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding-roomy}"
  figure-frame:
    backgroundColor: "{colors.surface-dim}"
    textColor: "{colors.on-surface-variant}"
    rounded: "{rounded.md}"
    padding: 16px
---

## Brand & Style

This design system is for a personal research homepage that should feel like a **frontier editorial lab**, not a faculty directory, not a startup landing page, and not a decorative lifestyle portfolio.

The site represents a young researcher whose work sits at the intersection of embodied intelligence, world models, spatial reasoning, and public scientific communication. The visual identity must therefore balance four qualities at the same time:

- **Scholarly**: It should feel credible, literate, and serious enough for research readers.
- **Alive**: It should not feel bureaucratic or institutionally dead.
- **Public-facing**: It must welcome curious outsiders, not only specialists.
- **Forward-looking**: It should suggest technical frontier energy without collapsing into generic AI futurism.

The emotional target is **quiet conviction with intellectual warmth**. The first impression should be: "This person thinks carefully, writes clearly, and is building ideas in public before prestige fully catches up."

This is a site about research, but it is equally a site about **taste in inquiry**. The visual language should imply that explanation is part of the work itself. Clarity is not a marketing layer placed on top of research; clarity is evidence that the underlying thought has shape.

The site should feel like a hybrid of three worlds:

- A small-circulation research magazine.
- A carefully typeset notebook from a serious lab.
- A modern personal studio for ideas that are still becoming themselves.

It should **not** feel like:

- A VC-backed AI product homepage with loud gradients and KPI worship.
- A cold institutional academic template with thin blue links and no hierarchy.
- A maximalist "creative developer" portfolio full of novelty for novelty's sake.

The overall atmosphere should be described with these phrases:

- Warm paper and deep ink.
- Mineral teal instead of neon blue.
- Editorial spacing instead of dashboard density.
- Precise interface chrome with human prose.
- Youthful seriousness, not performative authority.

The core thesis of the design is: **wonder before scale**. Large ideas are present, but they are framed with care, patience, and legibility.

## Colors

The palette should feel grounded in paper, ink, minerals, and oxidized metal rather than LEDs, glassmorphism, or startup gradients.

### Color roles

- **Paper neutrals** are the foundation. Most of the site should live on warm off-white backgrounds rather than true white.
- **Deep ink** is the reading color. It should carry the authority of the site more than the accent color does.
- **Mineral teal** is the main active accent. It signals thoughtfulness, clarity, and technical seriousness.
- **Copper-amber** is the human warmth signal. It should appear in bilingual quotes, subtle highlights, important states, and moments of curiosity.
- **Dusty violet** is reserved for conceptual depth, speculative ideas, or occasional figure/callout differentiation. It must be rare and controlled.

### Practical color usage

- Use `background`, `neutral`, and `surface` for most large areas.
- Use `on-background` and `on-surface` for main body text and headings.
- Use `on-surface-variant` for summaries, metadata, timestamps, secondary labels, captions, and supporting copy.
- Use `primary` for the most meaningful actions, active states, and selective emphasis.
- Use `tertiary` and `focus` sparingly. They should feel like illuminated annotations, not brand noise.

### Paper tones

- The page background should never feel stark. It should read like lightly sun-warmed paper.
- Card backgrounds should be slightly brighter or slightly denser than the page, not dramatically different.
- Large monochrome panels should rely on subtle tonal shifts, borders, and shadows rather than dark fills.

### Ink hierarchy

- Major headlines use the darkest ink values.
- Supporting explanatory text uses a softened ink, never gray so light that the site feels fragile.
- Metadata can become cooler and quieter, but must remain legible and intentional.

### Accent discipline

- `primary` should be used for links, key buttons, and selected sectional emphasis.
- Do not flood the page with teal. One to three accent moments per viewport is enough.
- `tertiary` and `focus` should often be used as **field colors** in quote blocks or tiny separators, not as button colors for everything.
- Avoid rainbow accents. The site should not feel color-driven; it should feel **tone-driven**.

### Background atmosphere

The page may include extremely subtle radial washes or grain-like overlays that suggest atmosphere, but these must remain subordinate to text. The user should feel the depth more than consciously notice it.

If atmospheric color is used behind the hero or page shell:

- Keep opacity very low.
- Bias toward teal, amber, and violet tints dispersed across the page.
- Avoid high-contrast blobs or "AI cloud" shapes.
- Never allow background effects to compete with the portrait, hero title, or article figures.

### Contrast and accessibility

- Body text should consistently exceed comfortable reading contrast on paper backgrounds.
- Links must remain distinguishable even without hover.
- Accent-on-paper combinations should prioritize readability over purity of brand color.
- Focus rings should be warm and obvious, not hidden in a low-contrast brand tint.

## Typography

Typography is one of the main carriers of taste in this system. The site should look designed by someone who cares about both scientific precision and the cadence of language.

### Typeface roles

- **Fraunces** (or a similar high-character editorial serif) is the voice of thesis statements, section titles, and moments that deserve intellectual gravity.
- **IBM Plex Sans** is the working language of the site: body text, UI labels, summaries, navigation, cards, and readable explanatory copy.
- **IBM Plex Mono** is used for dates, research signals, section kickers, metadata, and technical annotations.
- For Chinese lines or bilingual quote moments, prefer a **Song-style Chinese serif** rather than forcing a Latin display font onto Chinese text.

### Typography philosophy

Headlines should feel like arguments, not slogans.

Body text should feel calm, intelligent, and breathable. It should accommodate both research terminology and human prose without looking either over-designed or default.

Metadata should feel lightly coded and analytical, but never dominate the reading experience.

### Hero typography

- The hero title is the largest and most characterful element on the homepage.
- It should wrap into two to four lines with deliberate balance.
- It should feel compressed in thought, not compressed in space.
- It should never resemble a startup promise like "Build the future of X."
- It should read like a distilled research thesis stated in living language.

### Section typography

- Section kickers are uppercase or small-caps mono labels with generous tracking.
- Section titles are serif and substantial, but slightly calmer than the hero.
- Section ledes are sans, moderately sized, and openly readable.

### Card typography

- Card titles should usually be serif when the card introduces an idea or essay.
- Card metadata and status labels should be mono or restrained sans.
- Card descriptions should remain short, direct, and not dip into tiny font sizes just to fit more content.

### Bilingual handling

The bilingual moments are important. They are not decorative subtitles.

- Chinese lines should feel intentional, dignified, and slightly more intimate than the English hero title.
- The Chinese sentence in the hero quote block should have the visual weight of a marginal philosophical note.
- The English gloss beneath it should be smaller, quieter, and more explanatory.
- Do not italicize Chinese text.
- Do not compress Chinese text with aggressive tracking.

### Reading measure

- Long-form body copy should stay around `62-68ch`.
- Introductory summary paragraphs can be slightly narrower.
- Very wide article measures should be avoided unless interrupted by figures, side notes, or pull quotes.

### Font weight and spacing rules

- Prefer medium and semibold before bold for most interface text.
- Use negative letter spacing only for large serif titles and high-level headings.
- Mono text should breathe through tracking, not through large font size.
- Avoid mixing too many optical voices within a single component.

### Typographic do's

- Use serif for importance, not everywhere.
- Use mono for structure and temporal signals.
- Use sans for durable readability.
- Keep line spacing generous in prose-heavy sections.

### Typographic don'ts

- Do not use ultra-geometric display sans as the main voice.
- Do not use thin weights for academic text.
- Do not make the site feel like a Figma template by overusing all-caps labels.
- Do not let Chinese text fall back to visibly broken or mismatched rendering if a better serif option is available.

## Layout & Spacing

The site uses editorial layout logic rather than application layout logic. It should feel assembled in **chapters and spreads**, not modules from a dashboard system.

### Site shell

- Desktop max width should remain around `1160-1240px`.
- The outer page shell should feel generous but not luxurious to the point of emptiness.
- Side gutters should visibly protect content from the viewport edge, especially on article pages and mobile.

### Vertical rhythm

- Large sections should breathe. Use `64-88px` vertical spacing for major transitions.
- Within sections, cards and supporting clusters can tighten to `12-24px`.
- Rhythm should alternate between compression and release: dense grid, open paragraph, compact list, open section.

### Hero composition

The landing hero is the single most important composition in the system.

- Use a two-column structure on desktop with the textual thesis on the left and the portrait/supporting profile panel on the right.
- The text column should be dominant. The portrait is a counterweight, not the main event.
- The portrait card should feel like a field notebook insert or profile plate anchored beside the main thesis.
- The bilingual quote block should sit inside the text column as a warm interruption of the main analytical voice.
- CTA buttons and current-focus signals should follow the summary, not compete with the title.

### Section architecture

The homepage is organized into research-facing chapters:

- Hero / thesis.
- Intro / worldview.
- Research threads.
- News / timeline.
- Outputs / agenda + public artifacts.
- Resources / teaching and public-facing materials.
- Jottings / essays and sketches.
- Experience / where learning is happening.
- Contact / closing invitation.

These sections should not all look identical. They belong to one system, but each has a slightly different reading mode.

### Grid behavior

- Research threads: 2-up grid on desktop, 1-up on mobile.
- Resources and public outputs: 2-up or asymmetric grid depending on content length.
- Jottings: 3-up on large screens, collapsing cleanly as width decreases.
- Experience: 2-up with balanced media-and-copy ratios.
- News: single-column timeline with date rail and text lane.

### Sticky behavior

Sticky elements are welcome where they add compositional calm:

- Portrait card in hero.
- Introductory text block for outputs or similar anchored explanation.

Sticky behavior should stop before it becomes oppressive or traps users in a layout gimmick.

### Editorial pages

Pages like Resources and About should use a narrower, more literary reading frame than the landing page.

- Start with a strong heading block.
- Follow with `editorial-copy` style paragraphs.
- Use cards only when surfacing external resources, projects, or grouped artifacts.
- Do not turn editorial pages into endless tiles.

### Article pages

Jottings and long-form essays should feel like essays first and websites second.

- Article titles should be bold and literary, but not oversized to the point of theatricality.
- Paragraph rhythm matters more than decorative framing.
- Figures should interrupt and support the argument, not merely decorate the page.
- Pull quotes, diagrams, and conceptual illustrations may slightly widen beyond the main text column when deserved.

### Responsive behavior

On mobile and narrow tablet:

- Collapse the hero into a single column.
- Move the portrait card below the main thesis and summary, not above it.
- Preserve the hero quote block as a distinct unit.
- Allow buttons to wrap naturally.
- Convert wide two-column sections into clean stacks without reducing card padding too aggressively.
- Keep the date and content relationship readable in the news timeline, even if dates stack above titles.

On large desktop:

- Permit asymmetry.
- Let whitespace and vertical pauses do more of the work.
- Do not attempt to fill every open area with additional panels.

## Elevation & Depth

Depth in this system should feel like **layered paper, translucent vellum, and quiet studio light**, not glossy software chrome.

### Surface hierarchy

- Base level: warm paper background.
- Raised level: bright cards with faint borders and soft shadows.
- Emphasized level: slightly denser or tinted surfaces for quote blocks, notes, or featured resources.
- Rare dark level: deep-ink callouts used only when a conceptual or rhetorical reset is needed.

### Shadows

- Shadows must be broad, soft, and low-contrast.
- Use them to suggest separation, never spectacle.
- Shadows should feel like daylight depth, not neon backlighting.
- Very dark, tight, or heavily blurred shadows are out of character.

### Borders

- Borders are important in this system because they preserve structure on a pale surface palette.
- Use 1px borders frequently on cards, controls, portrait panels, and media frames.
- Border color should be warm and quiet, not gray-blue and corporate.

### Atmospheric depth

The site may use faint page-level gradients or radial tints, but they should behave like ambient studio atmosphere rather than themed backgrounds.

Good atmospheric behavior:

- One faint teal lift near the top.
- One amber wash near a quote or supporting section.
- One distant violet drift used sparingly for conceptual depth.

Bad atmospheric behavior:

- Loud gradient blobs.
- Full-section color floods.
- Iridescent or holographic effects.
- Strong blur fields behind text-heavy content.

### Motion as depth

Subtle movement may reinforce depth:

- Small upward translation on card hover.
- Gentle image scale on portrait hover.
- Soft border-color or shadow shift on interactive focus.
- Optional hero line reveal on first load.

Movement should feel like a page settling into place, not an app demanding attention.

### Reduced motion

All motion must degrade gracefully:

- No essential information should depend on animation.
- Staggered reveals should be removable without harming hierarchy.
- Hover states should remain legible without translation.

## Shapes

The shape language is soft but controlled.

### Radius system

- Cards generally use `16-24px` radii.
- Buttons and small signal items may become fully rounded capsules.
- Media blocks should use rounded corners that feel deliberate and editorial, not playful.
- Use the largest radii where warmth or tactility is helpful, especially in portrait and featured resource modules.

### General form language

- Prefer rounded rectangles over sharp boxes.
- Keep corners calm and mature.
- Avoid circles except where a mark, avatar crop, or icon container genuinely benefits from them.
- Avoid diagonal clipping, futuristic hexagons, or geometric novelty.

### Line language

- Dividers should be thin and understated.
- Section separators can be simple borders rather than ornamental rules.
- Occasional short accent lines paired with mono kickers are welcome.

### Iconography

- Icons should be simple, outline-friendly, and small.
- They should support navigation and link affordances, not become a visual system of their own.
- Prefer consistency and restraint over filled illustration styles.

### Image treatment

- Portraits should feel honest and calm, not heavily processed.
- Research figures should be framed cleanly and allowed to breathe.
- Photos may use a subtle overlay or edge treatment to integrate into the paper palette.

## Components

### Site header and navigation

The header should feel compact, confident, and slightly floating.

- Treat it as a slim object resting above the page, not a full-width application bar.
- The brand mark should be simple and memorable.
- Navigation links should feel understated and typographically aligned with the rest of the system.
- Secondary navigation items can be present, but should not equal the primary section anchors in weight.
- The header should remain readable against the page atmosphere without needing a heavy background.

### Hero block

The hero should establish the entire logic of the site in one viewport:

- A research thesis in a strong editorial display.
- A concise summary that immediately grounds the work.
- A bilingual note that reveals inner motive and intellectual tone.
- A small, clear set of actions.
- A structured list of current signals showing what is active right now.
- A portrait card that makes the person visible without turning the page into a personal-brand performance.

The hero title should be the single largest statement on the page and must be text-first. Do not place decorative graphics above or behind it unless they are almost imperceptible.

### Bilingual quote block

This component is crucial. It bridges the intellectual and the personal.

- Use a warm field color such as `focus-container`.
- Give it a distinct left border or internal emphasis edge.
- The Chinese line is the anchor.
- The English gloss is secondary.
- Keep the block compact enough to feel quotable, not essay-like.

### Buttons and action links

Buttons must feel useful and literate, not promotional.

- Primary buttons use `primary` with clear contrast.
- Ghost buttons sit on bright surfaces with visible borders.
- Hover states should brighten or tint slightly; avoid dramatic fill inversions.
- Buttons should keep a rounded capsule profile and moderate height.
- Compact button groups are encouraged for cards and resource lists.

Inline links should remain editorial:

- Use understated underlines.
- Prefer text-decoration over heavy buttonization for links inside paragraphs.
- On hover, a shift toward warm amber is appropriate.

### Signal list

The hero's current-focus signals should read like a research dashboard translated into humane language.

- Present them as compact pills, lines, or structured list rows.
- Dates, citation counts, locations, and active roles can live here.
- Do not style them like badges from a hackathon landing page.

### Research thread cards

These cards are among the most important recurring modules on the site.

They should communicate:

- A thread title.
- Its present status.
- Why the thread matters.
- A few representative signals or directions.

Styling guidance:

- Use bright surfaces with gentle depth.
- The status label should be mono and restrained.
- The title should feel serious and concept-led.
- Bullet points should remain tidy and never collapse into dense walls of text.
- Do not over-illustrate these cards. Their power comes from intellectual framing.

### News timeline

The news section should feel like research weather reports rather than social updates.

- Dates live in a narrow mono rail.
- Items live in a readable copy lane.
- Borders or subtle separators maintain rhythm.
- Avoid icons unless they convey something semantically meaningful.
- Keep each item short enough to scan and dignified enough to archive.

### Outputs and work-in-progress modules

This site explicitly treats early-stage thinking as worth showing. The design should honor that.

- Work-in-progress cards should not look apologetic.
- They should read like research agenda nodes.
- Status language can be matter-of-fact: "Problem framing", "Surveying + prototyping", "Implementation track".
- A wider introductory block can explain why unfinished work is shown publicly.

The visual message should be: **intellectual trail before formal paper trail**.

### Resource cards

Resource cards should feel welcoming and pedagogical.

- Use preview areas or soft fields to indicate audience or type.
- The card should foreground usefulness, not self-promotion.
- Link clusters can be compact and practical.
- Featured educational materials may use slightly warmer or softer surfaces than research cards.

### Jotting cards

Jotting cards surface in-progress thought. They should feel like the entrance to essays, not blog thumbnails.

- Dates should be present but unobtrusive.
- Titles should carry literary and argumentative energy.
- Descriptions should tease the idea clearly.
- Avoid visual clutter such as author avatars, reaction counts, or tag clouds unless the page is explicitly archive-focused.

### Experience cards

Experience cards should express where learning is happening, not merely list institutions.

- Media may include a lab mark or environment image.
- The role title should be primary.
- Organization, mentor, period, and location are supporting layers.
- These cards should feel grounded and factual, with slightly calmer styling than research agenda cards.

### Editorial copy blocks

Any longer explanatory section should use a refined editorial body treatment:

- Comfortable line length.
- Larger paragraph spacing than a dense documentation page.
- No unnecessary card framing if plain text will do.
- Use serif or display emphasis sparingly within prose-heavy layouts.

### Article pages and long-form essays

Long-form pages should feel like reading a serious online essay collection.

- The article title is a thesis object.
- Body text should remain plain, readable, and stable.
- Subheadings should have clear hierarchy and generous top spacing.
- Figures should align with argument structure, not appear as floating ornaments.
- Captions should sound like concise teaching notes.
- Pull quotes and conceptual callouts may use `focus-container`, `depth-container`, or deep-ink inverse panels in rare cases.

### Figures, diagrams, and media

Research figures are part of the page's identity.

- Frame figures gently on a tinted surface or with a warm border.
- Respect aspect ratio and legibility.
- Avoid dropping heavy shadows on diagrams.
- Diagrams should not be forced into rounded containers if the content suffers.
- When a figure is explanatory, treat its caption as part of the argument.

### Interaction and motion

All interactions should feel precise and low-drama.

- Hover translation: tiny and upward.
- Hover shadow: slightly stronger but still soft.
- Focus ring: warm, clear, and visible.
- Image zoom: restrained, especially for portraits.
- Hero text reveal: optional, staggered, and only on first impression.

Avoid:

- Large parallax fields.
- Scroll-jacked section transitions.
- Infinite marquees.
- Animation whose sole purpose is to advertise "modernity."

## Do's and Don'ts

### Do

- Do make the site feel like a young researcher's intellectual studio.
- Do favor clarity, sequence, and readable hierarchy over novelty.
- Do let warmth come from paper tone, prose, and selective amber emphasis.
- Do keep the teal accent disciplined and trustworthy.
- Do allow the portrait, motto, and essays to humanize the site without diluting its seriousness.
- Do make unfinished work look intentional rather than empty.
- Do preserve strong typography and spacing even on mobile.
- Do use layout shifts to distinguish research, resources, and essays as different reading modes.
- Do let the design imply that explanation is a research practice.

### Don't

- Do not turn the homepage into a generic AI SaaS landing page.
- Do not rely on electric blue, black-glass futurism, or flashy gradients.
- Do not reduce the site to an academic resume with decorative upgrades.
- Do not use too many accents, too many badges, or too many card variants.
- Do not over-center content. This site benefits from editorial asymmetry.
- Do not use tiny gray copy to appear "minimal."
- Do not make every section equally loud.
- Do not let interface ornament overpower diagrams, writing, or research threads.
- Do not make bilingual content feel like an afterthought.
- Do not confuse tasteful restraint with blandness.

### Agent guidance

When generating pages from this design system, optimize for this sentence:

**Build a research-editorial homepage for embodied intelligence that feels literate, technically serious, and quietly magnetic.**

If uncertain between two options:

- Choose the one with stronger hierarchy and less decoration.
- Choose paper and ink over dark-mode spectacle.
- Choose one memorable accent over multiple bright colors.
- Choose a layout that reads like a chapter spread over a layout that reads like a product dashboard.
- Choose language that sounds like thought in progress, not brand copy.

The final result should make a reader feel:

- There is real intellectual substance here.
- The author has taste.
- The work is early, but not naive.
- The site is designed for both serious peers and unusually curious newcomers.
