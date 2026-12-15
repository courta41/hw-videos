# Stack-It (working title)

A WebXR tower-building game for Meta Quest. It also plays on a normal screen with a mouse or touch.

You stand on a small floating island above the clouds, next to a stone plinth. Odd-shaped toy blocks appear one at a time, and you stack them as high as you can. Earthquakes shake the plinth and the wind gets stronger as you go. Everything is made in code. The physics is the Rapier engine, bundled into `game.js`.

## Play it

Open `index.html` from any web host that serves this folder over HTTPS. On the Quest, open the link in the Meta Quest Browser and press **Play in VR**. The page is about 5 MB, so the first load takes a few seconds.

- **VR:** pull a trigger (or grip) to take the next block from the glowing ring; it jumps into your hand. Place it on the plinth and let go. You can pass it between hands.
- **Screen:** click to pick up the block, move it over the plinth and let go. Scroll or Q/E to turn it, right-click or R to tip it over. On a touch screen, use the buttons at the bottom.

## The game

- 15 blocks per game: slabs, cubes, bricks, planks, pillars, drums, hexagons, roofs, L and T blocks, arches and crosses. The first three are easy ones.
- After every 4th block there's an earthquake, each stronger than the last. From the first quake on, wind gusts push on the tower, stronger the higher a block is. The windsock and the white streaks show it.
- After the last block, a final quake decides your score: the height of what's still standing, in centimetres.
- Blocks that fall off the plinth are lost. The ruler beside the plinth marks every 10 cm, and a gold line marks your best height, which is saved on the device.

## Files

- `index.html`: the page and menu
- `game.js`: the built game (don't edit; rebuild from `src/`)
- `src/`: source code
  - `world.js`: the island, clouds, plinth, ruler, dispenser and windsock
  - `shapes.js`: block shapes, their looks and physics colliders
  - `fx.js`: particles and popups
  - `audio.js`: synthesised sound
  - `ui.js`: the score sign
  - `main.js`: physics, game flow, VR hands and mouse/touch input
- `manifest.webmanifest`, `icon-*.png`: app details for packaging as a store PWA later

## Rebuild

Needs Node.js, `three@0.187.0`, `@dimforge/rapier3d-compat@0.21.0` and `esbuild` in a `node_modules` folder:

```
./build.sh path/to/node_modules
```
