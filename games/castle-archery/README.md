# Castle Archery (working title)

A WebXR bow-and-arrow defence game for Meta Quest. It also plays on a normal screen with a mouse or touch.

You stand on a castle wall at sunset. Goblins march across the field towards the gate in the palisade below, and you shoot them before they break it down. Everything is made in code: the castle, field, goblins, bow, effects and all the sound. There are no image, model or audio files.

## Play it

Open `index.html` from any web host that serves this folder over HTTPS. On the Quest, open the link in the Meta Quest Browser and press **Play in VR**.

- **VR:** the bow is in your left hand. With your right hand, pull the trigger near the bow, draw back and let go. A dotted line shows where the arrow will fly. Squeeze a grip button to swap hands, or tick "Hold the bow in my right hand" on the menu.
- **Screen:** aim with the mouse or a finger, hold to draw, release to shoot.

## The game

- Waves get bigger and faster. The gate has 20 health; the game ends when it breaks.
- Enemies: goblins (1 hit), runners (fast), shield goblins (aim for the head, or put two arrows into the shield to smash it), balloon bombers (pop the balloon before it reaches the wall) and brutes (4 hits, or 2 headshots).
- Scoring: points per kill, ×1.5 for headshots, and a combo multiplier (up to ×5) for hits in a row without a miss. Bonus for clearing a wave with the gate in good shape.
- Golden crow: hit it for 5 fire arrows, which explode where they land.
- TNT barrels: shoot one to blow up everything nearby (and set off other barrels).
- Your best score is saved on the device.

## Files

- `index.html`: the page and menu
- `game.js`: the built game (don't edit; rebuild from `src/`)
- `src/`: source code
  - `world.js`: castle, field, palisade, sky and scenery
  - `enemies.js`: goblins, bombers, crows, barrels and their hit areas
  - `bow.js`: bow, string and arrow flight
  - `fx.js`: particles, trails and score popups
  - `audio.js`: synthesised sound
  - `ui.js`: the score board on the wall
  - `main.js`: waves, scoring, VR controls and mouse/touch input
- `manifest.webmanifest`, `icon-*.png`: app details for packaging as a store PWA later

## Rebuild

Needs Node.js, `three@0.187.0` and `esbuild` in a `node_modules` folder:

```
./build.sh path/to/node_modules
```
