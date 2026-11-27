// Gobble Dash — the game itself: state machine, loop, collisions,
// scoring and the farmer chase. Title -> playing -> caught/escaped,
// with pause, restart and a deterministic shot mode for screenshots.

import { VIEW, STAGES, ESCAPE_DISTANCE, SCORE, LIVES, FARMER } from './config.js';
import { Turkey } from './turkey.js';
import { Farmer, FarmerState } from './farmer.js';
import { World, HazardKind } from './world.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawHud, drawTitle, drawPaused, drawEnd } from './render.js';
import { parseShot, applyShot } from './shots.js';

const BEST_KEY = 'gobble-dash-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(7);
    this.state = 'title';
    this.score = 0;
    this.distance = 0;
    this.lives = LIVES;
    this.cornEaten = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
    } catch {
      this.best = 0;
    }
    this.time = 0;
    this.spottedFlash = 0;
    this.shake = 0;
    this.rngSeed = 7;
    this.alarmClock = 0;
    this.shotMode = null;
    this.last = performance.now();
    this.saveBest();
  }

  get stage() {
    return this.world.stage();
  }

  saveBest() {
    try {
      const whole = Math.floor(this.score);
      if (whole > this.best) {
        this.best = whole;
        window.localStorage.setItem(BEST_KEY, String(this.best));
      }
    } catch {
      // Private mode or no storage: best score just lives for the session.
    }
  }

  toTitle() {
    this.state = 'title';
    this.world.reset(this.rngSeed);
    this.turkey.reset();
    this.farmer.reset();
    this.score = 0;
    this.distance = 0;
    this.lives = LIVES;
    this.cornEaten = 0;
    this.spottedFlash = 0;
  }

  startRun(seed) {
    this.rngSeed = seed ?? Math.floor(Math.random() * 100000);
    this.world.reset(this.rngSeed);
    this.turkey.reset();
    this.farmer.reset();
    this.score = 0;
    this.distance = 0;
    this.lives = LIVES;
    this.cornEaten = 0;
    this.spottedFlash = 0;
    this.state = 'playing';
    this.sound.unlock();
    this.sound.gobble();
  }

  winRun() {
    this.state = 'escaped';
    this.score += SCORE.stageBonus * 3;
    this.distance = ESCAPE_DISTANCE;
    this.input.clearQueue();
    this.saveBest();
  }

  loseRun() {
    this.state = 'caught';
    this.turkey.dead = true;
    this.sound.lose();
    this.input.clearQueue();
    this.saveBest();
  }

  /** Step the simulation without rendering: used by screenshot presets. */
  simulate(seconds) {
    const step = 1 / 60;
    let left = seconds;
    while (left > 0) {
      this.updatePlaying(Math.min(step, left), true);
      left -= step;
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;

    if (this.input.pressedOnce('KeyP') && (this.state === 'playing' || this.state === 'paused')) {
      this.state = this.state === 'playing' ? 'paused' : 'playing';
      this.sound.click();
    }
    if (this.input.pressedOnce('KeyM')) {
      this.sound.toggleMute();
    }

    if (this.state === 'title') {
      if (this.input.consumeJump() || this.input.consumeAny()) {
        this.startRun();
      }
    } else if (this.state === 'playing') {
      this.updatePlaying(dt, false);
    } else if (this.state === 'paused') {
      // Frozen world; only input is read.
    } else if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.pressedOnce('KeyR') || this.input.consumeJump() || this.input.consumeAny()) {
        this.startRun();
      }
    }

    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  updatePlaying(dt, silent) {
    const stage = this.world.stage();
    const speed = stage.speed;

    // Jump / duck from input.
    if (!silent) {
      if (this.input.consumeJump()) this.turkey.jump(this.sound);
    }
    const duckHeld = this.input.duckHeld;

    this.world.update(dt, speed, silent ? null : this.sound);
    this.distance = this.world.distance;
    this.score += speed * dt * 0.02; // distance trickle

    const box = this.turkey.box;
    const hay = this.world.hayUnder(box);
    const hiding = duckHeld && this.turkey.grounded && hay !== null && this.farmer.state !== FarmerState.SPOTTED;

    if (hiding && !this.turkey.hidden) {
      this.turkey.hidden = true;
      this.turkey.hideTimer = 0;
    }
    if (!hiding && this.turkey.hidden) {
      this.turkey.hidden = false;
      if (this.farmer.state === FarmerState.SEARCH) {
        this.farmer.state = FarmerState.SPOTTED;
        this.farmer.spottedTimer = 0.9;
        this.farmer.yell = 'THERE YA ARE!';
        this.farmer.yellTimer = 1.2;
        this.spottedFlash = 1;
        if (!silent) this.sound.spotted();
      }
    }
    if (this.turkey.hidden) {
      this.turkey.hideTimer += dt;
      if (this.turkey.hideTimer > 0.4 && this.farmer.state === FarmerState.SEARCH && this.farmer.searchTimer <= 0) {
        this.score += SCORE.hideBonus;
        this.turkey.hideTimer = -999; // bonus once per hide
        if (!silent) this.sound.hideSuccess();
      }
    }

    this.turkey.update(dt, duckHeld && !this.turkey.hidden);

    // Farmer chase.
    const stumbling = this.turkey.stumbling > 0;
    this.farmer.update(dt, this.turkey, stumbling, this.turkey.hidden, hay !== null);

    // Alarm as he closes in.
    if (!silent) {
      this.alarmClock -= dt;
      if (this.farmer.closeness > 0.75 && this.alarmClock <= 0) {
        this.sound.alarm();
        this.alarmClock = 0.7;
      }
    }

    // Caught?
    if (this.farmer.caught && !this.turkey.hidden) {
      this.loseRun();
      return;
    }

    // Pickups.
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      if (box.x < p.x + 16 && box.x + box.w > p.x - 16 && box.y < p.y + 18 && box.y + box.h > p.y - 18) {
        p.taken = true;
        this.cornEaten++;
        this.score += p.golden ? SCORE.goldenCorn : SCORE.corn;
        if (!silent) this.sound.pickup(p.golden);
      }
    }

    // Hazard hits: fences and bales must be jumped, ovens jumped,
    // ground knives jumped, falling knives dodged.
    if (this.turkey.invulnerable <= 0 && !this.turkey.hidden) {
      for (const o of this.world.hazards) {
        const overlap =
          box.x < o.x + o.w - 6 && box.x + box.w > o.x + 6 && box.y + box.h > VIEW.groundY - o.h + 10;
        if (!overlap) continue;
        if (o.kind === HazardKind.OVEN) {
          // An oven burns on any touch, even mid-jump over its top edge.
          if (box.y + box.h > VIEW.groundY - o.h + 4) this.hitHazard();
        } else if (box.y + box.h > VIEW.groundY - o.h + 14) {
          this.hitHazard();
        }
        if (this.state !== 'playing') return;
      }
      for (const k of this.world.knives) {
        if (!k.falling) continue;
        if (
          box.x < k.x + k.w &&
          box.x + box.w > k.x &&
          box.y < k.y + k.h &&
          box.y + box.h > k.y
        ) {
          this.hitHazard();
          k.y = VIEW.groundY + 100; // spent
          if (this.state !== 'playing') return;
        }
      }
    }

    // Escaped!
    if (this.distance >= ESCAPE_DISTANCE) {
      this.state = 'escaped';
      this.score += SCORE.stageBonus * 3;
      if (!silent) this.sound.win();
      this.saveBest();
    }

    if (this.spottedFlash > 0) this.spottedFlash -= dt;
    if (this.shake > 0) this.shake -= dt * 2;
  }

  hitHazard() {
    const fresh = this.turkey.stumble();
    if (!fresh) return;
    this.lives -= 1;
    this.shake = 0.5;
    this.sound.hit();
    if (this.lives <= 0) {
      this.loseRun();
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      const s = this.shake * 10;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.world.drawBackground(ctx, this.time);
    this.world.drawHazards(ctx, this.time);

    if (this.state === 'title') {
      this.turkey.draw(ctx, this.time);
      this.farmer.draw(ctx);
      drawTitle(ctx, this, this.time);
    } else if (this.state === 'playing' || this.state === 'paused') {
      // Haystack front hides the turkey while it hides.
      const hay = this.world.hayUnder(this.turkey.box);
      this.turkey.draw(ctx, this.time);
      if (this.turkey.hidden && hay) this.world.drawHaystackFront(ctx, hay);
      this.farmer.draw(ctx);
      drawHud(ctx, this);
      if (this.state === 'paused') drawPaused(ctx);
    } else {
      // End screens keep the last scene behind them.
      this.turkey.draw(ctx, this.time);
      this.farmer.draw(ctx);
      drawEnd(ctx, this);
    }
    ctx.restore();
  }
}

// Boot: one canvas, one game, shot mode when ?shot= is present.
const canvas = document.getElementById('game');
const game = new Game(canvas);
// A handle for play-testing and debugging from the console.
window.__gobbleDash = game;
const shot = parseShot();
if (shot) {
  game.shotMode = shot.shot;
  applyShot(game, shot.shot, shot.seed);
  game.render();
  // Keep rendering the same frozen moment so the screenshot is stable.
  document.title = `Gobble Dash — ${shot.shot}`;
} else {
  requestAnimationFrame((t) => game.frame(t));
}
