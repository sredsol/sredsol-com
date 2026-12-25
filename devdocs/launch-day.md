# Launch day: moving to sredsol.com

Written 26 December 2026. The domain change was rehearsed locally with the image staging runs. The Dokploy steps have not been rehearsed.

## Before you start

- [ ] Everything in section 9 of `production-plan.md` is ticked
- [ ] A backup of the old site exists
- [ ] A quiet time is chosen, and two people with Dokploy access are available

## Retire the old site

Decided 26 December 2026: the site now at sredsol.com is retired at launch. The personal site is `blog.sredsol.com`, which is separate and stays as it is.

- **Articles:** all seven are on the blog under the same names. The company site redirects `/post/…` to them (`src/pages/post/[...slug].ts`).
- **Lesson pages:** `/examples` and `/apstate` are not kept. LearningOS replaces those fixed activities with Studios and teacher assignments. The addresses show "not found".
- **Other pages:** `/`, `/about`, `/services`, `/team`, `/blog`, `/docs`, `/contact`, `/client-success`, `/our-clients`, `/appointment`, `/privacy-policy` and `/terms` open company pages instead. Pages under `/docs/` show "not found".
- **On launch day:** stop the old site but do not delete it. It is the way back if the launch goes wrong. Delete it after two quiet weeks, once its backup has been checked.

## Set up production beside staging

Keep `new.sredsol.com` as staging, so changes can still be tried there first.

1. In Dokploy, create a second service from the same repository. **Turn automatic deploys off** for it, so a push reaches staging first and production only when you press Deploy.
2. Give it its own volume at `/app/data`. Never share staging's volume: two servers must not use one SQLite file.
3. Copy staging's environment variables, then change:
   - `SITE_URL=https://sredsol.com`. CMS sign-in links and passkeys follow this value, so it must be exact.
   - `S3_BUCKET`: a separate media bucket for production, holding a copy of staging's files. With a shared bucket, deleting an image on staging would delete it from production.
   - `ENQUIRY_EMAIL`: the mailbox for real enquiries.
4. Give the new bucket a CORS rule that allows `https://sredsol.com`, or image uploads in the CMS will fail. The rule is in `SETUP.md`, under media storage.
5. Stop the new service, restore staging's latest volume backup into **its** volume, and start it.
6. Set up its own nightly volume backup, to a private bucket.

## Switch

1. Take a final backup of the old site and of the new service.
2. In Dokploy, remove `sredsol.com` from the old site, stop that site, and add the domain to the new service, port 4321, with HTTPS. Both sites run on the same server, so DNS does not change.
3. Wait for the certificate, then open https://sredsol.com.
4. `www.sredsol.com` has no DNS record today. If you want it, add one and redirect it to `sredsol.com`.

## Check, in this order

- [ ] `https://sredsol.com/healthz` says `ok`
- [ ] `https://sredsol.com/post/mathart-i` opens the article on the blog, and the blog itself still works
- [ ] Home, LearningOS, Studios, For Schools, Research, Company and Contact open
- [ ] The search block is gone: this prints nothing

  ```bash
  curl -sI https://sredsol.com | grep -i x-robots-tag
  ```

- [ ] Staging still has it: this prints `noindex, nofollow`

  ```bash
  curl -sI https://new.sredsol.com | grep -i x-robots-tag
  ```

- [ ] A test enquiry arrives
- [ ] Sign in to the CMS with **Sign in with email link**. Passkeys made on staging do not work on the new address, so each person adds a new one
- [ ] Upload an image in the CMS and see it on a page
- [ ] The uptime monitor watches `https://sredsol.com/healthz`

Then add the site to Google Search Console and submit `https://sredsol.com/sitemap.xml`.

## If something goes wrong

Start the old site and move `sredsol.com` back to it in Dokploy. DNS has not changed, so it takes effect as soon as Dokploy applies it. Browsers remember for one day that sredsol.com needs HTTPS, so the old site must be served over HTTPS too.

## The first two weeks

Look every day at the uptime monitor, the container log and the enquiry mailbox. After two quiet weeks, `Strict-Transport-Security` can be raised above one day.
