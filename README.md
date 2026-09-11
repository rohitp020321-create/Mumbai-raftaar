# Sem III Study Bench

An installable study app for **LL.B. Second Year, Semester III (University of Mumbai)** —
syllabus tracker, case bank, flashcards, MCQ drills and answer-writing practice for
Administrative Law, Company Law, Transfer of Property, Family Law II and ADR.

Everything is in `index.html`: no build step, no dependencies, no backend.
Progress is stored in the browser on the device you study on.

## Publish it (GitHub Pages)

```bash
# from this folder
git init
git add -A
git commit -m "Sem III Study Bench"
git branch -M main
git remote add origin https://github.com/<your-username>/sem3-study-bench.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
A minute later the app is live at `https://<your-username>.github.io/sem3-study-bench/`.

## Install it as an app

- **iPhone / iPad** — open the URL in Safari → Share → *Add to Home Screen*
- **Mac, Safari** — File → *Add to Dock*
- **Chrome / Edge** — install icon in the address bar, or ⋮ → *Cast, save and share* → *Install page as app*
- **Android** — Chrome shows an *Install app* prompt

It then opens in its own window with its own icon, and works offline (service worker).

## Updating the content

The content packs live in the generator project, not here. Rebuild there and replace
`index.html` — the service worker's cache name changes with the content, so installed
copies pick up the new version on next launch.

## Layout

```
index.html               the whole app
manifest.webmanifest     name, icons, standalone display
sw.js                    offline cache
icons/                   192 / 512 / maskable / apple-touch
```
