// Gobble Dash — tuning, palette and stage data.
// Every number that shapes how the escape feels lives here, so the
// difficulty curve can be tuned without touching the game logic.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 592,
};

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#f97e2c',
  skyLow: '#c94b4b',
  sun: '#ffe9a8',
  hillFar: '#b4552d',
  hillNear: '#8a3b1e',
  ground: '#7a4a21',
  groundTop: '#a06a2e',
  grass: '#c98a3d',
  leafOrange: '#e2701d',
  leafRed: '#c23b2e',
  leafGold: '#f2b705',
  barnRed: '#a83226',
  barnCream: '#f3e2c7',
  kitchenWall: '#e8d5b5',
  kitchenTile: '#b98a5e',
  ovenBody: '#3d3d4d',
  ovenGlow: '#ff7a1a',
  turkeyBody: '#6b4423',
  turkeyBelly: '#a9743f',
  turkeyFeather: '#8a5a2b',
  turkeyFeatherTip: '#e2701d',
  turkeyHead: '#d97b6c',
  turkeyWattle: '#c23b2e',
  turkeyBeak: '#f2b705',
  farmerShirt: '#4a7a3f',
  farmerOveralls: '#3a5a8c',
  farmerHat: '#e8c95a',
  farmerSkin: '#e8b48a',
  farmerBeard: '#f3e2c7',
  corn: '#ffd94a',
  cornGold: '#ffb300',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5b3a1e',
  hay: '#e8c95a',
  hayDark: '#c9a227',
  hudPanel: 'rgba(46, 24, 8, 0.72)',
  hudText: '#ffe9a8',
  danger: '#ff3b30',
  ok: '#7ed957',
};

// The escape runs through three places, each harder than the last.
// distance is in metres; the run ends at ESCAPE_DISTANCE.
export const STAGES = [
  {
    key: 'farmyard',
    name: 'FARMYARD',
    sub: 'Past the pumpkin patch — run, Tom, run!',
    from: 0,
    to: 400,
    speed: 300,
    hazardGapMin: 340,
    hazardGapMax: 620,
    knifeChance: 0.22,
    cornChance: 0.55,
    hayChance: 0.30,
  },
  {
    key: 'barn',
    name: 'THE BARN',
    sub: 'Hay bales, pitchforks and nowhere to hide for long.',
    from: 400,
    to: 900,
    speed: 360,
    hazardGapMin: 290,
    hazardGapMax: 520,
    knifeChance: 0.34,
    cornChance: 0.5,
    hayChance: 0.26,
  },
  {
    key: 'kitchen',
    name: 'THE KITCHEN',
    sub: 'The oven is lit. The carving knife is out. GO!',
    from: 900,
    to: 1400,
    speed: 420,
    hazardGapMin: 250,
    hazardGapMax: 440,
    knifeChance: 0.45,
    cornChance: 0.45,
    hayChance: 0.18,
  },
];

export const ESCAPE_DISTANCE = 1400;

export const TURKEY = {
  x: 230,
  width: 74,
  height: 62,
  jumpVelocity: -880,
  gravity: 2600,
  duckHeight: 38,
  stumbleTime: 0.55,
  invulnerableTime: 1.1,
};

export const FARMER = {
  // How far behind the turkey the farmer starts, in pixels.
  startGap: 210,
  // Catch distance: closer than this and the turkey is dinner.
  catchGap: 46,
  // The farmer gains this many pixels per second while the turkey stumbles.
  chaseGain: 260,
  // The farmer drifts back this fast while the turkey runs clean.
  fallBack: 46,
  // How long the farmer searches a haystack before giving up.
  searchTime: 2.1,
};

export const SCORE = {
  corn: 10,
  goldenCorn: 50,
  metre: 1,
  stageBonus: 150,
  hideBonus: 25,
};

export const LIVES = 3;

// A falling knife warns first: the shadow + glint telegraph time.
export const KNIFE_TELEGRAPH = 0.7;
