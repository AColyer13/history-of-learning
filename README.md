# The History and Art of Learning

A minimal Next.js skeleton for a site about how humans have learned and been taught, and about the evidence-based craft of learning well: the history of pedagogy, schools and universities, memory science, spaced repetition, retrieval practice, deliberate practice, effect sizes of study techniques, and myths such as learning styles.

The app is a skeleton. The home page has a title and a short intro placeholder. Working sections will be added later. Source notes for the topic live in [`research/`](research/).

## GitHub Pages

A zero-dependency static reading room is built from the research record:

```bash
node scripts/build.js
```

That writes `_site/` with hash routing (`#/...`) so the same files work under `https://acolyer13.github.io/history-of-learning/`. The Pages workflow builds on every pull request and deploys from `main`.

## Stack

- Next.js (App Router)
- React
- TypeScript

## Run locally

```bash
npm install
npm run dev
```

The dev server defaults to port 3000. To use another port:

```bash
npm run dev -- --hostname 0.0.0.0 --port 3457
```

Then open `http://127.0.0.1:3457`.

## Build

```bash
npm run build
npm start
```

## Layout

- `app/layout.tsx` — shared header, footer, and metadata
- `app/page.tsx` — home page placeholder
- `research/` — research brief and cycle notes (not rendered by the app)
