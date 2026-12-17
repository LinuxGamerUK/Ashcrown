import assert from "node:assert/strict";
import test from "node:test";
import { inAccord, placeHearth } from "./accord.mjs";
import { createStalker, stepCombat } from "./beast.mjs";
import { generateMap } from "./map.mjs";
import { createPerson } from "./person.mjs";

const hearth = { socketId: 0, x: 20, y: 20, radius: 8 };

test("a stalker spawned on the map is on land and outside the ring", () => {
  const map = generateMap("ashcrown");
  const home = placeHearth(map, 0);
  const beast = createStalker(map, home);
  assert.equal(map.layers.water[beast.y * map.size + beast.x], 0);
  assert.equal(inAccord(home, beast.x, beast.y), false);
});

test("the stalker stays outside while the person is home", () => {
  const person = createPerson(hearth);
  let beast = { x: 20, y: 30, health: 30, alive: true, heading: 0 };
  for (let i = 0; i < 40; i++) {
    ({ beast } = stepCombat(person, beast, hearth));
    assert.equal(inAccord(hearth, beast.x, beast.y), false);
  }
  assert.equal(person.health, 40);
  assert.equal(beast.health, 30);
});

test("adjacent figures hurt each other and a low person dies of the beast", () => {
  let person = createPerson(hearth);
  person.x = 40;
  person.y = 40;
  let beast = { x: 41, y: 40, health: 30, alive: true, heading: 0 };
  ({ person, beast } = stepCombat(person, beast, hearth));
  assert.equal(person.health, 35);
  assert.equal(beast.health, 25);
  assert.equal(person.x, 40);
  person.health = 5;
  ({ person, beast } = stepCombat(person, beast, hearth));
  assert.equal(person.alive, false);
  assert.equal(person.cause, "beast");
  assert.equal(beast.alive, true);
});

test("a stalker dies and does not step on a wall", () => {
  let person = createPerson(hearth);
  person.x = 40;
  person.y = 40;
  let beast = { x: 44, y: 40, health: 5, alive: true, heading: 0 };
  const blocks = (x, y) => x === 43 && y === 40;
  const stood = new Set();
  for (let i = 0; i < 8 && beast.alive; i++) {
    ({ person, beast } = stepCombat(person, beast, hearth, blocks));
    stood.add(`${beast.x},${beast.y}`);
  }
  assert.equal(stood.has("43,40"), false);
  assert.equal(beast.alive, false);
  assert.equal(person.alive, true);
});
