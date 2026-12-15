// The levels. Each has a twist and three star heights (cm); the first star passes the level.
//   blocks: how many blocks you get       quakeEvery: a quake after every N blocks (0 = none)
//   finalQuake: a last quake before scoring   wind: base wind from the start (else it builds after quakes)
//   plinth: half-width of the plinth top (m)  friction: block grip (0.9 normal)
//   pool: the block shapes that come up      timed: seconds on the clock, blocks keep coming
export const LEVELS = [
  { name: 'Warm-up', tip: 'No quakes, no wind. Just stack!', blocks: 10, stars: [40, 60, 80], quakeEvery: 0, finalQuake: false, wind: 0 },
  { name: 'First tremors', tip: 'A quake after every 4 blocks', blocks: 12, stars: [50, 70, 90], quakeEvery: 4 },
  { name: 'Breezy', tip: 'The wind blows from the start', blocks: 12, stars: [50, 70, 90], quakeEvery: 4, wind: 0.3 },
  { name: 'Narrow plinth', tip: 'Less room at the bottom', blocks: 12, stars: [40, 60, 80], quakeEvery: 4, plinth: 0.17 },
  { name: 'Awkward shapes', tip: 'Drums, roofs, arches and crosses', blocks: 12, stars: [40, 55, 70], quakeEvery: 4, pool: ['drum', 'hex', 'roof', 'arch', 'plus', 'ell', 'tee', 'pillar'] },
  { name: 'Slippery', tip: 'Icy blocks slide about', blocks: 12, stars: [40, 55, 75], quakeEvery: 4, friction: 0.3 },
  { name: 'Against the clock', tip: '60 seconds. Blocks keep coming!', timed: 60, stars: [50, 80, 110], quakeEvery: 0, finalQuake: false, wind: 0 },
  { name: 'Storm', tip: 'Strong gusts all the way up', blocks: 14, stars: [60, 80, 100], quakeEvery: 4, wind: 0.6 },
  { name: 'Aftershocks', tip: 'Bigger quakes, every 3 blocks', blocks: 15, stars: [60, 80, 100], quakeEvery: 3, quakeBoost: 1 },
  { name: 'Little blocks', tip: 'Lots of small pieces', blocks: 18, stars: [50, 70, 90], quakeEvery: 5, pool: ['tiny', 'cube', 'pillar', 'hex', 'drum', 'tiny', 'cube'] },
  { name: 'Sky high', tip: '22 blocks. How high can you go?', blocks: 22, stars: [100, 130, 160], quakeEvery: 5 },
];

const KEY = 'stack-it-progress';

export function loadProgress() {
  try { const p = JSON.parse(localStorage.getItem(KEY)); if (p && p.best && p.stars) return p; } catch (e) { /* fresh start */ }
  return { best: {}, stars: {} };
}

export function saveProgress(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

export const starsFor = (lv, cm) => LEVELS[lv].stars.filter((s) => cm >= s).length;

// The first level you haven't passed is unlocked, plus everything before it.
export function unlockedUpTo(p) {
  let i = 0;
  while (i < LEVELS.length - 1 && (p.stars[i] || 0) > 0) i++;
  return i;
}
