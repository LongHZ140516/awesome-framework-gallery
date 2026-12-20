# Paper Gallery Website

> [!NOTE]
> **License & Usage Policy**
> 
> This source code is intended **exclusively for academic research and educational purposes**. Any form of commercial utilization, monetization, or unauthorized redistribution (secondary distribution) is strictly prohibited.

## 🛠 Prerequisites

- [Node.js](https://nodejs.org/) (Latest LTS version recommended)
- [Git](https://git-scm.com/)

## 🚀 Quick Start

### 1. Clone the repository
Clone the `web` branch specifically:

```bash
git clone -b web https://github.com/LongHZ140516/PaperGallery.git
cd PaperGallery
```

### 2. Install dependencies
Install the required packages using npm:

```bash
npm install
```

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:4321/PaperGallery/](http://localhost:4321/PaperGallery/) in your browser to view the site.

## Browsing figures

Choose a color on a featured print or hover over a gallery card to explore nearby colors. Open Quick view to browse the current results on a thumbnail strip. Use the arrows, swipe or start the five-second slideshow. Manual navigation and hiding the tab pause playback.

## GitHub Pages submissions

Pushing the `web` branch runs the Pages workflow. The default `npm run build` creates the public static site and runs the gallery checks. The public Submit form requires only a paper link. It prepares an email to papergallery@163.com for the visitor to send, or they can copy the text into webmail. There is no public upload endpoint or automatic publication.

Review the proposed figure, source, attribution and permission before adding anything to the gallery. The local review inbox does not read the mailbox. For a paper you decide to process, use the local collector below or the local upload form. Approve locally, inspect the generated changes and push only reviewed files to `web`.

## Local gallery and review inbox

Use Node 22.12+ or Node 24. Start the full preview from the repository root.

```sh
npm ci
npm run local
```

Open [the gallery](http://127.0.0.1:4321/PaperGallery/), [submit a figure](http://127.0.0.1:4321/PaperGallery/submit/) or open [the review inbox](http://127.0.0.1:4321/PaperGallery/review/). The first run prepares thumbnails and palettes. Later builds reuse cached derivatives. Use `npm run build:local` to include uploads and the inbox, then `npm run preview` to serve the build. Set `PORT` to change the local port.

- The server listens on the loopback interface. Keep it local. The generated sign-in key is in `.local-review/access.txt`. Do not share or commit this folder. Restart the server after replacing the key to invalidate active sessions.
- On Submit, drop, paste or select a still JPG, PNG or WebP up to 8 MB and 24 megapixels. If a paper URL matches the gallery, you can fill empty fields from that record. Preview and zoom before confirming permission and sending. The file and draft stay in the tab until you send them.
- Save the receipt reference. Use **Check submission status** with the reference and original email to read feedback. A returned submission can be reopened from a blank draft. Attach the image again and resubmit to receive a new reference.
- In Review, filter by status or source and search by title, author, venue, topic or reference. Use arrow keys in the list to switch entries. Edits and unsent notes stay in memory while switching entries. Leaving the page or signing out clears those drafts. Confirm each action individually. Approving a collected item also requires a permission check.
- Images awaiting review, private email addresses and decisions stay under `.local-review/inbox/`. Notification previews are written as local `.eml` files in `.local-review/outbox/`. No mail is delivered. Anyone with access to those files can read the submissions.
- Approval writes a sanitized JPEG and a Markdown record into the chosen category in this checkout. The preview switches to the new build after it succeeds. Returned or rejected submissions stay private. A contributor can submit a corrected version. Remove obsolete records and images from the private folder when no longer needed.
- The preview never commits, pushes or deploys. The existing GitHub Pages workflow publishes the static build from the web branch.
- `npm run dev` serves the front end only. Re-run the build after changing Markdown or images. `scripts/catalog.mjs` derives the gallery index, previews and palettes. Caches live in `.gallery/` and `public/media/`. Build from a clean checkout for release. The full Git history gives the most accurate dates for "Recently added".
- Gallery filters are reflected in the URL. Saved collections, language and theme are local to each browser. Use Ctrl/Cmd + K for search, arrow keys for figure navigation and Esc to close the viewer.

### Collect candidates locally

Run these commands from the web checkout after the initial build. Use a trusted, manually selected manifest. A collection run never approves entries, sends email or writes to the published catalog.

```sh
npm run collect -- discover
npm run collect
npm run collect -- .local-review/my-sources.json
npm run check:gallery
```

- `discover` reads project links already listed on papers, deduplicates them against project examples and the private inbox, and writes `.local-review/project-links.json`. It makes no website visits. Copy a small selection into a separate JSON array before running a batch.
- The default manifest [scripts/sources.json](scripts/sources.json) has one example for each category. The collector uses curl for single-image figures from arXiv HTML. Website previews use an isolated, signed-out Chrome profile. Install Chrome locally or set `PG_CHROME` to a Chromium executable. Only collect pages you have permission to access. Check the source terms before sharing any preview.
- Each object has a `kind` and either an arXiv identifier with a figure number, a gallery paper ID in `from` for project examples, or an HTTPS `url` with a `title`. Optional fields include `tags` and `authors` arrays, `year`, `venue` and `license`. A separate `preview` URL can point to a live demo. Set `poster` to true to let the first same-origin video load for the screenshot. To use an existing JPG, PNG or WebP, provide `file` relative to the JSON file along with the source URL and title.
- On re-runs, previously collected figure identifiers and existing site URLs are skipped. Image bytes are also checked before and after conversion. Different encodings and crops can still require manual review. Inspect failures in `.local-review/last-collection.json` and retry after fixing the source. Review correctly identified figures, titles, dates, authors and publication venues in the [local inbox](http://127.0.0.1:4321/PaperGallery/review/). Enter the license or permission basis and confirm it before approval. Local candidates have no contributor email.
- Approval produces a Markdown file with YAML front matter and a matching JPEG. Figures go under `images/{header,pipeline}/paper`, projects under `project_page/examples/paper`, templates under `project_page/templates/web` and tools under `tools/{color,icon,repository}/web` inside `src/content`. Images live under the corresponding category in `public/images`, `public/project` or `public/tools`. Use the category pages or sort by recent additions to find approved items.
