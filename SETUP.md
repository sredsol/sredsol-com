# Setup & Deployment

This site is server-rendered Astro backed by the EmDash CMS. Local dev uses
SQLite + local file storage with zero config; production self-hosts on Dokploy
with SQLite on a persistent volume and media on Cloudflare R2.

## Prerequisites

- Node.js 24+ (`nvm use` reads `.nvmrc`)
- pnpm 10+ (`corepack enable`; the exact version is pinned in `package.json`)
- For production media: a Cloudflare account with an R2 bucket (optional)

## Local development

```bash
pnpm install
cp .env.example .env   # optional locally; set SITE_URL for correct prod URLs
pnpm exec emdash seed --database data/emdash.db --uploads-dir data/uploads
pnpm update-content-model --apply   # also after pulling changes
pnpm dev
```

`pnpm dev` runs `emdash dev`, which:

1. Starts the Astro dev server on http://localhost:4321
2. Runs database migrations against `./data/emdash.db` (SQLite)

The two commands before it load the collections and first content (`seed/seed.json`), and the
studios (`seed/studios.json`). Both are safe to run again.

Then:

- Site: http://localhost:4321 — English at `/`
- Admin: http://localhost:4321/_emdash/admin — create the owner account on first visit

Local uploads are written to `./data/uploads` and served by EmDash. The `./data`
directory is gitignored and safe to delete to reset to a clean seeded state.

## Editing content

- Studios, programmes, posts and pages are edited in the admin panel. See
  [the editor guide](devdocs/editor-guide.md).
- Routes read EmDash at request time; no rebuild is needed.
- Run `pnpm types:cms` after changing collection schemas to refresh generated types.
- Run `pnpm export-seed` to snapshot current content back into a seed file.

## Build

```bash
pnpm build     # outputs the server build to dist/ (Node adapter, standalone)
pnpm start     # run the production server: node ./dist/server/entry.mjs
```

The server listens on `HOST`/`PORT` (defaults `0.0.0.0:4321`).

## Environment variables

Set these in production (Dokploy → service → Environment). See `.env.example`.

| Variable | Required | Purpose |
|----------|----------|---------|
| `SITE_URL` | recommended | Public production URL (canonical/OG/sitemap) |
| `DATABASE_URL` | no | Leave unset in Docker. The path is compiled in at build time, and the image refuses to start with any other value |
| `S3_ENDPOINT` | for R2 | R2 S3 endpoint `https://<accountid>.r2.cloudflarestorage.com` |
| `S3_BUCKET` | for R2 | R2 bucket name (presence of this switches storage to R2) |
| `S3_ACCESS_KEY_ID` | for R2 | R2 access key (secret) |
| `S3_SECRET_ACCESS_KEY` | for R2 | R2 secret key (secret) |
| `S3_REGION` | no | `auto` for R2 |
| `S3_PUBLIC_URL` | no | Inert — media is served via EmDash's proxy route; leave empty |
| `BACKUP_S3_BUCKET` | for backups | A **separate, private** bucket for hourly database backups. Without it there are none |
| `BACKUP_S3_ENDPOINT`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY` | no | Only if the backup bucket needs other keys than `S3_*` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | for email | Mail server for CMS invitations and the contact form |
| `ENQUIRY_EMAIL` | no | Where the contact form sends enquiries. Defaults to `contact@sredsol.com` |
| `RESEND_API_KEY` | no | Used instead of SMTP. Enables magic-link sign-in / invites via Resend (auto-selected when set) |
| `EMAIL_FROM` | for email | Verified sender, e.g. `Acme <noreply@your-domain>` |
| `DISABLE_SECURITY_HEADERS` | no | Set to `1` to turn off the built-in CSP/HSTS middleware |

If `S3_BUCKET` is empty, EmDash falls back to local filesystem storage under `./data/uploads`.

Without SMTP or Resend settings, EmDash uses copy-link invites, and the contact form says the
message wasn't sent and shows the email address. The form's limits (5 messages per visitor and
50 in total every 10 minutes) are kept in memory, so they reset at a restart.
When changing the public URL, also update the value stored in the database (used to build
outbound email links): `pnpm set-site-url https://your-domain`.

