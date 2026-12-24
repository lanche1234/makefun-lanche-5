// The traveler: a small person with a straw hat and a mail satchel, and the bicycle that
// makes the island crossable in an evening. Movement is axis-separated so a walker slides
// along a wall instead of sticking to it; the sprite is drawn in four facings with a walk cycle.

import { PLAYER, SPAWN } from './config.js';
import { roundRectPath } from './art.js';

export const PLAYER_PALETTE = {
  coat: '#3f6f8a',
  coatDark: '#2f5670',
  trousers: '#5a4632',
  skin: '#f0c9a0',
  hair: '#5a3a26',
  hat: '#e9c46a',
  hatBand: '#d9603f',
  scarf: '#d9603f',
  shoe: '#4a3423',
  satchel: '#a47344',
};

export function createPlayer() {
  return {
    x: SPAWN.x,
    y: SPAWN.y,
    dir: SPAWN.facing,
    moving: false,
    anim: 0,
    bike: false,
    wheel: 0,
    distance: 0,
    bikeSwitches: 0,
  };
}

// axis: { x, y } in -1..1 each. canStandAt(x, y) answers for the whole body.
export function movePlayer(player, dt, axis, canStandAt) {
  let dx = axis.x;
  let dy = axis.y;
  const len = Math.hypot(dx, dy);
  let moved = 0;
  if (len > 0.01) {
    dx /= len;
    dy /= len;
    const speed = player.bike ? PLAYER.bikeSpeed : PLAYER.walkSpeed;
    const step = speed * dt;
    const startX = player.x;
    const startY = player.y;
    const nextX = player.x + dx * step;
    if (canStandAt(nextX, player.y)) player.x = nextX;
    const nextY = player.y + dy * step;
    if (canStandAt(player.x, nextY)) player.y = nextY;
    moved = Math.hypot(player.x - startX, player.y - startY);
    if (moved > 0.01) {
      player.anim += dt * (player.bike ? 8.5 : 10.5);
      player.wheel += dt * (player.bike ? 11 : 0);
      player.distance += moved;
    }
    if (Math.abs(dx) > Math.abs(dy)) player.dir = dx > 0 ? 'right' : 'left';
    else player.dir = dy > 0 ? 'down' : 'up';
  }
  player.moving = moved > 0.01;
  return moved;
}

