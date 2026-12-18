# Terraform Engineering Academy

A static learning portal for Terraform: a sixteen-stage curriculum with source-verified lessons, step-through diagrams, knowledge checks, rubric-scored assignments, placement, glossary, search and mastery tracking.

**Live site:** https://amolvgaikwad.github.io/terraform-engineering/

## How this copy differs from the Claude-hosted version

The academy is also published as a Claude artifact. That version saves progress to the learner's Claude account and offers an AI review of assignments. This copy runs on any static host, so:

- Progress, bookmarks and assignment drafts are saved in the browser's `localStorage` only (key `tea-progress`). There are no accounts and no server.
- Assignments are self-assessed against the rubric. There is no AI review.
- Third-party libraries are served from `vendor/`, not a CDN, and a Content-Security-Policy allows scripts only from the site itself. See `vendor/README.md`.

## Layout

GitHub Pages publishes the root of the `gh-pages` branch. `.nojekyll` turns off Jekyll, so every file is served as it is.

```
index.html             Page shell and views
boot.js                Runs before the libraries (Prism config, table labels)
app.js                 Routing, progress, gating, quizzes, assignments, search
visuals.js             Step-through diagrams
styles.css
content/               Course content, kept separate from the UI
  curriculum.json      Stages, lessons, prerequisites, versions, sources, verification status
  assessments.json     Knowledge checks, assignment rubrics, placement questions
  glossary.json
  lessons/<id>.md      Lesson text
content.js             Generated bundle of content/ (do not edit by hand)
vendor/                Pinned third-party libraries
tools/build_content.py Rebuilds content.js from content/
```

## Editing content

1. Edit or add files under `content/`. A new lesson needs `lessons/<id>.md` plus entries in `curriculum.json` and `assessments.json`.
2. Run `python3 tools/build_content.py`.
3. Commit and push to the `gh-pages` branch. GitHub Pages redeploys within a minute or two.

## Running locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk also works, because the content is bundled in `content.js`.
