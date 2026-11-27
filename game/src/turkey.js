// Gobble Dash — the turkey. Tom, a plump brown bird with a fan of
// feathers, a red wattle and no intention of becoming dinner.
// Physics: gravity jump, duck, stumble and a short invulnerability
// window after a hit. All art is drawn with canvas paths.

import { TURKEY, VIEW, PALETTE } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY.x;
    this.y = VIEW.groundY - TURKEY.height;
    this.vy = 0;
    this.width = TURKEY.width;
    this.height = TURKEY.height;
    this.grounded = true;
    this.ducking = false;
    this.stumbling = 0;
    this.invulnerable = 0;
    this.runCycle = 0;
    this.hidden = false;
    this.hideTimer = 0;
    this.dead = false;
  }

  get feetY() {
    return this.y + this.height;
  }

  get onGround() {
    return this.grounded;
  }

  /** The hit box, smaller than the drawing so near misses feel fair. */
  get box() {
    const h = this.ducking ? TURKEY.duckHeight : TURKEY.height;
    return {
      x: this.x + 10,
      y: this.y + (TURKEY.height - h),
      w: this.width - 20,
      h,
    };
  }

  jump(sound) {
    if (!this.grounded || this.stumbling > 0 || this.dead) return false;
    this.vy = TURKEY.jumpVelocity;
    this.grounded = false;
    this.ducking = false;
    if (sound) sound.jump();
    return true;
  }

  stumble() {
    if (this.invulnerable > 0) return false;
    this.stumbling = TURKEY.stumbleTime;
    this.invulnerable = TURKEY.invulnerableTime;
    return true;
  }

  update(dt, duckHeld) {
    if (this.dead) return;
    this.runCycle += dt * 11;
    if (this.stumbling > 0) this.stumbling = Math.max(0, this.stumbling - dt);
    if (this.invulnerable > 0) this.invulnerable = Math.max(0, this.invulnerable - dt);

    this.ducking = duckHeld && this.grounded && this.stumbling <= 0;

    if (!this.grounded) {
      this.vy += TURKEY.gravity * dt;
      this.y += this.vy * dt;
      const floor = VIEW.groundY - TURKEY.height;
      if (this.y >= floor) {
        this.y = floor;
        this.vy = 0;
        this.grounded = true;
      }
    }
  }

  draw(ctx, time) {
    if (this.hidden) return; // tucked inside a haystack: nothing to see
    const flicker = !this.dead && this.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    if (flicker) return; // invulnerability blink

    const b = this.box;
    const cx = b.x + b.w / 2;
    const ground = VIEW.groundY;
    const duck = this.ducking;
    const squash = duck ? 0.62 : 1;
    const air = !this.grounded;
    const tilt = air ? (this.vy < 0 ? -0.14 : 0.16) : this.stumbling > 0 ? -0.12 : 0.04;
    // How high the feet are off the ground: 0 while running.
    const lift = Math.max(0, ground - this.feetY);

    ctx.save();
    // Shadow stays on the ground and shrinks as the turkey rises.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, ground + 2, 34 * (1 - Math.min(0.5, lift / 300)), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, this.feetY);
    ctx.rotate(tilt);
    ctx.scale(1, squash);

    // Tail feather fan.
    const fan = 5;
    for (let i = 0; i < fan; i++) {
      const a = -0.95 + (i / (fan - 1)) * 1.9;
      const len = 44 - Math.abs(i - 2) * 5;
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(a - Math.PI / 2);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.turkeyFeather : PALETTE.turkeyFeatherTip;
      ctx.beginPath();
      ctx.ellipse(0, -len / 2, 9, len / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -30, 30, 26, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBelly;
    ctx.beginPath();
    ctx.ellipse(6, -24, 19, 16, -0.12, 0, Math.PI * 2);
    ctx.fill();

    // Wing.
    ctx.fillStyle = PALETTE.turkeyFeather;
    ctx.beginPath();
    ctx.ellipse(-2, -28, 16, 11, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.turkeyFeatherTip;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -24);
    ctx.quadraticCurveTo(-2, -18, 10, -26);
    ctx.stroke();

    // Neck and head.
    ctx.strokeStyle = PALETTE.turkeyHead;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, -46);
    ctx.quadraticCurveTo(30, -62, 32, -70);
    ctx.stroke();
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(33, -74, 10, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(41, -76);
    ctx.lineTo(54, -71);
    ctx.lineTo(41, -68);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(40, -64, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(36, -77, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(37, -78, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Legs: a two-frame run cycle, tucked while airborne.
    ctx.strokeStyle = '#d97b2e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const swing = air ? 0.5 : Math.sin(this.runCycle) * 0.55;
    const swing2 = air ? -0.5 : Math.sin(this.runCycle + Math.PI) * 0.55;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-8 + swing * 16, 0);
    ctx.moveTo(8, -8);
    ctx.lineTo(8 + swing2 * 16, 0);
    ctx.stroke();

    ctx.restore();

    // Dust puffs while running on the ground (absolute coords: the
    // body transform above is already restored).
    if (this.grounded && !duck) {
      ctx.fillStyle = 'rgba(210, 170, 110, 0.5)';
      const p = (time * 6 + this.x) % 1;
      ctx.beginPath();
      ctx.arc(cx - 14 - p * 22, ground - 2 - p * 6, 3 + p * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
