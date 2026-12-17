import { inAccord } from "./accord.mjs";

export const CROP_RIPE = 100;
export const CROP_STEP = 8;

function clampNeed(value) {
  return Math.max(0, Math.min(100, value));
}

function toward(value, target) {
  if (value === target) return value;
  return value + (value < target ? 1 : -1);
}

export function createPerson(hearth) {
  return {
    x: hearth.x,
    y: hearth.y,
    food: 100,
    rest: 100,
    warmth: 100,
    signal: 100,
    health: 40,
    carrying: false,
    alive: true,
    cause: null,
  };
}

export function plotAt(map, hearth, growth = 0) {
  const site = map.sockets.find((socket) => socket.id === hearth.socketId);
  const cell = site.food[0];
  return { x: cell.x, y: cell.y, growth };
}

function grow(plot, hearth) {
  if (!plot) return null;
  const next = { ...plot };
  if (next.growth >= CROP_RIPE) return next;
  if (!inAccord(hearth, next.x, next.y)) return next;
  next.growth = Math.min(CROP_RIPE, next.growth + CROP_STEP);
  return next;
}

function move(next, tx, ty, blocks) {
  const sx = toward(next.x, tx);
  const sy = toward(next.y, ty);
  if (!blocks(sx, sy)) {
    next.x = sx;
    next.y = sy;
    return;
  }
  if (sx !== next.x && !blocks(sx, next.y)) {
    next.x = sx;
    return;
  }
  if (sy !== next.y && !blocks(next.x, sy)) {
    next.y = sy;
    return;
  }
  if (!blocks(next.x, next.y + 1)) {
    next.y += 1;
    return;
  }
  if (!blocks(next.x, next.y - 1)) next.y -= 1;
}

// One tick. The plot is copied. Growth only advances inside the hearth.
export function stepPerson(person, hearth, plot, site = {}) {
  if (!person.alive) return { person, plot };
  const blocks = site.blocks || (() => false);
  const restGain = site.shelter ? 3 : 2;
  const order = site.order || null;
  const next = { ...person };
  const field = grow(plot, hearth);
  const ripe = field && field.growth >= CROP_RIPE;
  const atHearth = next.x === hearth.x && next.y === hearth.y;
  const atPlot = field && next.x === field.x && next.y === field.y;
  const hurting = next.signal < 30 || next.warmth < 30;
  const going = order && !hurting && (next.x !== order.x || next.y !== order.y);

  if (going) {
    move(next, order.x, order.y, blocks);
  } else if (!next.carrying && ripe && next.rest >= 40 && next.food < 90) {
    if (atPlot) {
      next.carrying = true;
      field.growth = 0;
    } else {
      move(next, field.x, field.y, blocks);
    }
  } else if (next.carrying) {
    if (atHearth) {
      next.carrying = false;
      next.food = clampNeed(next.food + 50);
    } else {
      move(next, hearth.x, hearth.y, blocks);
    }
  } else if (!atHearth) {
    move(next, hearth.x, hearth.y, blocks);
  }

  const resting = next.x === hearth.x && next.y === hearth.y && !next.carrying;
  const home = inAccord(hearth, next.x, next.y);
  next.food = clampNeed(next.food - 1);
  next.rest = clampNeed(next.rest + (resting ? restGain : -1));
  next.warmth = clampNeed(next.warmth + (home ? 2 : -3));
  next.signal = clampNeed(next.signal + (home ? 2 : -2));

  if (next.food <= 0) {
    next.alive = false;
    next.cause = "food";
  } else if (next.rest <= 0) {
    next.alive = false;
    next.cause = "rest";
  } else if (next.warmth <= 0) {
    next.alive = false;
    next.cause = "warmth";
  } else if (next.signal <= 0) {
    next.alive = false;
    next.cause = "signal";
  }
  let nextOrder = order;
  if (order && (!next.alive || next.signal < 30 || next.warmth < 30 || (next.x === order.x && next.y === order.y))) {
    nextOrder = null;
  }
  return { person: next, plot: field, order: nextOrder };
}
