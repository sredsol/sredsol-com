# Editor guide

How to change what `sredsol.com` says. No developer or redeploy is needed.

Sign in at `/_emdash/admin`. Changes to published entries go live as soon as you publish them; search can take up to 30 seconds to catch up.

## What you can edit

| In the admin | On the site |
|---|---|
| **Studios** | The ways of exploring on `/studios` and the home page |
| **Programmes** | The list on `/for-schools`, each programme's page and the contact form. The list is hidden until the first one is published |
| **Posts** | `/research`, each article at `/thinking/…`, the home page |
| **Pages** | LearningOS, For Schools, Technology, the introduction on `/studios`, Contact, Privacy, Terms, and "About SREDSOL" on the Company page |

The home page, the menu, the drawings, the rest of the Studios and Company pages, and a few section titles are still in code. Ask a developer to change those.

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

## Change the Studios page

The page shares how students explore. It does not open a Studio or list features.

- **Introduction:** open **Pages**, then `studios`. The hero title, subtitle and content are the top of the page.
- **Ways of exploring:** open **Studios**. Each entry has a **Name**, one verb, **A question to start from** and **What the student does**. Pick an **Emblem** for its subject.
- **What students have made:** describe themes only. Never name a student or a school. An entry without a verb, such as MathArt, appears only in this part of the page.
- **Software credits:** fill this in when a Studio builds on someone else's software.
- **Order** sorts the entries, lowest first.

**Old studios (not shown)** holds the entries from the first version of the site. The site no longer uses them.

## Change LearningOS, For Schools or Technology

Open **Pages** and choose the entry.

- In **Content**, each *Heading 2* starts a new band across the page. Each *Heading 3* below it becomes a column. Bulleted lists work too.
- **Steps** are the seven steps on LearningOS, and the installation phases on For Schools. **What the school does** shows only on For Schools.
- **Common questions** show on For Schools.
- On For Schools, the first two *Heading 2* sections come before the installation phases. The rest come after.

Keep to what a school's agreement can support: no prices, response times, guarantees or results, and no school's name without written permission.

## Add a programme

Open **Programmes** and fill in **Name**, **Summary**, **Who it is for** (it follows the word "For", as in "For science teachers"), **What is included** and **How it works**. Publish it, then check `/for-schools`. Visitors can then also choose it in the contact form.

Three drafts come with the site: Professional Support, Teacher Development and School Solutions. They are suggestions. Check that each describes what SREDSOL really offers before you publish it.

## Add "About SREDSOL"

Open **Pages** and create a page with the slug `company`. Its title and content appear on the Company page, above the principles. Use it for the company's history, people and place.

## Add an article

Open **Posts**. Choose a **Type**; visitors can filter `/research` by it. Then set **Publish date** and **Author**, and add a **Description**; search engines and social networks show it. **Tags** is a list in this form: `["LEARNING", "OBSERVATION"]`. **Cover image** and **PDF download** are optional; without a cover image, the site draws one.

## Add an interactive to an article

In the article's content, type `/` on an empty line and look under **Interactives**. Fill in the form and choose **Insert**. Use **Preview** to try it before you publish.

### Graph with sliders

Write a formula with `x` and your own slider names, such as `a sin(b x)`. Then add one slider for each name (up to four) and set its lowest, highest and starting values.

- You can use `+ - * / ^`, brackets, `pi`, `e` and `sin cos tan asin acos atan sqrt abs exp ln log floor round`. Angles are in radians. `log` is base 10.
- `2x` and `a sin(x)` multiply. Functions need brackets: `sin(x)`, not `sin x`.
- A slider's name has letters only, and can't be `x`, `e`, `pi` or a function.
- Leave the y range empty and the graph chooses one.
- Always fill in **What the graph shows**. Screen readers read it out.
- If something is wrong, the preview says what to fix.

### Question

Write the question and at least two answers, and mark the correct ones. Readers can check their answer as often as they like. Nothing is sent or saved.

### Interactive page (HTML)

Paste a complete HTML page, or part of one, with its own styles and scripts. Readers press **Start** to run it.

- The page is cut off from the website. It can't read cookies, save anything, send forms or fetch data. Pictures and models must be inside the HTML, or pictures uploaded to this site's Media.
- It can load code libraries, such as three.js, from `unpkg.com`, `cdn.jsdelivr.net` or `cdnjs.cloudflare.com`. Other addresses are blocked. The reader's browser contacts those services after **Start**.
- Set the height so that the whole interactive fits, and check it on a phone.
- If it shows readings that aren't from a real instrument, turn on the **SIMULATION** label.
- Only paste code you trust and are allowed to publish.
- It works in **Posts** only. The other two blocks also work in Pages and Programmes.

Don't use EmDash's own **HTML** block for interactives: it removes scripts.

## If something goes wrong

- **A page says it can't be loaded:** the CMS has a problem. Tell a developer; the server log has the details.
- **You published a mistake:** open the entry and unpublish it, or restore an earlier revision.
- **You deleted something:** look in the collection's trash first.
