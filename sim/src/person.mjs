import { inAccord } from "./accord.mjs";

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

export function supplyAt(map, hearth, meals = 8) {
  const site = map.sockets.find((socket) => socket.id === hearth.socketId);
  const cell = site.food[0];
  return { x: cell.x, y: cell.y, meals };
}

// One tick. Supply meals are not mutated; the returned supply is the next pile.
export function stepPerson(person, hearth, supply) {
  if (!person.alive) return { person, supply };
  const next = { ...person };
  const pile = supply ? { ...supply } : null;
  const atHearth = next.x === hearth.x && next.y === hearth.y;
  const atPile = pile && next.x === pile.x && next.y === pile.y;

  if (!next.carrying && pile && pile.meals > 0 && next.rest >= 40 && next.food < 90) {
    if (atPile) {
      next.carrying = true;
      pile.meals -= 1;
    } else {
      next.x = toward(next.x, pile.x);
      next.y = toward(next.y, pile.y);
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
  return { person: next, supply: pile };
}
