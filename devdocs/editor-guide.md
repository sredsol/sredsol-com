# Editor guide

How to change what `sredsol.com` says. No developer or redeploy is needed.

Sign in at `/_emdash/admin`. Changes to published entries go live as soon as you publish them; search can take up to 30 seconds to catch up.

## What you can edit

| In the admin | On the site |
|---|---|
| **Studios** | The ways of exploring on `/studios` and the home page |
| **Programmes** | Our services: the **Services** list on LearningOS, For Schools and Partnerships, each service's page and the contact form. The list is hidden until the first one is published |
| **Posts** | `/research`, each article at `/thinking/…`, the home page |
| **Partners** | The list on `/partnerships`. It is hidden until one partner has given permission |
| **Pages** | LearningOS and its part "What a student submits" (`student-work`), "Upcoming from SREDSOL" on the home page (`upcoming`), For Schools, Technology, Company, Partnerships, the introduction on `/studios`, Contact, Privacy and Terms |

The home page, the menu, the drawings, the rest of the Studios page, and a few section titles are still in code. Ask a developer to change those.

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

## Add pictures

- **Pages** have a **Picture at the top** and a caption. It works on LearningOS, Studios, For Schools, Technology, Partnerships and Company, and stays hidden while it is empty.
- **Studios** have a **Picture** for their card on `/studios`. A Studio without one shows its emblem, and the Math Studio shows our algebra tiles drawing.
- Upload the large original. Visitors get a smaller copy that fits their screen.
- Fill in **What the picture shows**, the box below the picture. Screen readers read it to people who can't see it.
- Use a demo account for screenshots. Check that no name, school, message or real reading about a person is visible.
- Student work needs consent, even without a name. For anyone under 18, a guardian must consent.

## Change the Studios page

The page shares how students explore. It does not open a Studio or list features.

- **Introduction:** open **Pages**, then `studios`. The hero title, subtitle and content are the top of the page.
- **Ways of exploring:** open **Studios**. Each entry has a **Name**, one verb, **A question to start from** and **What the student does**. Pick an **Emblem** for its subject.
- **What students have made:** describe themes only. Never name a student or a school. An entry without a verb, such as MathArt, appears only in this part of the page.
- **Software credits:** fill this in when a Studio builds on someone else's software.
- **Order** sorts the entries, lowest first.

**Old studios (not shown)** holds the entries from the first version of the site. The site no longer uses them.

## Change LearningOS, For Schools, Technology, Company or Partnerships

Open **Pages** and choose the entry.

- In **Content**, each *Heading 2* starts a new band across the page. Each *Heading 3* below it becomes a column. Bulleted lists work too.
- **Steps** are the seven steps on LearningOS, and the installation phases on For Schools. **What the school does** shows only on For Schools.
- **Common questions** show on For Schools.
- On Partnerships, **Steps** are "How a partnership begins". The first *Heading 2* section comes before the partners and the steps. The rest come after.
- `upcoming` lists services that are planned but not open. Give no dates until they are certain. When one opens, remove it here and add it as a service. Unpublish the page to hide the section.
- `student-work` is the part "What a student submits" on LearningOS. Say "where the Studio records them" about steps: not every Studio does.
- On For Schools, the first two *Heading 2* sections come before the installation phases. The rest come after.

Keep to what a school's agreement can support: no prices, response times, guarantees or results, and no school's name without written permission.

## Add a service

Open **Programmes** and fill in **Name**, **Summary**, **Who it is for** (it follows the word "For", as in "For science teachers"), **What is included** and **How it works**. In **Full description**, the first main heading and its text appear above **How it works**; the rest appear below **What is included**. Publish it, then check `/for-schools`. Visitors can then also choose it in the contact form.

Three drafts come with the site: Professional Support, Teacher Development and School Solutions. They are suggestions. Check that each describes what SREDSOL really offers before you publish it.

## Add a partner

Name a partner only after they agree **in writing**. Then open **Partners** and fill in:

- **Name**, **Kind of partner** and **Stage**.
- **One factual sentence**, such as "Pilot planned for 2027". No results, praise or promises.
- **Logo**, if they sent one for this use, and their **Website** with `https://`.
- **We have written permission…**: tick it once you have the message or letter, and keep that on file.

Publish it and check `/partnerships`. Without the tick, a published partner stays hidden. If a partner withdraws, untick the box and publish: the name disappears at once.

## Add an article

Open **Posts**. Choose a **Type**; visitors can filter `/research` by it. Then set **Publish date** and **Author**, and add a **Description**; search engines and social networks show it. **Tags** is a list in this form: `["LEARNING", "OBSERVATION"]`. **Cover image** and **PDF download** are optional; without a cover image, the site draws one.

## Write math

**In a sentence:** put dollar signs around it. `a period $T = 2\pi\sqrt{L/g}$` is drawn as math. It works in articles, in page sections, and in the questions, answers and prompts of interactives.

**On its own line:** type `/` and choose **Equation**. Long equations scroll sideways on phones.

| To write | Type |
|---|---|
| A fraction | `\frac{a}{b}` |
| Powers and small numbers below | `x^2`, `v_0`, `x^{10}` |
| A root | `\sqrt{x}` |
| Greek letters | `\pi`, `\theta`, `\Delta` |
| Words and units | `9.8\ \text{m/s}^2` |
| Chemistry | `\ce{2H2 + O2 -> 2H2O}` |

- Don't put a space just inside the dollar signs: `$x$`, not `$ x $`.
- Prices such as "$5 or $10" stay as they are. If a price is ever drawn as math, type `\$`.
- Titles and descriptions are plain text, so write "x²" there.
- If an equation has a mistake, its code is shown instead. **Preview** the article before you publish.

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
- It works in **Posts** only. The other blocks also work in Pages and Programmes.

Don't use EmDash's own **HTML** block for interactives: it removes scripts.

## If something goes wrong

- **A page says it can't be loaded:** the CMS has a problem. Tell a developer; the server log has the details.
- **You published a mistake:** open the entry and unpublish it, or restore an earlier revision.
- **You deleted something:** look in the collection's trash first.
