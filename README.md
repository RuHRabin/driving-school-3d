# Driving School 3D: Learn to Drive in Your Browser

**Driving School 3D** is a free, open-source **3D driving game** built with **three.js** that teaches the real rules of the road. Take eight lessons covering gas and brake control, lane keeping, stop signs, traffic lights, turn signals, school zones and parking. Then pass the **final driving test** in live traffic. It runs in any modern web browser and is tuned for **low-end PCs**, laptops, tablets and phones.

**[▶ Play Driving School 3D](https://ruhrbin.site/driving-school-3d/)** · [Case study](https://ruhrbin.site/projects/driving-school-3d)

![Driving School 3D gameplay: a learner car approaching a traffic light in a 3D town](og-image.jpg)

## Features

- **8 driving lessons plus a final test.** Each lesson teaches one real road rule, with tips before you start and instant feedback when you make a mistake.
- **A real rules engine.** It checks full stops at stop signs, red lights (including right turn on red after a full stop), turn signals, lane position, speed limits, school zones and yielding to pedestrians.
- **Live AI traffic.** Cars stop at red lights, wait their turn at all-way stops, keep their distance and yield to pedestrians.
- **3D town made with three.js.** It has buildings, trees, street lamps, traffic lights, stop and speed signs, a school with a crosswalk, a parking lot, low-poly hills and a sky.
- **Three cameras.** Switch between chase, cockpit and drone views with <kbd>C</kbd>.
- **Car feedback.** Brake lights, reverse light, flashing turn signals, front wheels that steer, body roll and pitch, and tire smoke and dust.
- **Sound effects generated in the browser.** The engine sound follows your gear and RPM, plus road noise, blinker ticks, a horn, crash sounds and success chimes. There are no audio files to download.
- **Speedometer, mini-map and score.** The speed-limit sign flashes when you are speeding.
- **Progress saving.** Your best star rating for each lesson is kept in your browser.
- **Touch controls** for phones and tablets.
- **Low-end friendly.** Choose high or low graphics: low turns off shadows and antialiasing. The city's buildings are combined into one mesh and the trees are instanced, so there are few draw calls. All sounds are generated in code and textures are drawn by script, so the game downloads very little.

## Lessons

![Driving School 3D lesson menu listing eight lessons, the final driving test and free drive, over the 3D town](.github/lessons.webp)

| # | Lesson | What you learn |
|---|--------|----------------|
| 1 | Gas & Brake | Smooth acceleration and stopping on target |
| 2 | Stay in Your Lane | Steering and keeping right of the center line |
| 3 | Stop Signs | Complete stops, looking both ways, turning |
| 4 | Traffic Lights | Green, yellow and red, with live cross traffic |
| 5 | Turn Signals | Signaling before every turn |
| 6 | School Zone | 15 mph limit and yielding at crosswalks |
| 7 | Parking | 10 mph lots and parking between the lines |
| 8 | Final Driving Test | Every rule, live traffic, score 80 to pass |
| — | Free Drive | Explore the whole town with all rules on |

## Controls

| Action | Keyboard | Touch |
|--------|----------|-------|
| Gas | <kbd>↑</kbd> / <kbd>W</kbd> | ▲ |
| Brake / reverse (hold) | <kbd>↓</kbd> / <kbd>S</kbd> / <kbd>Space</kbd> | ■ |
| Steer | <kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd> | ◀ ▶ |
| Left / right signal | <kbd>Q</kbd> / <kbd>E</kbd> | ⇦ ⇨ |
| Switch camera | <kbd>C</kbd> | ◉ |
| Horn | <kbd>H</kbd> | — |
| Mute | <kbd>M</kbd> | — |
| Pause / restart | <kbd>Esc</kbd> / <kbd>R</kbd> | ❚❚ |

## Run locally

Driving School 3D has no build step. It uses ES modules, and three.js loads from a CDN through an import map. Serve the folder with any static server:

```bash
git clone https://github.com/RuHRabin/driving-school-3d.git
cd driving-school-3d
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Opening `index.html` directly from disk will not work, because browsers block ES modules loaded over `file://`.

## Project structure

```
index.html          Page shell, HUD, menus, SEO metadata
style.css           HUD and menu styles
favicon.ico         Road-sign favicon (plus apple-touch-icon.png and icon-192/512.png for the manifest)
src/main.js         Renderer, game loop, car physics, cameras, effects
src/world.js        3D town: ground texture, buildings, trees, lamps, signs, traffic lights, sky
src/models.js       Low-poly car and pedestrian models
src/traffic.js      AI traffic that obeys lights, stop signs and pedestrians
src/rules.js        Road-rules engine and pedestrian logic
src/lessons.js      Lesson definitions and objectives
src/config.js       Town layout, zones and foul definitions
src/audio.js        Web Audio sound engine
src/hud.js          Speedometer, mini-map, toasts and menus
src/input.js        Keyboard and touch input
```

## Deploy to GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**. Select `main` and `/ (root)`, then save.
4. The game will be live at `https://<your-username>.github.io/driving-school-3d/`.

## Tech stack

- [three.js](https://threejs.org/) r170 (WebGL)
- Vanilla JavaScript ES modules
- Web Audio API
- HTML5 Canvas for generated textures and the mini-map

## Browser support

Driving School 3D works in recent versions of Chrome, Edge, Firefox and Safari on desktop and mobile. It needs WebGL. If the game feels slow, choose **Graphics: low** on the main menu.

## Disclaimer

Driving School 3D teaches general US-style road rules (driving on the right, mph, right turn on red after a full stop) for learning and fun. It does not replace a licensed driving instructor or your local driver's handbook.

## Author

Made by **Rakib Ul Hasan Rabin** ([ruhrbin.site](https://ruhrbin.site), [@RuHRabin](https://x.com/RuHRabin)). Want a 3D game or interactive 3D for your own site? See the [services](https://ruhrbin.site/#services).

## License

Released under the [MIT License](LICENSE). © 2026 Rakib Ul Hasan Rabin.

---

**Keywords:** driving game, learn to drive game, driving school simulator, browser car game, three.js game, WebGL driving game, 3D car game online, traffic rules game, driving test practice, free online driving game
