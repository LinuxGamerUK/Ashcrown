import { inAccord, PlacementRejected } from "./accord.mjs";

const KINDS = new Set(["stake", "shelter", "wall"]);

export function placeBuilding(hearth, buildings, x, y, kind, plot) {
  if (!KINDS.has(kind)) throw new PlacementRejected("unknown building");
  if (!inAccord(hearth, x, y)) throw new PlacementRejected("outside the hearth");
  if (x === hearth.x && y === hearth.y) throw new PlacementRejected("on the hearth");
  if (plot && x === plot.x && y === plot.y) throw new PlacementRejected("on the crop");
  if (buildings.some((building) => building.x === x && building.y === y)) {
    throw new PlacementRejected("occupied");
  }
  if (kind === "shelter" && buildings.some((building) => building.kind === "shelter")) {
    throw new PlacementRejected("shelter already stands");
  }
  return buildings.concat({ x, y, kind });
}

export function blocksOf(buildings) {
  const walls = new Set(
    buildings.filter((building) => building.kind === "wall").map((building) => `${building.x},${building.y}`),
  );
  return (x, y) => walls.has(`${x},${y}`);
}

export function hasShelter(buildings) {
  return buildings.some((building) => building.kind === "shelter");
}
