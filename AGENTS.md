## AI Development System — SREDSOL Website

This repository is the official codebase for **SREDSOL** ([sredsol.com](https://sredsol.com)), built to be operated by AI coding agents. Stay **on-system**.

---

### 1. Brand Identity & Purpose

SREDSOL builds computational systems that make exploration possible. The website is **not a generic marketing SaaS landing page**, but an interactive gateway into the computational environments, interactive instruments, and intelligent tools that SREDSOL creates.

* **Core Proposition**: *“Technology for Exploration — We build systems that make exploration possible.”*
* **Core Domains**:
  1. **COMPUTATION**: Mathematics, simulation, visualization, algorithmic systems.
  2. **PHYSICAL SYSTEMS**: Circuits, robotics, sensors, edge devices, hardware-software bridges.
  3. **OBSERVATION**: Data telemetry, scientific experiments, geography, astronomy, time-series streams.
  4. **LEARNING**: Interactive cognitive environments, unified learning spaces, **LearningOS**.
* **Studio Visual Grammar**: Abstract the visual language of SREDSOL Studios (Physical Computing Studio, Observation Studio, LearningOS, OxiGeo, MathArt) into spatial dark canvases, fine grids, node/wire connections, instrument scopes, and telemetry signals.

---

### 2. Three-Tier Architecture & Separation of Concerns

```
Components (src/components/ui/**) → Sections (src/components/sections/**) → Pages (src/pages/**)
```

1. **EmDash CMS**: *What does SREDSOL know?*
   - Manages content intelligence: studios, programmes, research articles, contact and legal pages, media on Cloudflare R2, and SQLite database storage.
   - Collections and fields are defined in `seed/seed.json`. `scripts/update-content-model.mjs` adds new ones to existing databases at container start, so new fields need nothing else; renames and removals need their own migration.
   - Never hardcode studio, programme or partner lists. Read them through `src/lib/studios.ts`, `src/lib/programmes.ts` and `src/lib/partners.ts`. A partner is shown only when its permission box is ticked; never weaken that.
   - Pictures come from the CMS through `src/components/sections/Picture.astro` and stay hidden while empty. Never use stock or AI pictures, names, or student work without consent.
2. **Astro**: *How does SREDSOL present it?*
   - Server-rendered output (`@astrojs/node` in Docker/Dokploy) with zero-JS baseline for public content.
   - Enforces design tokens, semantic HTML, WCAG AA accessibility, i18n routing, and site search (`/search.json`, over CMS articles, studios and pages).
3. **Interactives**: *How do visitors experience it?*
   - `src/plugins/interactives/` is an EmDash plugin with four blocks for articles: equation, graph with sliders, question, and interactive page. Add a new kind of interactive there, in `index.ts` (the editor's form) and `components.ts` (how it is drawn).
   - Powers lightweight, purposeful interactive canvas scenes in designated spots (Hero node field).

---

### 3. Canonical Design Knowledge (Must Read Before Editing UI)

- `system/globals/` — Canonical design knowledge (colors, typography, spacing, interaction, imagery, effects, responsiveness, accessibility, components, patterns).
- `devdocs/summary.md` & `devdocs/idea.md` — Detailed transformation blueprint and architectural strategy.
- `src/config/site.config.ts` — Single source of truth for SREDSOL site metadata and branding tokens.
- `src/config/nav.config.ts` — Navigation structure: `LearningOS` · `Studios` · `For Schools` · `Partnerships` · `Research` · `Company` · `[ Request a proposal ]`.
- `src/registry.json` — Machine-readable catalog of components, sections, and pages.

---

### 4. Hard Rules (Enforced by CI & Linters)

1. **Tokens Only**: Colors, spacing, typography, and borders come from design tokens only (`src/styles/tokens/`). No hardcoded hex/rgb in markup and **no Tailwind palette utilities** (`bg-blue-500`, `text-zinc-400`). Use semantic tokens (`bg-primary`, `text-foreground`, `text-muted-foreground`, `border-border`).
2. **Dark Mode Integrity**: Dark mode uses the class strategy (`.dark` on `<html>`). Never manually invert colors with ad-hoc conditionals.
3. **Preserve Full System Capabilities**:
   - Multi-language routing (`src/pages/[locale]/` and `src/i18n/`).
   - Server-side rendering (`@astrojs/node`, self-hosted via Docker / Dokploy).
   - Dynamic OpenGraph image generation (`src/pages/og/`).
   - SEO / RSS / Sitemap generation and site search.
4. **Dynamic CMS Integration**: Blog posts, research notes (listed at `/research`, each at `/thinking/<slug>`), and dynamic pages belong in EmDash collections — do not hardcode copy that belongs in the CMS.
5. **No Public Studios**: The website explains the Studios on `/studios`. It never embeds a Studio or links to one to open. The security policy blocks frames, and tests check it. The one exception is our own **Interactive page** block in articles, which runs from this site in a sandbox (see `src/plugins/interactives/`). Never loosen that sandbox or allow other sites in frames.
6. **No Invented Readings**: The site has no simulated instruments now; if one is added, label it "SIMULATION". Never show a status, latency, throughput or measurement that nothing measures. `src/test/content.spec.ts` enforces this.
7. **Forms**: EmDash turns off Astro's cross-site form check. Any page that accepts a POST must check the origin itself; use `isOwnForm` from `src/lib/enquiry.ts`. Never log what a visitor wrote.
8. **Reduced Motion & Accessibility**: All transitions and interactive animations must be wrapped in `@media (prefers-reduced-motion: reduce)` guards. Interactive controls must have visible `--ring` focus indicators and descriptive ARIA labels. Movement that starts by itself must stop within five seconds. `src/test/accessibility.spec.ts` checks contrast and labels in both themes; add new pages to it.

---

### 5. Verification Checklist (Run Before Completing Any Task)

```bash
pnpm build              # Validates Astro SSR build
pnpm lint               # Runs JS/TS linting, KPI checks, i18n & secret validation
pnpm run check:kpis     # Verifies no off-system styling or hardcoded palette classes
pnpm run lint:css       # Verifies CSS compliance with Stylelint
```

*Self-audit prompts are available in `system/prompts/`.*