function limb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// One person, feet at (x, y), about 50 px tall including the hat.
export function drawPerson(ctx, x, y, dir, phase, pal, opts = {}) {
  const bob = opts.bob ?? 0;
  const moving = opts.moving ?? false;
  const swing = Math.sin(phase) * (moving ? 4 : 0);
  if (opts.shadow !== false) {
    ctx.fillStyle = 'rgba(30, 20, 12, 0.26)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (opts.legs !== false) {
    if (dir === 'left' || dir === 'right') {
      limb(ctx, x - 2, y - 12, x - 2 + swing, y - 2, pal.trousers, 6);
      limb(ctx, x + 2, y - 12, x + 2 - swing, y - 2, pal.trousers, 6);
    } else {
      limb(ctx, x - 5, y - 12, x - 5, y - 2 + Math.max(0, swing), pal.trousers, 6);
      limb(ctx, x + 5, y - 12, x + 5, y - 2 + Math.max(0, -swing), pal.trousers, 6);
    }
    ctx.fillStyle = pal.shoe;
    ctx.beginPath();
    ctx.ellipse(x - (dir === 'left' ? 1 : 2) + (dir === 'left' || dir === 'right' ? swing : 0), y - 1, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 2 - (dir === 'right' ? swing : 0), y - 1, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Coat and its shaded hem.
  ctx.fillStyle = pal.coat;
  roundRectPath(ctx, x - 10, y - 32 + bob, 20, 23, 7);
  ctx.fill();
  ctx.fillStyle = pal.coatDark;
  roundRectPath(ctx, x - 10, y - 20 + bob, 20, 11, 5);
  ctx.fill();
  if (pal.satchel !== undefined && opts.satchel !== false) {
    ctx.strokeStyle = pal.satchel;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, y - 30 + bob);
    ctx.lineTo(x - 8, y - 17 + bob);
    ctx.stroke();
    roundRectPath(ctx, x - 14, y - 22 + bob, 11, 11, 3);
    ctx.fillStyle = pal.satchel;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
    ctx.fillRect(x - 10, y - 20 + bob, 4, 4);
  }
  // Scarf at the neck.
  ctx.fillStyle = pal.scarf;
  roundRectPath(ctx, x - 9, y - 36 + bob, 18, 7, 3);
  ctx.fill();
  // Arms.
  if (dir === 'left') {
    limb(ctx, x - 7, y - 29 + bob, x - 12 - swing * 0.6, y - 18 + bob, pal.coat, 6);
  } else if (dir === 'right') {
    limb(ctx, x + 7, y - 29 + bob, x + 12 + swing * 0.6, y - 18 + bob, pal.coat, 6);
  } else {
    limb(ctx, x - 10, y - 29 + bob, x - 12, y - 18 + bob + (dir === 'down' ? swing * 0.4 : 0), pal.coat, 6);
    limb(ctx, x + 10, y - 29 + bob, x + 12, y - 18 + bob - (dir === 'down' ? swing * 0.4 : 0), pal.coat, 6);
  }
  // Head.
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(x, y - 42 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  if (pal.hat !== undefined) {
    ctx.fillStyle = pal.hat;
    ctx.beginPath();
    ctx.ellipse(x, y - 47 + bob, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    roundRectPath(ctx, x - 7, y - 55 + bob, 14, 10, 4);
    ctx.fill();
    ctx.fillStyle = pal.hatBand;
    ctx.fillRect(x - 7, y - 48 + bob, 14, 3);
  } else {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(x, y - 44 + bob, 8.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 41 + bob, 8, 0, Math.PI);
    ctx.fill();
  }
  // Face, only where it can be seen.
  ctx.fillStyle = '#3a2b21';
  if (dir === 'down') {
    ctx.beginPath();
    ctx.arc(x - 3, y - 41 + bob, 1.2, 0, Math.PI * 2);
    ctx.arc(x + 3, y - 41 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (dir === 'left') {
    ctx.beginPath();
    ctx.arc(x - 4, y - 41 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (dir === 'right') {
    ctx.beginPath();
    ctx.arc(x + 4, y - 41 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wheel(ctx, x, y, rx, ry, angle) {
  ctx.fillStyle = 'rgba(30, 20, 12, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, rx * 1.1, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#33271e';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(210, 200, 180, 0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(angle) * rx * 0.8, y - Math.sin(angle) * ry * 0.8);
  ctx.lineTo(x + Math.cos(angle) * rx * 0.8, y + Math.sin(angle) * ry * 0.8);
  ctx.moveTo(x - Math.sin(angle) * rx * 0.8, y + Math.cos(angle) * ry * 0.8);
  ctx.lineTo(x + Math.sin(angle) * rx * 0.8, y - Math.cos(angle) * ry * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#d9b25f';
  ctx.beginPath();
  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBicycle(ctx, x, y, dir, wheelAngle) {
  if (dir === 'left' || dir === 'right') {
    const front = dir === 'right' ? 16 : -16;
    wheel(ctx, x - front, y - 2, 10, 10, wheelAngle);
    wheel(ctx, x + front, y - 2, 10, 10, wheelAngle);
    ctx.strokeStyle = '#3f7c8a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - front, y - 2);
    ctx.lineTo(x - front * 0.2, y - 17);
    ctx.lineTo(x + front * 0.55, y - 17);
    ctx.lineTo(x + front, y - 2);
    ctx.moveTo(x - front * 0.2, y - 17);
    ctx.lineTo(x, y - 4);
    ctx.stroke();
    ctx.strokeStyle = '#5b4a36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + front * 0.55, y - 17);
    ctx.lineTo(x + front * 0.85, y - 26);
    ctx.lineTo(x + front * 1.05, y - 26);
    ctx.stroke();
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(x + front * 0.7, y - 26, 11, 9);
    ctx.fillStyle = '#f8edd4';
    ctx.fillRect(x + front * 0.7 + 2, y - 23, 7, 4);
  } else {
    wheel(ctx, x, y - 2, 6, 11, wheelAngle);
    ctx.strokeStyle = '#3f7c8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x, y - 28);
    ctx.stroke();
    ctx.strokeStyle = '#5b4a36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 28);
    ctx.lineTo(x + 13, y - 28);
    ctx.stroke();
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(x - 7, y - 38, 14, 9);
    ctx.fillStyle = '#f8edd4';
    ctx.fillRect(x - 4, y - 36, 8, 4);
  }
}

// The traveler on foot or on the bicycle, drawn at their world position.
export function drawPlayer(ctx, player, time) {
  const { x, y, dir } = player;
  // A touch larger than life so the traveler stays readable when the camera pulls out.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.12, 1.12);
  ctx.translate(-x, -y);
  if (player.bike) {
    drawBicycle(ctx, x, y, dir, player.wheel);
    const seatY = dir === 'up' || dir === 'down' ? y - 16 : y - 8;
    drawPerson(ctx, x, seatY, dir, player.anim, PLAYER_PALETTE, {
      moving: player.moving, bob: Math.sin(player.anim * 2) * 0.8, legs: false, shadow: false,
    });
  } else {
    drawPerson(ctx, x, y, dir, player.anim, PLAYER_PALETTE, {
      moving: player.moving, bob: player.moving ? -Math.abs(Math.sin(player.anim)) * 1.5 : Math.sin(time * 1.6) * 0.5,
    });
  }
  ctx.restore();
}
