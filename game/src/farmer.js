// Gobble Dash — the farmer. Old Gus, straw hat, grey beard, blue
// overalls and a butterfly net he is far too proud of.
// AI: CHASE while the turkey runs, SEARCH when the turkey hides in
// a haystack, and a short burst of speed when he spots his dinner
// trying to slip away. He never teleports and never outruns a clean
// run — a fair chase.

import { FARMER, VIEW, PALETTE } from './config.js';

export const FarmerState = {
  CHASE: 'chase',
  SEARCH: 'search',
  SPOTTED: 'spotted',
};

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    // gap: pixels behind the turkey's x. Smaller = closer.
    this.gap = FARMER.startGap;
    this.state = FarmerState.CHASE;
    this.searchTimer = 0;
    this.searchX = 0;
    this.spottedTimer = 0;
    this.runCycle = 0;
    this.yell = '';
    this.yellTimer = 0;
  }

  /** Pixels per second the farmer closes in while the turkey stumbles. */
  update(dt, turkey, stumbling, hidden, nearHay) {
    this.runCycle += dt * 9;
    if (this.yellTimer > 0) this.yellTimer -= dt;

    if (this.state === FarmerState.SEARCH) {
      this.searchTimer -= dt;
      // He paces back and forth in front of the haystack, peering in.
      this.searchX = Math.sin(this.searchTimer * 2.2) * 26;
      if (this.searchTimer <= 0) {
        this.state = FarmerState.CHASE;
        this.gap = Math.min(this.gap + 90, 320);
        this.yell = 'Bah! Lost him!';
        this.yellTimer = 1.4;
      }
      // He spots the turkey the moment it moves in the open near him.
      if (!hidden && nearHay) {
        this.state = FarmerState.SPOTTED;
        this.spottedTimer = 0.9;
        this.yell = 'THERE YA ARE!';
        this.yellTimer = 1.2;
      }
      return;
    }

    if (this.state === FarmerState.SPOTTED) {
      this.spottedTimer -= dt;
      this.gap = Math.max(FARMER.catchGap + 26, this.gap - 300 * dt);
      if (this.spottedTimer <= 0) this.state = FarmerState.CHASE;
      return;
    }

    // CHASE: stumble and he gains; run clean and he slowly falls back.
    if (stumbling) {
      this.gap = Math.max(0, this.gap - FARMER.chaseGain * dt);
    } else {
      this.gap = Math.min(360, this.gap + FARMER.fallBack * dt);
    }

    if (hidden && nearHay) {
      // The turkey ducked into a haystack right in front of him.
      this.state = FarmerState.SEARCH;
      this.searchTimer = FARMER.searchTime;
      this.yell = 'Where\'d he go?!';
      this.yellTimer = 1.4;
    }
  }

  get screenX() {
    return 230 - this.gap + this.searchX;
  }

  get caught() {
    return this.gap <= FARMER.catchGap && this.state !== FarmerState.SEARCH;
  }

  /** 0..1 how close the farmer is: 1 means he is on the turkey. */
  get closeness() {
    return 1 - Math.min(1, this.gap / 340);
  }

  draw(ctx) {
    const x = this.screenX;
    const ground = VIEW.groundY;
    const searching = this.state === FarmerState.SEARCH;
    const spotted = this.state === FarmerState.SPOTTED;
    const swing = Math.sin(this.runCycle) * 0.5;

    ctx.save();
    ctx.translate(x, ground);

    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const s1 = searching ? 0.1 : swing;
    const s2 = searching ? -0.1 : -swing;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(-8 + s1 * 18, 0);
    ctx.moveTo(8, -44);
    ctx.lineTo(8 + s2 * 18, 0);
    ctx.stroke();

    // Body: overalls over a green shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.roundRect(-20, -92, 40, 50, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.beginPath();
    ctx.roundRect(-20, -72, 40, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-20, -72, 40, 5);
    // Shirt buttons.
    ctx.fillStyle = '#f3e2c7';
    ctx.beginPath();
    ctx.arc(-6, -60, 2.4, 0, Math.PI * 2);
    ctx.arc(6, -60, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Arms: one holds the net high, the other pumps.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(14, -84);
    ctx.lineTo(34 + (spotted ? 4 : 0), -112);
    ctx.moveTo(-14, -84);
    ctx.lineTo(-26, -64 + swing * 8);
    ctx.stroke();

    // Butterfly net.
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, -112);
    ctx.lineTo(52, -138);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(58, -146, 16, 11, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(46, -152);
    ctx.lineTo(70, -140);
    ctx.moveTo(50, -136);
    ctx.lineTo(66, -156);
    ctx.stroke();

    // Head.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -104, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beard.
    ctx.fillStyle = PALETTE.farmerBeard;
    ctx.beginPath();
    ctx.ellipse(2, -94, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Moustache + nose.
    ctx.fillStyle = '#e8e0cc';
    ctx.fillRect(-6, -101, 12, 3);
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(9, -104, 3, 0, Math.PI * 2);
    ctx.fill();
    // Eyes: angry dots, wider when searching.
    ctx.fillStyle = '#1c1410';
    const eyeGap = searching ? 4 : 3;
    ctx.beginPath();
    ctx.arc(-4, -107, 1.8, 0, Math.PI * 2);
    ctx.arc(4 + (searching ? 2 : 0), -107, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -114, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -120, 12, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#a83226';
    ctx.fillRect(-12, -118, 24, 3);

    ctx.restore();

    // Yell bubble.
    if (this.yellTimer > 0 && this.yell) {
      ctx.save();
      ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
      const w = ctx.measureText(this.yell).width + 22;
      const bx = Math.max(8, Math.min(x - w / 2, VIEW.width - w - 8));
      const by = ground - 178;
      ctx.fillStyle = '#fff8e6';
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, 30, 9);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + w / 2 - 6, by + 30);
      ctx.lineTo(bx + w / 2 + 2, by + 42);
      ctx.lineTo(bx + w / 2 + 8, by + 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5b2d0e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.yell, bx + w / 2, by + 16);
      ctx.restore();
    }
  }
}
