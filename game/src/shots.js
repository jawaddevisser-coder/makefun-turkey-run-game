// Gobble Dash — deterministic screenshot presets.
// ?shot=title | play | kitchen | end renders one fixed moment of
// the game, from a seed, so the screenshots are real renders of
// this game's own code and can be retaken exactly.

import { VIEW } from './config.js';

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '7') || 7;
  if (!shot) return null;
  return { shot, seed };
}

/**
 * Arrange a fresh game into the moment a screenshot wants.
 * Returns the state the game should start in.
 */
export function applyShot(game, shot, seed) {
  game.rngSeed = seed;
  if (shot === 'title') {
    game.toTitle();
    return;
  }
  if (shot === 'play') {
    game.startRun(seed);
    // Run the world forward so the scene is busy: a fence ahead,
    // corn in the air, the farmer closing in.
    game.simulate(2.6);
    // A clean hero moment: full lives, no stumble blink, mid-jump.
    game.lives = 3;
    game.turkey.stumbling = 0;
    game.turkey.invulnerable = 0;
    game.turkey.vy = -420;
    game.turkey.grounded = false;
    game.turkey.y = VIEW.groundY - 62 - 60;
    game.farmer.gap = 120;
    return;
  }
  if (shot === 'kitchen') {
    game.startRun(seed);
    // Jump straight into the kitchen stage.
    game.world.distance = 905;
    game.world.stageIndex = 2;
    game.world.hazards = [];
    game.world.pickups = [];
    game.world.knives = [];
    game.world.haystacks = [];
    game.world.nextSpawnX = 700;
    game.simulate(1.4);
    // Same clean-up: the turkey must be visible, hearts full.
    game.lives = 3;
    game.turkey.stumbling = 0;
    game.turkey.invulnerable = 0;
    game.farmer.gap = 150;
    return;
  }
  if (shot === 'end') {
    game.startRun(seed);
    game.winRun();
    return;
  }
  game.toTitle();
}
