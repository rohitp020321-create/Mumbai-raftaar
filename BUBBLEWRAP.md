# Building the Android app (Bubblewrap) — step by step

Run everything in **macOS Terminal**, not inside Claude. Work in a folder *outside* the
website repo so the Android files don't end up on the live site:

```bash
mkdir -p ~/Downloads/Study/Law/studybench-android
cd ~/Downloads/Study/Law/studybench-android
```

---

## 0. Check the prerequisites

```bash
node -v
```

Needs Node 18 or newer. Nothing printed, or "command not found"? Install Node first
(https://nodejs.org, the LTS installer) and reopen Terminal.

Java and the Android SDK are **not** needed in advance — Bubblewrap offers to download
both on first run. Say yes.

---

## 1. Install Bubblewrap

```bash
npm install -g @bubblewrap/cli
```

If it fails with EACCES permission errors, use `sudo npm install -g @bubblewrap/cli`.

---

## 2. Initialise the project

```bash
bubblewrap init --manifest https://rohitp020321-create.github.io/sem3-study-bench/manifest.webmanifest
```

On the very first run it asks to download the JDK and the Android SDK (a few hundred MB) and
to accept the Android SDK licences — accept all of it.

Then it asks a series of questions. Press Return to take the value in brackets unless the
table says otherwise.

| Prompt | Answer |
|---|---|
| Domain being opened in the TWA | `rohitp020321-create.github.io` (prefilled) |
| URL path | `/sem3-study-bench/` (prefilled) |
| Application name | `Sem III Study Bench` |
| Short name | `Study Bench` |
| Application ID | **`in.rohitpawar.studybench`** — type this over the suggestion |
| Starting version code | `1` |
| Display mode | `standalone` |
| Orientation | `default` |
| Status bar colour | `#15171C` |
| Navigation bar colour | `#15171C` |
| Splash screen colour | `#F4F4F0` |
| Icon URL | `.../icons/icon-512.png` (prefilled) |
| Maskable icon URL | `.../icons/icon-maskable-512.png` (prefilled) |
| Monochrome icon URL | leave empty |
| Include support for Play Billing | **No** |
| Request geolocation permission | **No** |
| Fall back to Custom Tabs / WebView | `customtabs` (the default) |

### About the Application ID
`in.rohitpawar.studybench` is permanent — it is the app's identity on Play forever and cannot
be changed after the first upload. It does not have to be a domain you own. Don't use your
GitHub username here: `rohitp020321-create` contains a hyphen, which is illegal in an Android
package name.

### Then it creates the signing key

| Prompt | Answer |
|---|---|
| Key store location | `./android.keystore` (default) |
| Key name (alias) | `android` (default) |
| Key store password | choose one — **write it down** |
| Key password | choose one — **write it down** |
| First and last name | `Rohit Subhash Pawar` |
| Organizational unit / Organization | anything, e.g. `Personal` |
| Country (two letters) | `IN` |

**Back up `android.keystore` and both passwords right now** — copy the file somewhere safe and
put the passwords in your password manager. Lose them and you can never publish an update to
this app; you would have to ship it again under a new Application ID and lose every install.

---

## 3. Build

```bash
bubblewrap build
```

It asks for the two passwords again, then produces:

- `app-release-bundle.aab` — this is what you upload to Play
- `app-release-signed.apk` — sideload this on an Android phone to test first

Test the APK on any Android phone before uploading. What you should see: the app opens
full-screen with no address bar. **If a browser address bar is visible, the Digital Asset
Links step below has not taken effect yet** — that's expected until step 4 is done and the
app is installed from Play.

---

## 4. Digital Asset Links (do this after the first upload to Play)

Upload the .aab to Play Console → your app → **Test and release → Setup → App integrity →
App signing**. Copy the **SHA-256 certificate fingerprint** shown there (Google re-signs your
app, so use Google's fingerprint, not the one from your own keystore).

Then edit `~/Downloads/Study/Law/sem3-study-bench/.well-known/assetlinks.json`:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "in.rohitpawar.studybench",
      "sha256_cert_fingerprints": [
        "PASTE:THE:FINGERPRINT:FROM:PLAY:CONSOLE"
      ]
    }
  }
]
```

Keep the colons exactly as Play Console prints them. Then:

```bash
cd ~/Downloads/Study/Law/sem3-study-bench
git add -A && git commit -m "Add Digital Asset Links for the Android app" && git push
```

Check it is live: https://rohitp020321-create.github.io/sem3-study-bench/.well-known/assetlinks.json

---

## 5. Then the Play listing

Everything you need is already in this repo:

- listing copy, category and Data-safety answers — `STORE.md`
- feature graphic and six phone screenshots — `store/`
- app icon — `icons/icon-512.png`
- privacy policy URL — `https://rohitp020321-create.github.io/sem3-study-bench/privacy.html`

Route: **Internal testing** (just you) → **Closed testing** (12 testers, 14 continuous days)
→ Production. Start recruiting the 12 testers now; the clock only runs while at least 12
people are opted in.

---

## Updating the app later

- **Content or design change:** rebuild `index.html`, push to the repo. Installed apps pick it
  up on next launch — no new Play release needed. This is the whole point of shipping a TWA.
- **Icon, name or Android-level change:** `bubblewrap update`, bump the version code,
  `bubblewrap build`, upload the new .aab.