Uploads `PUT` directly to R2 from the browser, so the bucket needs a CORS policy
allowing your site origin (`GET`, `PUT`, `HEAD`). The bucket can stay private: EmDash
serves media through its own proxy route (`/_emdash/api/media/file/<key>`) that streams
objects from R2, so the admin always shows that path even though the file lives in R2.

## Deploy to Dokploy (Docker)

The repo ships a multi-stage `Dockerfile` that builds the standalone Node server.

1. Push the repo to GitHub.
2. In Dokploy, create an **Application** from the repository (Dockerfile build).
3. **Mount a persistent volume at `/app/data`** so the SQLite database and any local
   uploads survive redeploys. (With R2 configured, media goes to R2; the volume still
   holds the database.)
4. Set environment variables (`SITE_URL`, the `S3_*` R2 credentials, optional analytics).
5. Expose port `4321` and point your domain at the service.
6. Deploy. On first boot, run migrations/seed once (see below).
7. Enable compression at the proxy (see below) for best Lighthouse performance.

### Compression (gzip / Brotli)

The Astro Node adapter serves HTML/CSS/JS **uncompressed**. Compress at the **Traefik**
reverse proxy Dokploy runs: add a `compress` middleware (excluding `text/event-stream` so
EmDash live preview keeps working) and attach it to the app's router. Verify with
`curl -sI -H "Accept-Encoding: br,gzip" https://your-domain | grep -i content-encoding`.
The app also compresses its own HTML at a fast setting, so Traefik mainly covers CSS, JS and other assets.

### Security headers (CSP / HSTS)

`src/middleware/security-headers.ts` sends a strict, hash-based `Content-Security-Policy`
(no `'unsafe-inline'` for scripts) plus HSTS, `X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy`, and `Permissions-Policy` on server-rendered pages. Astro middleware
doesn't run for static assets, so also add a Traefik `headers` middleware for blanket
coverage. HSTS is set to one day, without subdomains, until every subdomain is on HTTPS.
Disable the app-level middleware with `DISABLE_SECURITY_HEADERS=1`.

### Cloudflare R2

Create an R2 bucket and an S3 API token (Access Key ID + Secret). Set `S3_ENDPOINT`,
`S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`, and add a CORS policy on the
bucket allowing your site origin (`GET`, `PUT`, `HEAD`) for browser uploads. The bucket
can stay private — media is delivered through EmDash's same-origin proxy route, so
`S3_PUBLIC_URL` is not required.

### Database, migrations & seeding

The SQLite database is **runtime state**, not source code — it lives on the `/app/data`
volume and is intentionally gitignored. It gets there as follows:

- **Schema migrations** run automatically the first time the server handles a request,
  so the database file and tables are created on the volume with no manual step.
- **First content** is loaded by the container's `docker-entrypoint.sh`, which runs
  `emdash seed` from `seed/seed.json` **only when the database doesn't exist yet** (a
  fresh volume).
- **New collections and fields** are then added by `scripts/update-content-model.mjs`, at
  every start. It does nothing when the database is current. Otherwise it first saves a
  backup next to the database (`emdash-before-content-model-*.db`), and it never changes
  content that is already there. If it fails, the container stops and the log says why.

So a first Dokploy deploy on an empty volume comes up already populated. To seed or
re-seed manually (e.g. running outside Docker), run the CLI against the data directory:

```bash
pnpm exec emdash seed --database data/emdash.db --uploads-dir data/uploads
pnpm update-content-model --apply
```

Content edits then happen through the admin panel and require no redeploy. The first
visit to `/_emdash/admin` prompts you to create the owner account.

