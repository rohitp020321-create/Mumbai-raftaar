# Mumbai Raftaar

A motorbike racing game for phones, set on twelve roads in and around Mumbai.
Race five rivals through live traffic, earn coins, buy a faster bike, open the next road.

**[Play it in your browser](https://rohitp020321-create.github.io/Mumbai-raftaar/)**, on a phone or a computer.
It needs iOS 15 or newer, or any browser from 2021 or later.

![The twelve routes](docs/routes.jpg)

It is a plain web page: no accounts, no ads, no server. It installs from the browser, works
offline, and keeps your progress on your own phone.

## How to play

| | On a phone | On a keyboard |
|---|---|---|
| Steer | Slide your left thumb on the pad, or tilt (turn it on in Settings) | Left and right arrows, or A and D |
| Boost | Hold **Boost** | Space, up arrow or W |
| Brake | Hold **Brake** | Down arrow or S |
| Pause | Pause button, or the phone's back button | Esc |

- Finish in the **top 3** to open the next road.
- **Squeeze past traffic** to earn coins and refill your boost. Several close passes in a row pay more.
- A **vada pav** on the road is a big boost refill. Potholes slow you down. Barricades and buses win.
- **Ride too wild and the police come after you.** Boost when they get close. Shake them off for ₹300, or get
  caught and pay a ₹200 challan.
- **Chase your ghost:** a see-through bike rides your best run on each road. Turn it off in Settings.
- **Challenge a friend:** after a race, send your time as a link. Your friend gets the same bike, the same traffic
  and your ghost to chase, even on a road they have not opened. The whole challenge travels inside the link, so
  there is still no server.

## The roads

| Road | Where | Length | Look |
|---|---|---|---|
| Marine Drive | Mumbai | 3.1 km | Night, lights on |
| Palm Beach Road | Navi Mumbai | 3.6 km | Sunrise, flamingos |
| South Mumbai | Mumbai | 3.0 km | Golden hour, Gateway of India to CSMT |
| Bandra-Worli Sea Link | Mumbai | 4.0 km | Clear day, open sea |
| Ghodbunder Road | Thane | 4.0 km | Green hills, low cloud |
| Western Express Highway | Mumbai | 4.8 km | Monsoon, office rush |
| Bandra to Juhu | Mumbai | 4.0 km | Pink sunset, seaside cafes |
| Coastal Road | Mumbai | 4.4 km | Bright morning, tunnel under Malabar Hill |
| NH 48 | Vasai to Manor | 4.9 km | Hot afternoon, heavy lorries |
| Mumbai-Konkan Highway | Raigad | 4.8 km | Paddy fields, villages, rivers |
| Lonavala Ghat | Khopoli to Lonavala | 4.0 km | Mist, waterfalls, sharp bends |
| Atal Setu | Sewri to Ulwe | 5.8 km | Blue hour, sea on both sides |

The roads are shortened and the landmarks simplified. Two-wheelers are not allowed on the real
Sea Link, Coastal Road or Atal Setu; this is the only place to ride one there.

## The picture

**Settings, Look** has three styles: Normal, Realistic and Comic. **Graphics** on Auto gives strong phones sun
shadows and glowing lights. If a phone is slow, the game steps down by itself and remembers: first no shadows or
glow, then a softer picture, then a shorter view. Smooth is the lightest setting, Sharp keeps everything on.

## Put it online

The repository is the website. On GitHub: **Settings, Pages, Deploy from a branch, main, / (root)**.
Whatever is on `main` goes live a minute or two later.

If you rename the repository, the address changes with it and the old one stops working. Update it at the
top of this file and in the `og:` lines of `index.html`, which make the picture card people see when the
link is shared in WhatsApp and other chats. The picture is `docs/share.jpg`.

## Install it on a phone

- **Android:** open the link in Chrome, menu, **Install app** (or **Add to Home screen**).
- **iPhone:** open the link in Safari, Share, **Add to Home Screen**.

## Change something

There is no build step. Edit a file, then run:

```bash
npm run stamp   # tells installed copies there is a new version; run it before every push
npm test        # bots race every road with every bike and check it stays fair
```

A challenge only works if both phones build the same road. If you change roads, traffic, bikes or the race
rules, raise the version number in `src/ghost.js` (`packDuel` and `readDuel`), so old links are refused
instead of being unfair.

To try it on your computer, serve the folder (`python3 -m http.server`) and open the address it prints.

| | |
|---|---|
| `src/data.js` | Bikes, prices, rivals, roads, traffic mix, landmarks along the way. Start here. |
| `src/sim.js`, `src/track.js` | Race rules and road shape. No graphics, so the tests can run them. |
| `src/ghost.js` | Records a run, and reads and writes challenge links |
| `src/world.js`, `src/roads.js` | Shared scenery and the first six roads, then the newer six |
| `src/models.js` | Bikes, riders, vehicles |
| `src/art.js`, `src/geo.js` | Drawn textures and signs, mesh builder |
| `src/view.js`, `src/post.js` | Camera, weather, effects, and the finishing pass for glow and the three looks |
| `src/audio.js` | Engine, horns and the dhol loop, all generated |
| `src/input.js`, `src/main.js` | Controls, screens, saved progress |
| `sw.js` | Offline copy. The file list and version are written by `npm run stamp`. |
| `vendor/three.js` | three.js, cut down to what the game uses. Rebuild with `vendor/build.sh`. |

## Credits

[three.js](https://threejs.org) (MIT). Typefaces: Teko by the Teko Project Authors and Mukta by Ek Type
(both SIL Open Font License). Licences are next to the files.
