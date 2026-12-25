# Editor guide

How to change what `sredsol.com` says. No developer or redeploy is needed.

Sign in at `/_emdash/admin`. Changes to published entries go live as soon as you publish them; search can take up to 30 seconds to catch up.

## What you can edit

| In the admin | On the site |
|---|---|
| **Studios** | `/explorations`, each studio's page, the home page, the footer |
| **Programmes** | `/programmes` and each programme's page, the home page, the menu and the contact form. The section is hidden until the first one is published |
| **Posts** | `/research`, each article at `/thinking/…`, the home page |
| **Pages** | Contact, Privacy, Terms, and "About SREDSOL" on the Company page |

The Technology and Lab pages, the rest of the Company page, the menu and the home page introduction are still in code. Ask a developer to change those.

## Who can do what

| Role | Use it for |
|---|---|
| **Contributor** | Writers. They can create drafts but not publish |
| **Editor** | Reviewers. They can edit and publish everything |
| **Admin** | People who manage users and settings. Keep at least two |

Don't give writers the **Author** role: authors can publish their own work without a review.

## Before you publish

1. Someone who knows the subject has checked it.
2. A named person stands behind it. Put their name in **Author**.
3. Every measurement, result and claim is real, and the source is known.
4. No student, teacher or client can be identified unless their consent is recorded. For anyone under 18, a guardian must consent.
5. Then an Editor publishes. Review published entries once a year.

## Add a studio

1. Open **Studios** and create an entry. The slug becomes the address: `my-studio` gives `/explorations/my-studio`. Avoid changing it later, because old links will break.
2. Fill in **Name**, **Summary**, **Domain** and **Animated preview**. The preview is a drawing and is always labelled as a simulation.
3. Set **Stage** (Live, Beta or Research) only when it is confirmed. Leave it empty to show nothing.
4. Add a **Public link** only when visitors can use it. It adds an "Open" button.
5. Pick a **Companion studio** and **Related articles**. An article link shows on both pages, so set it on one side only. Drafts stay hidden until they are published.
6. **Order** sorts the lists, lowest first. **Show on the home page** displays it there; the first four are shown.
7. Publish.

## Add a programme

Open **Programmes** and fill in **Name**, **Summary**, **Who it is for** (it follows the word "For", as in "For science teachers"), **What is included** and **How it works**. Publish it, then check `/programmes`. Visitors can then also choose it in the contact form.

Three drafts come with the site: Professional Support, Teacher Development and School Solutions. They are suggestions. Check that each describes what SREDSOL really offers before you publish it.

## Add "About SREDSOL"

Open **Pages** and create a page with the slug `company`. Its title and content appear on the Company page, above the principles. Use it for the company's history, people and place.

## Add an article

Open **Posts**. Choose a **Type**; visitors can filter `/research` by it. Then set **Publish date** and **Author**, and add a **Description**; search engines and social networks show it. **Tags** is a list in this form: `["LEARNING", "OBSERVATION"]`. **Cover image** and **PDF download** are optional; without a cover image, the site draws one.

## If something goes wrong

- **A page says it can't be loaded:** the CMS has a problem. Tell a developer; the server log has the details.
- **You published a mistake:** open the entry and unpublish it, or restore an earlier revision.
- **You deleted something:** look in the collection's trash first.
