# Stack-It (working title)

A WebXR tower-building game for Meta Quest. It also plays on a normal screen with a mouse or touch.

You stand on a small floating island above the clouds, next to a stone plinth. Odd-shaped toy blocks appear one at a time, and you stack them as high as you can. Earthquakes, wind, slippery blocks and a narrow plinth make each level harder. Everything is made in code. The physics is the Rapier engine, bundled into `game.js`.

## Play it

Open `index.html` from any web host that serves this folder over HTTPS. On the Quest, open the link in the Meta Quest Browser and press **Play in VR**. The page is about 5 MB, so the first load takes a few seconds.

- **VR:** pull a trigger (or grip) to take the next block from the glowing ring; it jumps into your hand. Place it on the plinth and let go. You can pass it between hands.
- **Screen:** click to pick up the block, move it over the plinth and let go. Scroll or Q/E to turn it, right-click or R to tip it over. On a touch screen, use the buttons at the bottom.

## The game

There are 11 levels. Each one has a height target, and you earn 1, 2 or 3 stars depending on how high you get. Reaching the 1-star height passes the level and unlocks the next one. Your stars and best height for each level are saved on the device, and you can replay any level you've unlocked from the menu.

| # | Level | What's different |
|---|---|---|
| 1 | Warm-up | 10 blocks, no quakes, no wind |
| 2 | First tremors | a quake after every 4th block |
| 3 | Breezy | quakes plus steady wind |
| 4 | Narrow plinth | the plinth is half as wide |
| 5 | Awkward shapes | only the tricky blocks (drums, roofs, arches, crosses…) |
| 6 | Slippery | icy blocks with little grip |
| 7 | Against the clock | 60 seconds, blocks keep coming, one quake at the end |
| 8 | Storm | strong wind |
| 9 | Aftershocks | bigger quakes, every 3rd block |
| 10 | Little blocks | 18 small blocks |
| 11 | Sky high | 22 blocks, stars at 100 / 130 / 160 cm |

- Shapes: slabs, cubes, bricks, planks, pillars, drums, hexagons, roofs, L and T blocks, arches, crosses and tiny cubes. The first few blocks of a level are easy ones.
- A final quake after the last block decides your score: the height of what's still standing, in centimetres. Blocks that fall off the plinth are lost.
- The ruler beside the plinth marks every 10 cm, and three coloured lines mark the star heights.
- In VR, after a level: trigger for the next level (or to retry if you didn't pass), grip to try again.
- The level settings (block count, star heights, quakes, wind, plinth width, grip) are all in `src/levels.js`. They're first guesses, so tune them after playtesting.

## Files

- `index.html`: the page and menu
- `game.js`: the built game (don't edit; rebuild from `src/`)
- `src/`: source code
  - `world.js`: the island, clouds, plinth, ruler, dispenser and windsock
  - `shapes.js`: block shapes, their looks and physics colliders
  - `fx.js`: particles and popups
  - `audio.js`: synthesised sound
  - `ui.js`: the score sign
  - `levels.js`: the level list, star heights and saved progress
  - `main.js`: physics, game flow, VR hands and mouse/touch input
- `manifest.webmanifest`, `icon-*.png`: app details for packaging as a store PWA later

## Rebuild

Needs Node.js, `three@0.187.0`, `@dimforge/rapier3d-compat@0.21.0` and `esbuild` in a `node_modules` folder:

```
./build.sh path/to/node_modules
```
