# Paper Planes (working title)

A WebXR paper-plane throwing game for Meta Quest. It also plays on a normal screen with a mouse or touch.

Everything is made in code: the seaside town, sea, sky, planes, effects and all the sound. There are no image, model or audio files, and nothing to install on the headset.

## Play it

Open `index.html` from any web host that serves this folder over HTTPS. On the Quest, open the link in the Meta Quest Browser and press **Play in VR**.

- **VR:** hold a trigger (or grip) to take a plane from the table, throw, and let go.
- **Screen:** aim with the mouse or a finger, hold to wind up, release to throw.

## Scoring

- Hoop: 100 points (gold hoop: 500), multiplied by how many hoops that plane has already flown through.
- Distance: 1 point per metre.
- Beach target: up to 1,500 points for a bullseye. Rooftop landing: +50.
- 10 planes per game. Clearing every hoop brings in a new, harder course.
- The wind changes between throws and grows stronger during the game. The windsock, the chalkboard arrow and the streaks in the air all show it.

## Files

- `index.html`: the page and menu
- `game.js`: the built game (don't edit; rebuild from `src/`)
- `src/`: source code
  - `world.js`: terrain, town, sea, sky and landmarks
  - `plane.js`: plane model, paper designs and flight physics
  - `rings.js`: hoops
  - `fx.js`: confetti, trails and score popups
  - `audio.js`: synthesised sound
  - `ui.js`: the chalkboard scoreboard
  - `main.js`: game loop, VR controllers and mouse/touch input
- `manifest.webmanifest`, `icon-*.png`: app details for packaging as a store PWA later

## Rebuild

Needs Node.js, `three@0.187.0` and `esbuild` in a `node_modules` folder:

```
./build.sh path/to/node_modules
```
