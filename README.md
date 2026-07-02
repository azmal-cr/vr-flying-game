# VR Flying Game ✈️

A browser-based flying game built with [Three.js](https://threejs.org/) and WebXR. Pilot a low-poly plane through glowing rings scattered along a winding sky path to rack up points. Works as a normal desktop 3D game, or in a VR headset (Meta Quest, etc.) via the browser's WebXR support.

## Features
- Procedural low-poly plane, terrain, and clouds (no external 3D model files needed)
- Winding ring course that regenerates a flight path using sine curves
- Score tracking + live speed HUD
- Desktop controls: keyboard pitch/roll + boost
- VR mode: click "Enter VR" (on a WebXR-capable browser/headset), steer by looking around, boost with the right controller trigger
- No build step — pure ES modules loaded via CDN import map

## Controls
| Action | Desktop | VR |
|---|---|---|
| Pitch up/down | `W` / `S` | Head tilt (auto camera-follow) |
| Roll left/right | `A` / `D` | — |
| Boost | `Shift` | Right controller trigger |

## Running it locally

Because the game uses ES modules and WebXR, it needs to be served over `http://` or `https://` (not opened directly as a `file://` path).

**Option A — no install, using npx:**
```bash
cd vr-flying-game
npx http-server -p 8080 -c-1
```
Then open **http://localhost:8080** in your browser.

**Option B — using the npm script:**
```bash
cd vr-flying-game
npm start
```

**Option C — VS Code Live Server extension:**
Install the "Live Server" extension in VS Code, right-click `index.html`, and choose "Open with Live Server".

## Testing in VR
- On a Quest headset: open the built-in Meta Quest Browser, navigate to your locally hosted URL (you'll need your computer and headset on the same network — use your machine's local IP instead of `localhost`, e.g. `http://192.168.x.x:8080`), then tap **Enter VR**.
- On desktop Chrome with a WebXR-compatible headset connected: just click **Enter VR**.
- No headset? The game works fully in desktop mode with keyboard controls — the "Enter VR" button just won't do anything on non-VR devices.

## Tech Stack
- Three.js (loaded via CDN import map, no bundler required)
- WebXR Device API (`VRButton` from `three/addons`)
- Vanilla JavaScript, HTML, CSS

## Project Structure
```
vr-flying-game/
├── index.html      # page shell, start screen, import map
├── style.css        # HUD & UI styling
├── main.js          # game logic, Three.js scene, controls, scoring
├── package.json      # optional local-server script
└── README.md
```

## Ideas for extending this
- Add a lap timer / leaderboard
- Add obstacles to dodge, not just rings to fly through
- Swap the procedural plane for a loaded `.glb` model
- Add engine sound + spatial audio for ring pass-through
