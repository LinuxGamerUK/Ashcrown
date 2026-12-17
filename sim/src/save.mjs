import { placeHearth, PlacementRejected } from "./accord.mjs";
import { placeBuilding } from "./buildings.mjs";
import { plotAt } from "./person.mjs";

export class SaveRejected extends Error {
  constructor(reason) {
    super(reason);
    this.name = "SaveRejected";
  }
}

const CAUSES = new Set(["food", "rest", "warmth", "signal", "beast"]);

function cell(map, x, y, label) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= map.size || y >= map.size) {
    throw new SaveRejected(`${label} is off the map`);
  }
}

function need(value, label) {
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    throw new SaveRejected(`${label} is not a need`);
  }
}

export function capture(state) {
  return {
    version: 1,
    seed: state.seed,
    hearth: state.hearth.socketId,
    buildings: state.buildings.map((building) => ({
      x: building.x,
      y: building.y,
      kind: building.kind,
    })),
    person: {
      x: state.person.x,
      y: state.person.y,
      food: state.person.food,
      rest: state.person.rest,
      warmth: state.person.warmth,
      signal: state.person.signal,
      health: state.person.health,
      carrying: state.person.carrying,
      alive: state.person.alive,
      cause: state.person.cause,
    },
    plot: { growth: state.plot.growth },
    beast: {
      x: state.beast.x,
      y: state.beast.y,
      health: state.beast.health,
      alive: state.beast.alive,
      heading: state.beast.heading,
    },
    order: state.order ? { x: state.order.x, y: state.order.y } : null,
  };
}

export function restore(map, snap) {
  if (!snap || snap.version !== 1) throw new SaveRejected("unknown save");
  if (snap.seed !== map.seed) throw new SaveRejected("snapshot is for another map");
  const hearth = (() => {
    try {
      return placeHearth(map, snap.hearth);
    } catch (err) {
      if (err instanceof PlacementRejected) throw new SaveRejected(err.message);
      throw err;
    }
  })();
  const plot = plotAt(map, hearth, snap.plot?.growth ?? 0);
  need(plot.growth, "crop");
  if (!Array.isArray(snap.buildings)) throw new SaveRejected("buildings are missing");
  let buildings = [];
  for (const building of snap.buildings) {
    try {
      buildings = placeBuilding(hearth, buildings, building.x, building.y, building.kind, plot);
    } catch (err) {
      if (err instanceof PlacementRejected) throw new SaveRejected(err.message);
      throw err;
    }
  }
  const person = { ...snap.person };
  cell(map, person.x, person.y, "person");
  need(person.food, "food");
  need(person.rest, "rest");
  need(person.warmth, "warmth");
  need(person.signal, "signal");
  if (!Number.isInteger(person.health) || person.health > 40) {
    throw new SaveRejected("health is not a wound");
  }
  if (typeof person.carrying !== "boolean" || typeof person.alive !== "boolean") {
    throw new SaveRejected("person is not a person");
  }
  if (person.alive && person.cause !== null) throw new SaveRejected("a living person has a cause");
  if (!person.alive && !CAUSES.has(person.cause)) throw new SaveRejected("unknown death");
  const beast = { ...snap.beast };
  cell(map, beast.x, beast.y, "stalker");
  if (!Number.isInteger(beast.health) || beast.health > 30) throw new SaveRejected("stalker health is wrong");
  if (typeof beast.alive !== "boolean") throw new SaveRejected("stalker is not a stalker");
  if (!Number.isInteger(beast.heading) || beast.heading < 0 || beast.heading > 23) {
    throw new SaveRejected("stalker heading is wrong");
  }
  let order = null;
  if (snap.order) {
    cell(map, snap.order.x, snap.order.y, "order");
    order = { x: snap.order.x, y: snap.order.y };
  }
  return { hearth, buildings, person, plot, beast, order };
}
