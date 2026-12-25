# SREDSOL Website: Restructuring and Production Plan

**Status:** Decisions 1 to 5 agreed on 25 December 2026. Decision 6 answered: the site at sredsol.com was the founder's personal site, and its articles are not imported. Phases 0 to 3 are done and on staging. Phase 4 is built; what remains is in section 9 and needs people.
**Date:** 25 December 2026
**Inputs:** all of `devdocs/`, the "EmDash — SREDSOL corporate website" strategy note, and an audit of the code at commit `d98e6c4`

---

## 1. Summary

The site is a good design with template content underneath. The homepage, studio pages and design system are close to finished. The CMS, legal pages, search, SEO and tests still belong to the starter kit.

**Recommendation:** keep the visual design frozen, as the last design review advised, and spend the effort on four things:

1. **Restructure** from "a gallery of studios" to a company site that also covers services, research and news.
2. **Move real content into EmDash** and remove the hardcoded copies that currently hide its absence.
3. **Remove the starter kit**, including public pages with placeholder text.
4. **Make it safe to operate**: CI, backups, monitoring, a staging environment and a tested rollback.

Launch with a smaller, true site. Sections such as the Virtual Museum and Competitions should open when they have content.

**Six decisions shape this plan; see [section 3](#3-decisions).** The biggest schedule risk is writing and approving the content, not the code.

---

## 2. Where the project stands

### 2.1 What works

Checked under Node 24.21 against a scratch database:

| Check | Result |
|---|---|
| Production build | Passes |
| ESLint, Stylelint, i18n, KPI check | Pass (20 ESLint warnings, 20 KPI warnings) |
| Type check | 0 errors |
| Unit tests | 38 of 38 pass |
| E2E tests | 11 pass, 1 fails: it still expects the logo to say "Astro EmDash" |
| Component registry check | Fails: lists `FeatureTabs.tsx`, which doesn't exist. Not part of `pnpm lint` |

The stack in the strategy note is already in place. That note mentions checking compatibility with "our existing Astro 5 deployment"; this repository already runs **Astro 7.2 with EmDash 0.33**, so the open question is migrating whatever is live today, not compatibility.

Not tested: the Docker image, R2 uploads, SMTP delivery, Lighthouse scores and accessibility. They are covered in Phases 0 and 4.

### 2.2 Launch blockers

| # | Finding | Evidence |
|---|---|---|
| B1 | **Privacy and Terms are placeholders** that tell the reader to replace them before launch | `seed/seed.json` |
| B2 | **Contact page shows false details**: `hello@example.com`, "Jakarta, Indonesia" and an unrelated map | `seed/seed.json`, `src/pages/contact.astro`, `src/content/settings.yml` |
| B3 | **Template pages are public and in the sitemap**: About, Services, Pricing, Blog and the starter's own `/docs` | `src/pages/`, `src/content/` |
| B4 | **The Thinking page lists only template posts** on a fresh deployment. The four SREDSOL essays are hardcoded and only show if the CMS is empty | `src/lib/cms.ts` |
| B5 | **Simulated readings are presented as live**: "Systems Operational", "12ms", "98.4% Kernel Throughput", "400kHz BUS // ONLINE" | `Footer.astro`, `HeroNodeField.astro`, `lab.astro`, `ExplorationCard.astro` |
| B6 | **No backup** of the SQLite database, which will hold all content and users | No script or config in the repo |
| B7 | **No CI.** `SETUP.md` describes `.github/workflows/ci.yml`, but it isn't there | Repo root |
| B8 | **Resolved 25 December 2026.** Known security holes in dependencies: 204 advisories in production packages, 4 critical and 83 high. The most serious is remote code execution through AVIF image optimisation in Astro 7.2.2, fixed in 7.2.8 | `pnpm audit --prod`, 25 December 2026 |

B5 matters more than it looks. For a company whose first principle is observation, invented measurements are a credibility problem. The essays need the same check: they are credited to "SREDSOL Research" and say "our research suggests", so a named author should confirm or reword them.

### 2.3 Serious defects

| # | Finding | Effect |
|---|---|---|
| D1 | Each article is served at both `/blog/x` and `/thinking/x`; canonical links and RSS use `/blog` | Search engines are sent to the wrong URL |
| D2 | The sitemap omits every studio and article page | The most important pages are hard to discover |
| D3 | Social preview images use a relative URL and SVG format | Previews are likely to fail on major platforms |
| D4 | Site search covers only 13 prerendered files, mainly the template docs | Search can't find any real SREDSOL page |
| D5 | The database path is fixed **at build time**; changing `DATABASE_URL` on a running container does nothing | A changed setting silently uses the wrong database |
| D6 | Each HTML response is Brotli-compressed at maximum quality, blocking the server | 138 ms for the homepage, against 1.2 ms at quality 5 for a page 12% larger (measured locally) |
| D7 | No `.dockerignore` | A local image build copies `.env`, `data/` and macOS modules into build layers |
| D8 | If the CMS fails, pages fall back to hardcoded content without logging | An outage looks like a healthy site |
| D9 | HSTS is sent with `includeSubDomains; preload` | Commits every `sredsol.com` subdomain to HTTPS, and is slow to undo |
| D10 | `llms.txt` describes a template, and configured logo, author and default social images don't exist | Wrong or broken metadata |

### 2.4 Where the devdocs and code disagree

| Documented | Actual | Proposed resolution |
|---|---|---|
| Svelte and Threlte interactive layer | Neither installed; scenes are plain Canvas | Drop the requirement and keep Canvas |
| Plugins sandboxed with `sandbox-workerd` | Runner not installed; `sandbox: false` | Not needed at launch |
| Three SREDSOL plugins add schemas, relationships and SEO | They register no hooks; they are data files | Move the logic to `src/lib` and CMS fields |
| Multi-language routes under `[locale]/` | English only, no such routes | Keep English; add languages when needed |
| pnpm 8.15 in `SETUP.md` | `package.json` requires pnpm 10 or later and Node 24 | Correct the docs and add `.nvmrc` |

Most devdocs also link to an old folder on your machine (`file:///Users/…/astro-emdash-sqlite-r2-starter`), so those links are broken for everyone else.

---

## 3. Decisions

Decisions 1 to 5 were **agreed as recommended** on 25 December 2026. Decision 6 was answered later the same day: nothing is migrated from the old site.

| # | Decision | Recommendation | Why |
|---|---|---|---|
| **1** | How do the 13 proposed sections fit a site designed around 4 menu items? | Group them under **Explorations · Programmes · Research · Company**, plus **Lab** | Thirteen menu items would undo the design. This changes the navigation fixed in `AGENTS.md` |
| **2** | What is in the first launch? | The "Launch" rows in section 4.2 | Empty sections weaken trust |
| **3** | Drop Svelte/Threlte and sandboxed plugins for now? | **Yes** | The reviews themselves favour plain HTML, CSS and SVG. Both can be added when a real need appears |
| **4** | How should simulated instruments be shown? | Label them "Simulation", and remove invented status, latency and throughput | Keeps the look and makes it honest |
| **5** | Where do enquiries go? | To the **Ticketing API**, with email as fallback | Matches "Ticketing preserves professional responsibilities" |
| **6** | What is on `sredsol.com` and the old company blog today? | Tell us, so URLs and content can be preserved | Determines the migration and redirect work |

**Facts only SREDSOL can supply:** registered company name and address, public contact details, whether the listed GitHub, X and LinkedIn accounts are real, each studio's true status and public link, and who approves content.

---

## 4. Target structure

### 4.1 Navigation

```
SREDSOL    Explorations   Programmes   Research   Company      [ ↗ Lab ]   Search   Theme
```

This keeps the existing story of why (Company), what (Explorations, Programmes) and proof (Research, Lab). "Programmes" is a working label; "Services" or "Work with us" are alternatives.

### 4.2 Section map

| Proposed section | Location | Phase |
|---|---|---|
| About SREDSOL | `/company` (existing philosophy page, plus a short history) | Launch |
| LearningOS | `/explorations/learning-os` | Launch |
| Studios | `/explorations`, `/explorations/[slug]` | Launch |
| Professional Support | `/programmes/professional-support` | Launch |
| Teacher Development | `/programmes/teacher-development` | Launch |
| School Solutions | `/programmes/school-solutions` | Launch |
| Research | `/research` | Launch |
| Publications | `/research`, filtered by type; articles at `/thinking/[slug]` | Launch |
| Partnerships | `/company/partnerships` | Launch, if there are partners to name; otherwise an enquiry route |
| News & Events | `/news`, `/events/[slug]` | After launch |
| Scientific Media | `/programmes/scientific-media` | After launch |
| Competitions | `/programmes/competitions` | After launch, with the first competition |
| Virtual Museum | `/museum` | Later; needs its own content and design brief |

`/technology` stays, linked from Explorations and the footer. News must be written regularly to be worth opening, so it waits until someone owns it.

### 4.3 Existing URLs

| Current | Action |
|---|---|
| `/blog`, `/blog/[slug]` | 301 to `/research` and `/thinking/[slug]` |
| `/thinking` | 301 to `/research`; article URLs don't change |
| `/about` | 301 to `/company` |
| `/services`, `/services/*` | 301 to `/programmes` |
| `/pricing`, `/docs/*` | Remove (410) |
| `/contact` | Keep as the only enquiry page; link to it from `/company` |
| Old `sredsol.com` and blog URLs | Map individually after decision 6 |

If this version has never been public, the template URLs can simply be deleted.

---

## 5. Content model

Four collections are enough for launch. Every relationship becomes a CMS field an editor can change, replacing the hardcoded relationship list.

| Collection | Main fields |
|---|---|
| **explorations** (new) | title, slug, summary, body, domain, status (`live` / `beta` / `research`), public link, scene, technologies, image, order, featured, related articles |
| **programmes** (new) | title, slug, audience, summary, body, what's included, how it works, enquiry type, order |
| **posts** (extended) | existing fields plus type (`essay` / `report` / `curriculum` / `news`), named author, cover image, PDF, related explorations |
| **pages** (existing) | company, contact, partnerships, privacy, terms, with the template fields removed |
| **events** (after launch) | title, start, end, place, registration link, status |

- **One collection for explorations, not three.** The reviews suggested separate Exploration, Studio and Technology types. With five studios that adds editing work and no visible benefit.
- **Interface text stays in code**; anything describing the company, a studio or a programme belongs in the CMS.
- **Scenes:** the CMS stores a scene name chosen from a list; the code owns the drawing.
- **Failure behaviour:** remove the hardcoded fallbacks. Log the error, then show an honest empty or error state.
- **To test first:** whether EmDash's `reference` field supports several linked items. If not, use a repeater of references.

### Editorial workflow

```
Draft  →  Subject review  →  Privacy and consent check  →  Publish  →  Review yearly
```

The strategy note says only approved, suitably anonymised material may be published. In practice:

- Contributors draft; only Editors publish. EmDash provides both roles.
- Nothing moves automatically from Buzz, Ticketing, LiveKit or Knowledge Studio to the website. A person always publishes.
- Photos, names and work of students need recorded consent, with a guardian's consent for minors.

---

## 6. Technical changes

### 6.1 How it fits with other SREDSOL systems

```
Visitor → Traefik → Astro + EmDash → SQLite volume → backups on R2
                         │         → R2 media
                         │
                         └── enquiry → Ticketing API  (email if unavailable)

Knowledge Studio → human editorial review → EmDash
```

The website depends on only one other internal system, Ticketing, and keeps working without it. Buzz and LiveKit have no connection to it. n8n can later announce published articles, but nothing on the site should rely on it.

### 6.2 Enquiry form

Today `/contact` offers only an email link. Replace it with a server-side form:

- Fields: name, email, organisation (optional), enquiry type, message, privacy acknowledgement
- Protection: server validation, a honeypot, rate limiting and the origin check that is already enabled
- Delivery: Ticketing API first, then email. Show success **only** after one accepts it; otherwise show the email address and keep the visitor's text
- Privacy: never write message contents to logs

### 6.3 Search and SEO

- Replace Pagefind with a server search endpoint over EmDash's built-in full-text index, so new content is searchable at once. Pagefind can't index server-rendered pages. This changes a rule in `AGENTS.md`.
- Make `/thinking/[slug]` the only article URL in canonical links, RSS, structured data and share buttons.
- Generate the sitemap and `llms.txt` from published CMS content.
- Serve social images as PNG at absolute URLs. A PNG renderer already exists in `src/lib/og.ts`.

### 6.4 Runtime and security

- Keep the database path fixed at `/app/data/emdash.db`; at startup, fail with a clear message if `DATABASE_URL` says otherwise.
- Compress once, at Traefik. If compression stays in the app, use quality 5.
- Add `/healthz`, which checks the database, and a Docker `HEALTHCHECK`. It must also fail when the CMS doesn't start: without R2 settings, pages return 200 while the CMS runtime is down.
- Add `.dockerignore`, run the container as a non-root user, and remove build-only packages from the image.
- Start HSTS with a short duration and no `preload`. Extend it once every subdomain is confirmed on HTTPS.
- Protect `/_emdash` with strong sign-in and rate limiting, and check that its keys survive a redeploy.
- Pin the EmDash version and test each upgrade on staging with a copy of the database. The site runs 1.8.0.

### 6.5 Database changes

`seed.json` only applies to an **empty** database, so schema edits there never reach a live site. Add small, repeatable migration scripts, run after a backup and rehearsed on staging.

### 6.6 Clean-up

- Delete the ten starter sections that nothing uses: Comparison, LogoCloud, Newsletter, Pricing, Team, Credibility, FeatureTabs, LighthouseScores, StackMarquee and TechStack.
- Remove Starlight and the public `/docs`, after moving useful deployment notes to `SETUP.md`.
- Remove the starter content and the two root-level `SCR-*.png` files.
- Move finished plans to `devdocs/archive/` and fix their links.
- Update `AGENTS.md`, `README.md` and `SETUP.md` to match. This matters because AI agents follow `AGENTS.md` literally.

---

## 7. Delivery phases

Each phase ends in a working, reviewable site. Content work runs alongside from the start.

### Phase 0: Foundations
- Record the six decisions; audit the current live site
- Add CI (lint, types, unit, build, E2E, registry), `.nvmrc` and `.dockerignore`
- Fix the failing E2E and registry checks; tune the secret scanner, which reports 321 medium findings, including an ordinary article slug flagged as a token
- ~~Update dependencies to clear critical and high advisories, then make the audit a required CI check~~ Done: none critical or high remain, 3 moderate. Two temporary overrides are in `pnpm-workspace.yaml`
- ~~Move EmDash from 0.33 to 1.8 before Phase 2 builds the content model on it~~ Done: tested on a copy of a 0.33 database, with all content kept
- Build the Docker image and deploy it to a private staging site with R2 and SMTP

**Done when:** a pull request runs every check, and staging survives a redeploy with its data intact.

### Phase 1: Clean base
**Built 25 December 2026.** Notes on how it was done:
- D1 to D10 are fixed. Search matches CMS articles, studios and pages in memory rather than through EmDash's full-text index, which would not have covered the studios. Revisit past a few hundred articles
- The four essays are seeded as drafts, because a named author must confirm or reword them (B5)
- Privacy and Terms are short, factual drafts and still need legal review. The contact address is unconfirmed
- Existing databases need `pnpm remove-template-content --apply` once; see `SETUP.md`
- `/services`, `/pricing` and `/docs` return 404. Add the redirect to `/programmes` when that page exists

- Remove template pages, sections, docs and seed content
- Fix D1 to D10
- Label simulations and remove invented readings

**Done when:** no template wording is left on any public page, and an automated test enforces that.

### Phase 2: Content model
**Built 25 December 2026.** Notes on how it was done:
- EmDash 1.8 reference fields support several linked items from both sides, so studios and articles are linked with one shared relation (the "test first" question in section 5)
- Each studio's stage and public link are empty, because only SREDSOL can confirm them. The site shows them once an editor fills them in
- Programmes have a list and detail page now, hidden until one is published. The menu entry, enquiry type and home page section come with Phase 3
- Existing databases are updated automatically at container start, after a backup. The unused template fields on Pages stay in those databases; new ones don't have them
- The editor guide is `devdocs/editor-guide.md`. Inviting people and assigning roles needs an admin

- Create the collections and migrations; import the five studios and any approved essays
- Move relationships into CMS fields; remove hardcoded fallbacks and the three empty plugins
- Set up roles and write a short editor guide

**Done when:** an editor can add a studio, article or programme and see it live without a developer.

### Phase 3: New structure
**Built 25 December 2026.** Notes on how it was done:
- Programmes appear in the menu, footer, home page and contact form once one is published. Three draft programmes are added to databases that have none; SREDSOL must correct and publish them
- `/thinking` redirects to `/research`, which can be filtered by type. Article addresses did not change. `/technology` moved from the menu to Explorations and the footer
- The enquiry form sends by email. Ticketing (decision 5) can be added in `src/pages/contact.astro` when its specification exists
- Section 6.2 assumed Astro's origin check was on, but EmDash turns it off, so the form does its own
- Partnerships are an enquiry route until there are partners to name. "About SREDSOL" shows once an editor creates the page `company`
- Databases created earlier keep their old Privacy text, which doesn't mention the form; an editor must update it

- New navigation, footer and redirects
- Build Programmes and Research; extend Company and Contact
- Enquiry form, site search and SEO

New pages reuse existing components. The homepage gains one compact Programmes section and is otherwise unchanged.

**Done when:** every launch row in 4.2 is live on staging with approved content.

### Phase 4: Launch readiness
- E2E tests for all main journeys, on desktop and mobile
- Accessibility: automated checks plus keyboard and screen reader testing
- Performance and basic load testing against section 8
- Backups running and **a restore actually performed**; uptime and error alerts working
- Legal review of Privacy and Terms

**Done when:** the checklist in section 9 is complete.

### Phase 5: Launch and after
- Launch at a quiet time, with the previous site ready to restore. The steps are in [`launch-day.md`](launch-day.md)
- Watch errors, 404s and enquiry delivery closely for the first two weeks
- Then News & Events, Scientific Media, Competitions, and a separate brief for the Virtual Museum

### Order and dependencies

```
Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Launch
   └──────── content writing and approval ────────┘
```

The enquiry form also needs the Ticketing API's specification and a test account. If those are late, launch with email delivery and connect Ticketing afterwards.

---

## 8. Quality targets

Proposed targets; none has been measured yet except where section 2 says so.

| Area | Target |
|---|---|
| Largest Contentful Paint, mobile | Under 2.5 s |
| Interaction to Next Paint | Under 200 ms |
| Layout shift | Under 0.1 |
| Homepage HTML, uncompressed | Under 120 KB (now 210 KB, since all CSS is inlined) |
| Accessibility | WCAG 2.2 AA |
| Uptime | 99.9% monthly |
| Data loss after a failure | At most 1 hour of edits |
| Time to restore | Under 1 hour |

One hour of data loss requires hourly snapshots or continuous replication of SQLite. A nightly backup alone won't meet it. Staging now has a nightly Dokploy volume backup, so up to a day of edits can be lost unless the hourly backup is turned on too.

---

## 9. Launch checklist

**Content**
- [ ] Every page approved by a named person
- [ ] Privacy and Terms reviewed by a lawyer for the places SREDSOL operates
- [ ] Contact details and social links confirmed
- [ ] Studio status and links accurate; simulations labelled
- [ ] Consent recorded for all identifiable people

**Technical**
- [ ] All CI checks pass on the release commit (staging's commit `65da1c9` passed)
- [x] Old URLs redirect; no broken internal links (staging, 26 December 2026)
- [ ] Sitemap, RSS, search and social previews checked on the production domain
- [x] Test enquiry received by email (staging, 26 December 2026). Ticketing is not connected yet; see section 6.2
- [ ] CMS invitation email received

**Operations**
- [ ] Restore from backup rehearsed (passed locally with a volume copied while the site was in use; repeat once with a real Dokploy backup)
- [ ] Rollback rehearsed (passed locally, one version back and forward again; repeat once in Dokploy)
- [ ] Alerts reach a real person
- [ ] At least two people can administer the CMS and hosting

The last item directly supports the goal of reducing dependency on the founder.

---

## 10. Main risks

| Risk | Response |
|---|---|
| Content isn't ready | Start now, name an owner per page, and cut sections rather than publish weak ones |
| EmDash upgrades change behaviour or data | Pin the version, test upgrades on staging, keep regular content exports |
| Single server and SQLite | Suitable for this traffic; rely on backups and tested restores. Don't run two copies of the app on one database |
| Scope grows to all 13 sections | Hold to decision 2; add sections only when they have content and an owner |
| Losing existing search traffic | Audit the current site before launch and redirect old URLs |

---

## 11. Not included

- Building Buzz, LiveKit, n8n, Knowledge Studio or the Ticketing API
- User accounts, payments or course delivery on the website
- A new visual design
- Additional languages

---

## 12. Next step

Review section 3. Decisions 1 to 5 can be answered with "agree" or a change; decision 6 needs information. Phase 0 can start straight away, because nothing in it depends on the content or navigation choices.
