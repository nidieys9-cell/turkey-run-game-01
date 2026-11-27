// Gobble Dash — Turkey's Great Escape.
// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Metres of run the turkey must survive to reach the forest gate and escape. */
export const ESCAPE_METRES = 1200;
/** Pixels of scroll that make one metre. */
export const PX_PER_METRE = 12;

export const TURKEY = {
  x: 280,
  width: 62,
  standHeight: 66,
  slideHeight: 36,
  gravity: 2800,
  jumpSpeed: 960,
  flapSpeed: 820,
  maxFall: 1200,
  /** Seconds of mercy after a stumble, during which nothing can hurt the turkey. */
  invulnerable: 1.4,
};

export const RUNNER = {
  baseSpeed: 330,
  speedPerLevel: 42,
  maxSpeed: 540,
  /** How fast the turkey drifts back toward its cruising spot. */
  settle: 4,
};

export const FARMER = {
  /** Gap (px) behind the turkey when a run starts. */
  startGap: 190,
  /** Gap (px) the farmer can never be pushed beyond. */
  maxGap: 260,
  /** How many px the gap grows per second while the turkey runs clean. */
  recover: 7,
  /** How many px the farmer gains when the turkey stumbles. */
  stumbleGain: 105,
  /** How many px the farmer gains while the turkey wades through mud. */
  mudGain: 26,
  /** Below this gap the farmer is drawn on screen, closing in. */
  visibleGap: 300,
};

export const LIVES = 3;

/** One level every 200 m; level 6 is the fastest the game gets. */
export const LEVEL = { metres: 200, max: 6 };

export const SPAWN = {
  /** Pixels between obstacles at level 1, shrinking as levels rise. */
  gapMin: 320,
  gapMax: 580,
  gapPerLevel: 26,
  minGap: 250,
  /** Corn lines arc over jumpable obstacles; golden corn is rare and rich. */
  cornChance: 0.62,
  goldenChance: 0.1,
  chiliChance: 0.12,
};

export const SCORE = { corn: 10, goldenCorn: 50, metre: 1, escapeBonus: 500 };

export const PALETTE = {
  skyTopDay: '#ff9a3d',
  skyMidDay: '#ffc46b',
  skyTopDusk: '#5b2a6e',
  skyMidDusk: '#c65b39',
  sun: '#fff3c4',
  hillFar: '#b0703f',
  hillNear: '#8a5a2e',
  ground: '#7a4a21',
  dirt: '#5f3a1a',
  grass: '#7fae3f',
  grassDry: '#c9a13b',
  barn: '#a83226',
  barnRoof: '#6e1f16',
  fence: '#8a5a2b',
  tree: '#4d7a2e',
  treeTrunk: '#5f3a1a',
  pumpkin: '#e07b28',
  turkeyBody: '#8a5a30',
  turkeyWing: '#6e4522',
  tail: ['#c65b2e', '#e08a2e', '#f2c94c', '#a83226', '#8a5a2e'],
  head: '#e8e0d0',
  beak: '#e8a33c',
  wattle: '#d93a2e',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerHat: '#d9c27a',
  farmerSkin: '#e8b98a',
  oven: '#2b2b30',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#d7dde6',
  knifeHandle: '#5f3a1a',
  hay: '#e8c25a',
  mud: '#4a2f16',
  corn: '#f2c94c',
  cornHusk: '#5f9a3f',
  chili: '#d93a2e',
  feather: '#f2c94c',
  panel: '#201209',
  panelEdge: '#f2c94c',
  text: '#fff6e0',
  muted: '#e8c98a',
  danger: '#ff5340',
  good: '#7ee081',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
