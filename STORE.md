# Publishing Sem III Study Bench to the app stores

Everything here assumes the app is already live on GitHub Pages at
`https://<username>.github.io/sem3-study-bench/` (see README.md).

---

## Step 0 — put it online first (both stores depend on it)

```bash
cd ~/Downloads/Study/Law/sem3-study-bench
git remote add origin https://github.com/<username>/sem3-study-bench.git
git push -u origin main
```

GitHub → repo → **Settings → Pages → Deploy from a branch → main / (root) → Save**.

Check before going further:

- the page loads over **https**
- Chrome DevTools → Application → **Manifest** shows the name and icons, and **Service Workers**
  shows one activated
- Lighthouse → **Installable** passes, performance ≥ 80 (Google's TWA quality bar)

---

## Google Play — realistic, ₹0 beyond the $25 account fee

Google officially supports shipping a PWA through a **Trusted Web Activity** (TWA): a thin
Android package that renders this site full-screen in Chrome's engine with no browser UI.

### 1. Developer account
- Register at play.google.com/console — **US$25, one time**.
- **Personal accounts created on or after 13 Nov 2023 must run a closed test with at least
  12 testers opted in continuously for 14 days before the app can go to production.**
  (Google cut this from 20 testers to 12 in 2025.) Organisation accounts registered with a
  D-U-N-S number are exempt — worth considering if you have, or can register, a firm.
- Line up 12 people (classmates, family) with Google accounts before you start the clock;
  they must click the opt-in link and actually install the app.

### 2. Build the Android package

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://<username>.github.io/sem3-study-bench/manifest.webmanifest
bubblewrap build
```

Bubblewrap asks for an app ID (e.g. `in.rohitpawar.studybench`), signing key details, and
produces `app-release-bundle.aab` plus a signing keystore. **Back up the keystore and its
passwords — losing them means you can never update the app.**

No terminal? [PWABuilder](https://www.pwabuilder.com) does the same through a web UI.

### 3. Prove you own the website (Digital Asset Links)

Bubblewrap prints an `assetlinks.json` containing your signing certificate's SHA-256
fingerprint. Put it at `.well-known/assetlinks.json` in this repo and push — a template is
already there. If this file is wrong the app opens with a browser address bar showing.

Get the fingerprint later from Play Console → **Release → Setup → App integrity → App signing**,
and use the key Google signs with, not just your upload key.

### 4. Store listing (ready-made copy below)
Upload the bundle to **Internal testing**, then **Closed testing**, complete the listing,
Data safety, content rating and target-audience forms, run the 14-day test, then promote
to production. Review typically takes a few days.

---

## Apple App Store — the honest answer

**A wrapped website is rejected.** App Store Review Guideline 4.2 (Minimum Functionality)
requires an app to "include features, content, and UI that elevate it beyond a repackaged
website", and 4.2.2 excludes apps that are essentially web clippings. Reviewers look for
native navigation, real device integration, and behaviour that is not just a site in a frame.
Submitting this PWA in a WebView shell will almost certainly be rejected.

What that leaves:

1. **Add to Home Screen (free, works today).** Safari → Share → Add to Home Screen gives you
   the icon, the full-screen app and offline use on iPhone and iPad. For a personal study tool
   this is genuinely enough.
2. **Build a real iOS app** if you want it in the App Store — React Native, Flutter or Swift,
   with the content packs as a bundled JSON file, plus at least: native tab navigation, local
   notifications for cards due, offline storage, and share/export. Budget: US$99/year for the
   Apple Developer Program, an Apple ID with two-factor authentication, your legal name for
   an individual enrolment (organisations additionally need a D-U-N-S number, a work email on
   the company domain and a public company website), a Mac with Xcode, and real development time.
3. **Ship Android first**, see whether anyone outside your class uses it, and only then decide
   whether iOS is worth the rebuild.

---

## Store listing copy (use as-is)

**App name (30 chars max)**
`Sem III Study Bench`

**Short description (80 chars max)**
`LL.B. Sem III — syllabus tracker, case bank, flashcards and MCQ drills.`

**Full description**

```
Sem III Study Bench is a revision app for second-year LL.B. students following the
University of Mumbai Semester III scheme.

It covers five subjects — Administrative Law, Company Law, Transfer of Property,
Family Law II and ADR — and turns the syllabus into something you can actually work
through, topic by topic.

WHAT IS INSIDE
• Syllabus tracker — every topic of the official Sem III scheme. Mark each one read,
  revised or mastered and watch your coverage climb.
• Key points — the definitions, tests, section numbers and case lines an examiner
  expects to see, condensed unit by unit.
• Case bank — searchable landmark cases with facts, holding, and a line telling you
  exactly when to deploy each one in an answer.
• Flashcards — spaced repetition on the Leitner system, so a card you know comes back
  in three weeks and a card you miss comes back tomorrow.
• MCQ drills — ten questions at a time, with the reasoning shown after each, and a
  running record of your weakest units.
• Answer-writing practice — past-paper style questions with the model structure and
  the authorities to cite, plus room to write and save your own attempt.

BUILT FOR THE EXAM
Countdown to your exam date, a daily streak, and progress rings for every subject.
Works completely offline. No account, no sign-in, no ads, and nothing you do is
uploaded anywhere — your progress stays on your device.

Made by a law student, for law students.
```

**Category** Education · **Tags** education, study, law
**Content rating** Everyone · **Ads** none · **In-app purchases** none
**Privacy policy URL** `https://<username>.github.io/sem3-study-bench/privacy.html`

**Data safety form** — answer "No" to data collected and data shared; tick that data is
stored on the device only and that the app has no account.

**Graphics** in `store/`:
- `feature-graphic-1024x500.png` (required)
- six phone screenshots, 1080 × 1920 (Play needs at least two)
- app icon: `icons/icon-512.png`

---

## One thing to check before publishing

The content packs were written from your own notes, but they restate material that
ultimately comes from textbooks and judgments. Case names, section numbers, statutory
provisions and short factual statements of law are not anyone's copyright, and judgments
in India are government works — so the substance is safe. Just make sure nothing in the
packs reproduces extended passages verbatim from a commercial textbook before you
distribute it publicly, and keep the "made for Mumbai University students" framing as
description rather than any claim of affiliation with the university.
