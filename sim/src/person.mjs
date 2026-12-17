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

// One tick. The plot is copied. Growth only advances inside the hearth.
export function stepPerson(person, hearth, plot) {
  if (!person.alive) return { person, plot };
  const next = { ...person };
  const field = grow(plot, hearth);
  const ripe = field && field.growth >= CROP_RIPE;
  const atHearth = next.x === hearth.x && next.y === hearth.y;
  const atPlot = field && next.x === field.x && next.y === field.y;

  if (!next.carrying && ripe && next.rest >= 40 && next.food < 90) {
    if (atPlot) {
      next.carrying = true;
      field.growth = 0;
    } else {
      next.x = toward(next.x, field.x);
      next.y = toward(next.y, field.y);
    }
  } else if (next.carrying) {
    if (atHearth) {
      next.carrying = false;
      next.food = clampNeed(next.food + 50);
    } else {
      next.x = toward(next.x, hearth.x);
      next.y = toward(next.y, hearth.y);
    }
  } else if (!atHearth) {
    next.x = toward(next.x, hearth.x);
    next.y = toward(next.y, hearth.y);
  }

  const resting = next.x === hearth.x && next.y === hearth.y && !next.carrying;
  next.food = clampNeed(next.food - 1);
  next.rest = clampNeed(next.rest + (resting ? 2 : -1));
  next.warmth = clampNeed(next.warmth + (inAccord(hearth, next.x, next.y) ? 2 : -3));

  if (next.food <= 0) {
    next.alive = false;
    next.cause = "food";
  } else if (next.rest <= 0) {
    next.alive = false;
    next.cause = "rest";
  } else if (next.warmth <= 0) {
    next.alive = false;
    next.cause = "warmth";
  }
  return { person: next, plot: field };
}
