# Mumbai Raftaar

A bike and car racing game for phones, set on thirteen roads in and around Mumbai and out to Nagpur,
with five more just for cars.
Race five rivals through live traffic, win stars and coins, buy a faster bike or car, open the next road.
Then see how far you get in one life, and come back tomorrow for a new race.

**[Play it in your browser](https://rohitp020321-create.github.io/Mumbai-raftaar/)**, on a phone or a computer.
It needs iOS 15 or newer, or any browser from 2021 or later.

![The thirteen roads](docs/routes.jpg)

It is a plain web page: no accounts, no ads, no server. It installs from the browser, works
offline, and keeps your progress on your own phone.

## How to play

| | On a phone | On a keyboard |
|---|---|---|
| Steer | Slide your left thumb on the pad, or tilt (turn it on in Settings) | Left and right arrows, or A and D |
| Boost | Hold **Boost** | Space, up arrow or W |
| Brake | Hold **Brake** | Down arrow or S |
| Pause | Pause button, or the phone's back button | Esc |

**Three ways to ride**

- **Race:** finish in the top 3 to open the next road. Every road has three stars: one for winning, one for
  beating a target time, and one for a dare, such as 25 close passes or a top 3 finish without a crash.
- **Endless Ride:** one life. The road changes every 1.5 km, the traffic keeps getting thicker, and a crash or
  the police end it. Crawling along brings the police as well. Send your distance as a link, and your friend gets
  the same bike, roads and traffic.
- **Daily race:** one new race a day, the same for everyone, from midnight in India. Finishing it pays a bonus
  that grows with every day in a row, up to a week.

**Or take a car**

Tap **Car** on the home screen. There are five to collect, from an old classic to a supercar. Coins, paints and open
roads are shared with the bikes; stars and records are separate, 93 car stars in all.

- **Race:** the same thirteen roads through traffic, in something that does not fit between the lanes.
- **Chase:** you are on the run. Find the gap in every road block and lose the police. Three hits and it is over.
  Shaking off a police car wins one back.
- **Drift:** hold **Drift** and steer into a bend to slide. Sliding scores points and fills your boost. Hit the edge
  and the slide is lost.
- **Laps:** closed circuits, no traffic.
- **Endless Drive:** the same one-life ride, with its own best distance.

Car races and Endless Drive can be sent to a friend as a link. Chase, Drift and Laps cannot, and the daily race is for bikes only.

**On the road**

- **Squeeze past traffic** to earn coins and refill your boost. Several close passes in a row pay more.
- A **vada pav** on the road is a big boost refill. Potholes slow you down. Barricades and buses win.
- **Ride too wild and the police come after you.** Boost when they get close. Shake them off for ₹300, or get
  caught and pay a ₹200 challan.
- **Win paints** for your bike with stars, daily races in a row and a long Endless Ride.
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
| Samruddhi Mahamarg | Amane to Nagpur | 6.4 km | Storm clearing, rainbow ahead |

And for cars only:

| Road | Kind | Length | Look |
|---|---|---|---|
| BKC by Night | Drift | 2.9 km | Glass towers, neon |
| Malabar Hill | Drift | 2.8 km | Dusk, hill bends over the sea |
| Aarey Rally | Drift | 2.9 km | Mud road, misty forest |
| Oval Circuit | Laps | 3 laps of 1.8 km | Cricket in the middle |
| Mahalaxmi Circuit | Laps | 2 laps of 2.5 km | Round the racecourse |

The roads are shortened and the landmarks simplified. Two-wheelers are not allowed on the real
Sea Link, Coastal Road, Atal Setu or Samruddhi Mahamarg; this is the only place to ride one there.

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
npm test        # bots race every road with every bike and car and check it stays fair and every star can be won
```

A challenge only works if both phones build the same road. If you change roads, traffic, bikes or the race
rules, raise the version number in `src/ghost.js` (`packDuel` and `readDuel`) and `src/endless.js` (`packMark`
and `readMark`), so old links are refused instead of being unfair. New roads are safe to add at the end of the list.

To try it on your computer, serve the folder (`python3 -m http.server`) and open the address it prints.

| | |
|---|---|
| `src/data.js` | Bikes, prices, rivals, roads, traffic mix, landmarks along the way. Start here. |
| `src/sim.js`, `src/track.js` | Race rules and road shape. No graphics, so the tests can run them. |
| `src/modes.js` | Stars and dares, the daily race and its streak, paints to win |
| `src/endless.js` | Endless Ride: which roads come up, the pay, and its challenge links |
| `src/ghost.js` | Records a run, and reads and writes challenge links |
| `src/world.js`, `src/roads.js`, `src/tracks.js` | Shared scenery and the first six roads, the newer seven, then the five for cars |
| `src/models.js`, `src/cars.js` | Bikes, riders and traffic, then the cars you drive |
| `src/art.js`, `src/geo.js` | Drawn textures and signs, mesh builder |
| `src/view.js`, `src/post.js` | Camera, weather, effects, and the finishing pass for glow and the three looks |
| `src/audio.js` | Engine, horns and the dhol loop, all generated |
| `src/input.js`, `src/main.js` | Controls, screens, saved progress |
| `sw.js` | Offline copy. The file list and version are written by `npm run stamp`. |
| `vendor/three.js` | three.js, cut down to what the game uses. Rebuild with `vendor/build.sh`. |

## Credits

[three.js](https://threejs.org) (MIT). Typefaces: Teko by the Teko Project Authors and Mukta by Ek Type
(both SIL Open Font License). Licences are next to the files.
