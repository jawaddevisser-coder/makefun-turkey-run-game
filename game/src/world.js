// Gobble Dash — the world the turkey runs through: fences to jump,
// carving knives that drop from the sky, hot ovens in the kitchen,
// corn to grab and haystacks to hide in. Spawning is seeded and
// grows denser as the stages get harder.

import { STAGES, VIEW, PALETTE, KNIFE_TELEGRAPH } from './config.js';
import { makeRng, range, chance, pick } from './rng.js';

export const HazardKind = {
  FENCE: 'fence',
  KNIFE_GROUND: 'knife',
  OVEN: 'oven',
  BALE: 'bale',
};

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed) {
    this.rng = makeRng(seed ?? 7);
    this.distance = 0;
    this.stageIndex = 0;
    this.nextSpawnX = 900;
    this.hazards = [];
    this.pickups = [];
    this.haystacks = [];
    this.knives = [];
    this.scenery = this.buildScenery();
    this.stageFlash = 0;
    this.stageFlashText = '';
  }

  stage() {
    return STAGES[this.stageIndex];
  }

  buildScenery() {
    const rng = makeRng(this.seed * 31 + 5);
    const items = [];
    for (let i = 0; i < 26; i++) {
      const kind = pick(rng, ['tree', 'pumpkin', 'tree', 'fencepost', 'bush']);
      items.push({
        kind,
        x: 80 + i * 240 + range(rng, -60, 60),
        s: range(rng, 0.8, 1.25),
        tint: pick(rng, [PALETTE.leafOrange, PALETTE.leafRed, PALETTE.leafGold]),
      });
    }
    return items;
  }

  update(dt, speed, sound) {
    this.distance += (speed * dt) / 34; // ~34 px per metre
    const stage = this.stage();
    if (this.stageIndex < STAGES.length - 1 && this.distance >= stage.to) {
      this.stageIndex++;
      this.stageFlash = 2.2;
      this.stageFlashText = this.stage().name;
      if (sound) sound.stageClear();
    }
    if (this.stageFlash > 0) this.stageFlash -= dt;

    const dx = speed * dt;
    for (const list of [this.hazards, this.pickups, this.haystacks]) {
      for (const o of list) o.x -= dx;
    }
    for (const k of this.knives) {
      k.x -= dx * 0.55;
      k.timer -= dt;
      if (k.timer <= 0 && !k.falling) {
        k.falling = true;
        if (sound) sound.knifeWhistle();
      }
      if (k.falling) {
        k.vy += 2400 * dt;
        k.y += k.vy * dt;
      }
    }
    this.hazards = this.hazards.filter((o) => o.x > -160);
    this.pickups = this.pickups.filter((o) => o.x > -80);
    this.haystacks = this.haystacks.filter((o) => o.x > -200);
    this.knives = this.knives.filter((k) => k.y < VIEW.groundY + 30 && k.x > -80);
    for (const s of this.scenery) {
      s.x -= dx * 0.35;
      if (s.x < -120) s.x += 26 * 240;
    }

    // Spawn ahead, off the right edge.
    this.nextSpawnX -= dx;
    while (this.nextSpawnX < VIEW.width + 200) {
      this.spawnAt(this.nextSpawnX);
      const gap = range(this.rng, stage.hazardGapMin, stage.hazardGapMax);
      this.nextSpawnX += gap;
    }
  }

  spawnAt(x) {
    const stage = this.stage();
    const r = this.rng;
    const roll = r();

    if (stage.key === 'kitchen' && roll < 0.3) {
      this.hazards.push({ kind: HazardKind.OVEN, x, w: 96, h: 84 });
    } else if (roll < 0.42) {
      this.hazards.push({ kind: HazardKind.FENCE, x, w: 26, h: 58 });
    } else if (roll < 0.58) {
      this.hazards.push({ kind: HazardKind.BALE, x, w: 74, h: 56 });
    } else if (chance(r, stage.knifeChance)) {
      // A knife stuck in the ground: jump it, don't touch it.
      this.hazards.push({ kind: HazardKind.KNIFE_GROUND, x, w: 20, h: 52 });
    } else {
      this.hazards.push({ kind: HazardKind.FENCE, x, w: 26, h: 58 });
    }

    // Falling knife from above, telegraphed by its shadow.
    if (chance(r, stage.knifeChance * 0.8)) {
      this.knives.push({
        x: x + range(r, 60, 220),
        y: -40,
        vy: 0,
        timer: KNIFE_TELEGRAPH,
        falling: false,
        w: 22,
        h: 64,
      });
    }

    // Corn, sometimes a golden one, in a little arc.
    if (chance(r, stage.cornChance)) {
      const n = 2 + Math.floor(r() * 3);
      const golden = chance(r, 0.16);
      for (let i = 0; i < n; i++) {
        this.pickups.push({
          x: x + 40 + i * 46,
          y: VIEW.groundY - (i === 1 ? 118 : 78),
          golden: golden && i === 1,
          taken: false,
          bob: r() * Math.PI * 2,
        });
      }
    }

    // A haystack to hide in.
    if (chance(r, stage.hayChance)) {
      this.haystacks.push({ x: x + range(r, 120, 320), w: 110, h: 74 });
    }
  }

  /** The haystack the turkey is currently tucked inside, if any. */
  hayUnder(box) {
    for (const h of this.haystacks) {
      if (box.x + box.w > h.x + 12 && box.x < h.x + h.w - 12) return h;
    }
    return null;
  }

  drawBackground(ctx, time) {
    const stage = this.stage();
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    if (stage.key === 'kitchen') {
      sky.addColorStop(0, '#7a4a3a');
      sky.addColorStop(0.6, '#c98a5e');
      sky.addColorStop(1, '#8a5a34');
    } else {
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.55, PALETTE.skyMid);
      sky.addColorStop(1, PALETTE.skyLow);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Sun.
    const sunX = 1060;
    const sunY = 110;
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,233,168,0.35)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
    ctx.fill();

    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,244,214,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((time * 12 + i * 460) % (VIEW.width + 300)) - 150;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (stage.key === 'kitchen') {
      this.drawKitchenRoom(ctx);
    } else {
      this.drawFarm(ctx, stage);
    }
  }

  drawFarm(ctx, stage) {
    // Rolling hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(320, 440, 640, 510);
    ctx.quadraticCurveTo(960, 570, 1280, 480);
    ctx.lineTo(1280, VIEW.groundY);
    ctx.lineTo(0, VIEW.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(400, 500, 800, 556);
    ctx.quadraticCurveTo(1100, 590, 1280, 540);
    ctx.lineTo(1280, VIEW.groundY);
    ctx.lineTo(0, VIEW.groundY);
    ctx.closePath();
    ctx.fill();

    // Barn or farmhouse on the horizon, planted on the ground line.
    ctx.save();
    ctx.translate(1050, 590);
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(-70, -70, 140, 90);
    ctx.fillStyle = '#7a241a';
    ctx.beginPath();
    ctx.moveTo(-78, -70);
    ctx.lineTo(0, -112);
    ctx.lineTo(78, -70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.barnCream;
    ctx.fillRect(-18, -38, 36, 58);
    ctx.strokeStyle = PALETTE.barnCream;
    ctx.lineWidth = 3;
    ctx.strokeRect(-58, -58, 26, 22);
    ctx.strokeRect(32, -58, 26, 22);
    ctx.restore();

    // Scenery: trees, pumpkins, bushes.
    for (const s of this.scenery) {
      const y = VIEW.groundY - 4;
      if (s.kind === 'tree') {
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(s.x - 4 * s.s, y - 66 * s.s, 8 * s.s, 66 * s.s);
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, y - 84 * s.s, 30 * s.s, 0, Math.PI * 2);
        ctx.arc(s.x - 22 * s.s, y - 66 * s.s, 20 * s.s, 0, Math.PI * 2);
        ctx.arc(s.x + 22 * s.s, y - 66 * s.s, 20 * s.s, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'pumpkin') {
        ctx.fillStyle = PALETTE.leafOrange;
        ctx.beginPath();
        ctx.ellipse(s.x, y - 12 * s.s, 18 * s.s, 13 * s.s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4a7a3f';
        ctx.fillRect(s.x - 2, y - 30 * s.s, 4, 8);
      } else if (s.kind === 'bush') {
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath();
        ctx.arc(s.x, y - 10 * s.s, 18 * s.s, 0, Math.PI * 2);
        ctx.arc(s.x + 16 * s.s, y - 8 * s.s, 13 * s.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ground.
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 14);
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, VIEW.groundY + 14, VIEW.width, VIEW.height - VIEW.groundY - 14);
    ctx.fillStyle = PALETTE.grass;
    for (let x = 0; x < VIEW.width; x += 46) {
      ctx.fillRect(x + ((this.distance * 34) % 46), VIEW.groundY, 22, 4);
    }
  }

  drawKitchenRoom(ctx) {
    // Tiled wall and a big window with the farm outside.
    ctx.fillStyle = PALETTE.kitchenWall;
    ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);
    ctx.strokeStyle = 'rgba(122, 74, 33, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 40; y < VIEW.groundY; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    for (let x = 0; x < VIEW.width; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW.groundY);
      ctx.stroke();
    }
    // Window, below the HUD so nothing overlaps it.
    ctx.fillStyle = '#f7b733';
    ctx.fillRect(90, 120, 200, 140);
    ctx.fillStyle = '#8a3b1e';
    ctx.fillRect(90, 120, 200, 10);
    ctx.fillRect(90, 250, 200, 10);
    ctx.fillRect(90, 120, 10, 140);
    ctx.fillRect(280, 120, 10, 140);
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(100, 250);
    ctx.quadraticCurveTo(190, 190, 280, 250);
    ctx.closePath();
    ctx.fill();
    // Hanging pots, below the HUD as well.
    ctx.strokeStyle = '#3d3d4d';
    ctx.lineWidth = 4;
    for (const px of [520, 640, 760]) {
      ctx.beginPath();
      ctx.moveTo(px, 96);
      ctx.lineTo(px, 128);
      ctx.stroke();
      ctx.fillStyle = '#5b5b6e';
      ctx.beginPath();
      ctx.arc(px, 150, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d3d4d';
      ctx.beginPath();
      ctx.arc(px, 150, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floor.
    ctx.fillStyle = PALETTE.kitchenTile;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < VIEW.width; x += 90) {
      ctx.fillRect(x, VIEW.groundY, 3, VIEW.height - VIEW.groundY);
    }
  }

  drawHazards(ctx, time) {
    // Haystacks first (behind the turkey when hidden).
    for (const h of this.haystacks) {
      this.drawHaystack(ctx, h.x, h.h, false);
    }
    for (const o of this.hazards) {
      if (o.kind === HazardKind.FENCE) this.drawFence(ctx, o);
      else if (o.kind === HazardKind.BALE) this.drawBale(ctx, o);
      else if (o.kind === HazardKind.KNIFE_GROUND) this.drawGroundKnife(ctx, o);
      else if (o.kind === HazardKind.OVEN) this.drawOven(ctx, o, time);
    }
    // Falling knives with their warning shadows.
    for (const k of this.knives) {
      if (!k.falling) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 12);
        ctx.fillStyle = `rgba(255, 59, 48, ${0.25 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.ellipse(k.x, VIEW.groundY + 4, 26, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff8e6';
        ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', k.x, VIEW.groundY - 46);
      }
      this.drawKnife(ctx, k.x, k.y, k.falling ? 0.25 : -0.1);
    }
    // Corn pickups.
    for (const p of this.pickups) {
      if (p.taken) continue;
      const bob = Math.sin(time * 4 + p.bob) * 4;
      const y = p.y + bob;
      ctx.save();
      ctx.translate(p.x, y);
      if (p.golden) {
        ctx.fillStyle = 'rgba(255,179,0,0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(0.5);
      ctx.fillStyle = p.golden ? PALETTE.cornGold : PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.golden ? '#e2701d' : '#c9a227';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 4, -4, 1.6, 0, Math.PI * 2);
        ctx.arc(i * 4, 4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4a7a3f';
      ctx.fillRect(-2, -24, 4, 8);
      ctx.restore();
    }
  }

  drawHaystack(ctx, x, h, front) {
    const y = VIEW.groundY;
    ctx.fillStyle = front ? PALETTE.hay : PALETTE.hayDark;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 8, y - h, x + 55, y - h - 6);
    ctx.quadraticCurveTo(x + 102, y - h, x + 110, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 74, 33, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 14 + i * 18, y - 8);
      ctx.quadraticCurveTo(x + 20 + i * 18, y - h * 0.6, x + 16 + i * 18, y - h * 0.85);
      ctx.stroke();
    }
  }

  /** The front half of a haystack, drawn over the turkey while it hides. */
  drawHaystackFront(ctx, h) {
    ctx.save();
    ctx.globalAlpha = 0.96;
    this.drawHaystack(ctx, h.x, h.h, true);
    ctx.restore();
  }

  drawFence(ctx, o) {
    const y = VIEW.groundY;
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, y - o.h, 8, o.h);
    ctx.fillRect(o.x + o.w - 8, y - o.h, 8, o.h);
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(o.x - 4, y - o.h + 8, o.w + 8, 8);
    ctx.fillRect(o.x - 4, y - o.h + 30, o.w + 8, 8);
  }

  drawBale(ctx, o) {
    const y = VIEW.groundY;
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, y - o.h / 2, o.h / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, y - o.h / 2, o.h / 2 - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, y - o.h / 2, o.h / 2 - 18, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawGroundKnife(ctx, o) {
    const y = VIEW.groundY;
    ctx.save();
    ctx.translate(o.x + 10, y);
    ctx.rotate(-0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(9, -20);
    ctx.lineTo(-9, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-6, -22, 12, 22);
    ctx.restore();
    // A little glint.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(o.x + 6, y - 44, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawKnife(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(8, 6);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-6, 6, 12, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(2, -18, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawOven(ctx, o, time) {
    const y = VIEW.groundY;
    const flicker = 0.7 + 0.3 * Math.sin(time * 9 + o.x);
    // Heat shimmer glow.
    ctx.fillStyle = `rgba(255, 122, 26, ${0.18 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, y - o.h / 2, o.w * 0.85, o.h * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.beginPath();
    ctx.roundRect(o.x, y - o.h, o.w, o.h, 8);
    ctx.fill();
    // Oven door with fire inside.
    ctx.fillStyle = '#1c1c26';
    ctx.beginPath();
    ctx.roundRect(o.x + 12, y - o.h + 26, o.w - 24, 44, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.beginPath();
    ctx.moveTo(o.x + 24, y - o.h + 62);
    ctx.quadraticCurveTo(o.x + 30, y - o.h + 36, o.x + 40, y - o.h + 52);
    ctx.quadraticCurveTo(o.x + 48, y - o.h + 30, o.x + 56, y - o.h + 52);
    ctx.quadraticCurveTo(o.x + 64, y - o.h + 38, o.x + 72, y - o.h + 62);
    ctx.closePath();
    ctx.fill();
    // Dials and a warning sign.
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.arc(o.x + 22, y - o.h + 12, 4, 0, Math.PI * 2);
    ctx.arc(o.x + 48, y - o.h + 12, 4, 0, Math.PI * 2);
    ctx.arc(o.x + 74, y - o.h + 12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', o.x + o.w / 2, y - o.h - 8);
  }
}
