import { inAccord } from "./accord.mjs";

export const HIT = 5;

function toward(value, target) {
  if (value === target) return value;
  return value + (value < target ? 1 : -1);
}

function adjacent(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
}

export function createStalker(map, hearth) {
  const size = map.size;
  for (let radius = hearth.radius + 4; radius < hearth.radius + 70; radius++) {
    for (let step = 0; step < 24; step++) {
      const angle = (step / 24) * Math.PI * 2;
      const x = Math.round(hearth.x + Math.cos(angle) * radius);
      const y = Math.round(hearth.y + Math.sin(angle) * radius);
      if (x < 1 || y < 1 || x >= size - 1 || y >= size - 1) continue;
      if (map.layers.water[y * size + x]) continue;
      if (inAccord(hearth, x, y)) continue;
      return { x, y, health: 30, alive: true, heading: step };
    }
  }
  return { x: 1, y: 1, health: 30, alive: true, heading: 0 };
}

function approach(beast, tx, ty, blocks, allowInside, hearth) {
  const options = [
    [toward(beast.x, tx), toward(beast.y, ty)],
    [toward(beast.x, tx), beast.y],
    [beast.x, toward(beast.y, ty)],
    [beast.x, beast.y + 1],
    [beast.x, beast.y - 1],
    [beast.x + 1, beast.y],
    [beast.x - 1, beast.y],
  ];
  for (const [x, y] of options) {
    if (x === beast.x && y === beast.y) continue;
    if (blocks(x, y)) continue;
    if (!allowInside && inAccord(hearth, x, y)) continue;
    beast.x = x;
    beast.y = y;
    return;
  }
}

// The stalker will not enter the ring while the person is inside it.
// Adjacent figures hit each other. Nobody else is required.
export function stepCombat(person, beast, hearth, blocks = () => false) {
  if (!person.alive || !beast.alive) return { person, beast };
  const nextP = { ...person };
  const nextB = { ...beast };
  if (adjacent(nextP, nextB)) {
    nextP.health -= HIT;
    nextB.health -= HIT;
    if (nextP.health <= 0) {
      nextP.alive = false;
      nextP.cause = "beast";
    }
    if (nextB.health <= 0) nextB.alive = false;
    return { person: nextP, beast: nextB };
  }
  const chased = !inAccord(hearth, nextP.x, nextP.y);
  if (chased) {
    approach(nextB, nextP.x, nextP.y, blocks, true, hearth);
  } else {
    const heading = (nextB.heading + 1) % 24;
    const angle = (heading / 24) * Math.PI * 2;
    const tx = Math.round(hearth.x + Math.cos(angle) * (hearth.radius + 4));
    const ty = Math.round(hearth.y + Math.sin(angle) * (hearth.radius + 4));
    approach(nextB, tx, ty, blocks, false, hearth);
    nextB.heading = heading;
  }
  return { person: nextP, beast: nextB };
}
