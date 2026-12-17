import assert from "node:assert/strict";
import test from "node:test";
import { inAccord, placeHearth } from "./accord.mjs";
import { generateMap } from "./map.mjs";
import { CROP_RIPE, CROP_STEP, createPerson, plotAt, stepPerson } from "./person.mjs";

const hearth = { socketId: 0, x: 10, y: 10, radius: 16 };

test("a crop inside the hearth grows and one outside does not", () => {
  let plot = { x: 14, y: 10, growth: 0 };
  ({ plot } = stepPerson(createPerson(hearth), hearth, plot));
  assert.equal(plot.growth, CROP_STEP);
  let barren = { x: 40, y: 40, growth: 0 };
  assert.equal(inAccord(hearth, 40, 40), false);
  ({ plot: barren } = stepPerson(createPerson(hearth), hearth, barren));
  assert.equal(barren.growth, 0);
});

test("hunger kills when nothing can ripen", () => {
  let person = createPerson(hearth);
  let plot = { x: 40, y: 40, growth: 0 };
  let guard = 0;
  while (person.alive && guard < 120) {
    ({ person, plot } = stepPerson(person, hearth, plot));
    guard += 1;
  }
  assert.equal(person.alive, false);
  assert.equal(person.cause, "food");
  assert.equal(plot.growth, 0);
});

test("harvesting a ripe crop feeds them and starts it growing again", () => {
  let person = createPerson(hearth);
  person.food = 70;
  let plot = { x: 14, y: 10, growth: CROP_RIPE };
  let guard = 0;
  while (!person.carrying && guard < 30) {
    ({ person, plot } = stepPerson(person, hearth, plot));
    guard += 1;
  }
  assert.equal(person.carrying, true);
  assert.equal(plot.growth, 0);
  while (person.carrying && guard < 60) {
    ({ person, plot } = stepPerson(person, hearth, plot));
    guard += 1;
  }
  assert.equal(person.carrying, false);
  assert.ok(person.food > 70);
  assert.ok(plot.growth > 0);
  assert.equal(person.alive, true);
});

test("one plot keeps a person alive", () => {
  let person = createPerson(hearth);
  let plot = { x: 14, y: 10, growth: 0 };
  for (let i = 0; i < 400; i++) {
    ({ person, plot } = stepPerson(person, hearth, plot));
  }
  assert.equal(person.alive, true);
  assert.ok(person.food > 40);
});

test("rest falls on the walk and recovers at the hearth", () => {
  let person = createPerson(hearth);
  person.rest = 50;
  person.food = 70;
  ({ person } = stepPerson(person, hearth, { x: 16, y: 10, growth: CROP_RIPE }));
  assert.equal(person.rest, 49);
  person = { ...person, carrying: true, x: 10, y: 10, rest: 40, food: 40 };
  ({ person } = stepPerson(person, hearth, { x: 16, y: 10, growth: 0 }));
  assert.equal(person.carrying, false);
  assert.equal(person.rest, 42);
});

test("leaving home costs signal and a failing signal turns them back", () => {
  let person = createPerson(hearth);
  let plot = { x: 14, y: 10, growth: 0 };
  let order = { x: 10, y: 40 };
  let left = false;
  for (let i = 0; i < 40 && order; i++) {
    const before = person.signal;
    ({ person, plot, order } = stepPerson(person, hearth, plot, { order }));
    if (!inAccord(hearth, person.x, person.y)) {
      assert.ok(person.signal < before);
      left = true;
      break;
    }
  }
  assert.equal(left, true);
  person.signal = 20;
  order = { x: 10, y: 50 };
  const y = person.y;
  ({ person, order } = stepPerson(person, hearth, plot, { order }));
  assert.equal(order, null);
  assert.ok(person.y < y);
});

test("signal can kill outside the ring", () => {
  let person = createPerson(hearth);
  person.x = 40;
  person.y = 40;
  person.signal = 2;
  person.warmth = 80;
  ({ person } = stepPerson(person, hearth, { x: 14, y: 10, growth: 0 }));
  assert.equal(person.alive, false);
  assert.equal(person.cause, "signal");
});

test("cold kills with no enemy", () => {
  const map = generateMap("ashcrown");
  const home = placeHearth(map, 0);
  let person = createPerson(home);
  person.x = 0;
  person.y = 0;
  assert.equal(inAccord(home, 0, 0), false);
  const field = plotAt(map, home);
  assert.equal(inAccord(home, field.x, field.y), true);
  let plot = field;
  let guard = 0;
  while (person.alive && guard < 80) {
    ({ person, plot } = stepPerson(person, home, plot));
    guard += 1;
  }
  assert.equal(person.alive, false);
  assert.equal(person.cause, "warmth");
});
