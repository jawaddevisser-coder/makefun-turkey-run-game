// Gobble Dash — everything drawn on top of the world: the HUD
// (score, distance, lives, stage, farmer proximity), the title
// screen, the pause card and the caught / escaped end screens.
// The comic-book look is all flat shapes, thick outlines and big type.

import { VIEW, PALETTE, ESCAPE_DISTANCE } from './config.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = filled ? '#ff3b30' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-8, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 8, -3, 0, 6);
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, game) {
  const { score, distance, lives, stage, farmer, muted } = game;

  // Top-left: score and distance.
  panel(ctx, 16, 14, 300, 74);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('SCORE', 32, 38);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(Math.floor(score)), 32, 70);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('DISTANCE', 168, 38);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`${Math.floor(distance)} m`, 168, 70);

  // Top-centre: stage name + progress bar to the forest gate.
  const barW = 380;
  const bx = VIEW.width / 2 - barW / 2;
  panel(ctx, bx, 14, barW, 74);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(stage.name, VIEW.width / 2, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(bx + 16, 52, barW - 32, 14, 7);
  ctx.fill();
  const prog = Math.min(1, distance / ESCAPE_DISTANCE);
  const grad = ctx.createLinearGradient(bx + 16, 0, bx + barW - 16, 0);
  grad.addColorStop(0, '#f2b705');
  grad.addColorStop(1, '#7ed957');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bx + 16, 52, (barW - 32) * prog, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('FOREST GATE', VIEW.width / 2, 62);

  // Top-right: lives and sound.
  panel(ctx, VIEW.width - 196, 14, 180, 74);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', VIEW.width - 180, 38);
  for (let i = 0; i < 3; i++) {
    heart(ctx, VIEW.width - 168 + i * 30, 58, 1.5, i < lives);
  }
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(muted ? 'MUTED (M)' : 'SOUND ON (M)', VIEW.width - 180, 78);

  // Farmer proximity: a red bar at the bottom that fills as he closes in.
  const close = farmer.closeness;
  const fw = 340;
  const fx = 16;
  const fy = VIEW.height - 34;
  ctx.fillStyle = 'rgba(46, 24, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, 20, 10);
  ctx.fill();
  if (close > 0.02) {
    ctx.fillStyle = close > 0.75 ? PALETTE.danger : '#ff7a1a';
    ctx.beginPath();
    ctx.roundRect(fx + 4, fy + 4, (fw - 8) * close, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8e6';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(close > 0.75 ? 'FARMER GUS IS RIGHT BEHIND YOU!' : 'FARMER GUS', fx + 10, fy + 15);

  // Stage flash banner.
  if (game.world.stageFlash > 0) {
    const a = Math.min(1, game.world.stageFlash);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(46, 24, 8, 0.6)';
    ctx.fillRect(0, 240, VIEW.width, 110);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(game.world.stageFlashText, VIEW.width / 2, 300);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(game.world.stage().sub, VIEW.width / 2, 332);
    ctx.restore();
  }

  // "SPOTTED!" feedback when the farmer catches the turkey moving.
  if (game.spottedFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.spottedFlash * 2);
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED!', VIEW.width / 2, 190);
    ctx.restore();
  }

  // Hint line while hiding.
  if (game.turkey.hidden) {
    ctx.save();
    ctx.fillStyle = '#fff8e6';
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Shhh… hidden in the hay. Wait for Gus to give up!', VIEW.width / 2, 400);
    ctx.restore();
  }
}

export function drawTitle(ctx, game, time) {
  ctx.save();
  // Warm dusk wash over the farm scene.
  ctx.fillStyle = 'rgba(46, 24, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const bob = Math.sin(time * 2) * 6;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 96px ${FONT}`;
  ctx.shadowColor = '#7a241a';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 6;
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 200 + bob);
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('The Great Thanksgiving Escape', VIEW.width / 2, 248 + bob);

  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Tom the turkey is on the menu tonight. He disagrees.', VIEW.width / 2, 296);

  // Controls card.
  panel(ctx, VIEW.width / 2 - 330, 330, 660, 150);
  ctx.fillStyle = '#fff8e6';
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'left';
  const lines = [
    ['SPACE / CLICK', 'Jump over fences, knives and ovens'],
    ['DOWN / S', 'Duck — and hide inside a haystack'],
    ['P', 'Pause      M  Sound on / off      R  Restart'],
  ];
  lines.forEach(([k, v], i) => {
    const y = 368 + i * 40;
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(k, VIEW.width / 2 - 300, y);
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(v, VIEW.width / 2 - 110, y);
  });

  // Blinking start prompt.
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#7ed957';
    ctx.font = `bold 28px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN!', VIEW.width / 2, 540);
  }

  ctx.fillStyle = 'rgba(255, 233, 168, 0.8)';
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Dodge the oven. Dodge the carving knife. Outrun Farmer Gus to the forest gate.', VIEW.width / 2, 580);
  if (game.best > 0) {
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`Best score: ${game.best}`, VIEW.width / 2, 612);
  }
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.fillStyle = '#fff8e6';
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Press P to keep running — the farmer waits for no turkey.', VIEW.width / 2, 380);
  ctx.restore();
}

export function drawEnd(ctx, game) {
  const won = game.state === 'escaped';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(20, 60, 20, 0.55)' : 'rgba(60, 10, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7ed957' : '#ff6b5e';
  ctx.font = `bold 88px ${FONT}`;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowOffsetY = 5;
  ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 220);
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = '#fff8e6';
  ctx.font = `24px ${FONT}`;
  ctx.fillText(
    won
      ? 'Tom bursts through the forest gate — free, feathered and very much alive.'
      : 'Farmer Gus got his dinner after all… this time. Tom will be back.',
    VIEW.width / 2,
    272,
  );

  // Stats card.
  panel(ctx, VIEW.width / 2 - 280, 310, 560, 170);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  const rows = [
    ['SCORE', String(Math.floor(game.score))],
    ['DISTANCE', `${Math.floor(game.distance)} m / ${ESCAPE_DISTANCE} m`],
    ['CORN EATEN', String(game.cornEaten)],
    ['BEST SCORE', String(Math.floor(Math.max(game.best, game.score)))],
  ];
  rows.forEach(([k, v], i) => {
    const y = 352 + i * 36;
    ctx.fillText(k, VIEW.width / 2 - 240, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(v, VIEW.width / 2 + 40, y);
    ctx.fillStyle = '#ffe9a8';
  });

  if (Math.floor(performance.now() / 600) % 2 === 0) {
    ctx.fillStyle = '#7ed957';
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', VIEW.width / 2, 540);
  }
  ctx.restore();
}