**Changing the schema.** Add new collections and fields to `seed/seed.json`; the next deploy
adds them to the live database. Renaming or removing a field is not automatic: write a
migration and rehearse it on staging.

**Upgrading EmDash.** The version is pinned in `package.json`. An upgrade can change the
database in ways an older version can't read, so rolling back means restoring the backup as
well as the old image. Try each upgrade on a copy of the database first.

### Backups and restoring

There are two ways to back up. Use at least one, and restore a copy once before you rely on it.

**1. Dokploy volume backup (daily).** In the service's **Volume Backups**, back up the volume
mounted at `/app/data`. It holds the database with its accounts. Media in R2 and environment
variables are separate. Send the copies to a **private** bucket, never the media bucket: the
website serves that bucket's files to anyone. To restore, stop the service, restore into the
volume, start it again and check `/healthz`. You can lose up to a day of edits.

**2. Hourly database backup, built in.** Set `BACKUP_S3_BUCKET` to back up the whole database, accounts included, every hour and
after a deploy. Create a new R2 bucket for it with public access off, and a token that can
read and write only that bucket. It can't be the media bucket: the website serves those
files to anyone, so the backup refuses to run.

Backups from the last 48 hours are kept, then one a day for 30 days. Staging and
production can share a bucket; each has its own folder, named after `SITE_URL`.

To restore, open a terminal in the container and run these from `/app`:

```bash
node scripts/backup.mjs list
```

```bash
node scripts/backup.mjs restore <name>
```

Then restart the service. The restore checks the backup first, and the database it
replaces stays in `/app/data` as `emdash-before-restore-*.db`. Delete that file when you
no longer need it.

A backup does not hold media files or environment variables. Keep a copy of the
variables in your password manager.

EmDash can also store a daily copy of the content, without accounts, under
**Settings → Backups** in the admin. It is a useful second copy, not a replacement.

### Monitoring

Point an uptime monitor that alerts a person at both addresses. Each answers 200 when all
is well and 503 when not:

| Address | Fails when |
|---|---|
| `/healthz` | The CMS or database is down. Pages may still seem to load |
| `/healthz/backup` | The built-in hourly backup has not run for three hours, or is not set up. It can't see Dokploy's backups, so don't monitor it if you use only those |

Docker also checks `/healthz` every 30 seconds and marks the container unhealthy after
three failures.

The server runs as the user `node`, not as root. At each start the container first gives
that user the files in `/app/data`, so volumes from older versions keep working.
It can write only there, so anything the site stores must go in that folder. CMS sign-ins
are in `/app/data/sessions`: they survive a deploy and end after 30 days.

**Removing the old template content.** Databases created before December 2026 hold the
starter template's posts and pages. In the container, from `/app`, preview the change, apply it
(it makes a backup first), then restart the service:

```bash
pnpm remove-template-content
pnpm remove-template-content --apply
```

The four SREDSOL essays arrive as **drafts**. Review and publish them in the admin.

## Staging

`https://new.sredsol.com` is the staging site. Every host except `sredsol.com` and
`www.sredsol.com` sends `X-Robots-Tag: noindex`, so staging stays out of search results
without a setting of its own.

## CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

- lint, type-check, KPI, i18n, registry and secret checks, plus unit tests
- a production build with the Playwright suite against a freshly seeded database,
  including automated accessibility checks of every kind of page in light and dark
- a Docker build with `scripts/smoke-docker.sh`, which checks that pages load and
  that data survives a redeploy, and `scripts/smoke-backup.sh`, which deletes content and
  restores it from a backup

The dependency audit fails the build on high or critical advisories in production
packages.

To run the browser tests locally after a Playwright update, first run
`pnpm exec playwright install chromium`. They also need the test content:
`pnpm exec emdash seed src/test/fixtures/content.json --database data/emdash.db`.
It is published, so use a database you can throw away.
