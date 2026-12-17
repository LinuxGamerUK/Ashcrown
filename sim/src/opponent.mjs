import { placeHearth, PlacementRejected, inAccord } from "./accord.mjs";
import { blocksOf, hasShelter } from "./buildings.mjs";
import { createPerson, plotAt, stepPerson } from "./person.mjs";

export function claimHearth(map, socketId, held = []) {
  if (held.includes(socketId)) throw new PlacementRejected("socket is held");
  return placeHearth(map, socketId);
}

// A rival is another homestead. stepRival is not given the player.
export function createRival(map, socketId) {
  const hearth = claimHearth(map, socketId, []);
  return {
    hearth,
    person: createPerson(hearth),
    plot: plotAt(map, hearth),
    buildings: [],
  };
}

export function stepRival(rival) {
  const stepped = stepPerson(rival.person, rival.hearth, rival.plot, {
    blocks: blocksOf(rival.buildings),
    shelter: hasShelter(rival.buildings),
    order: null,
  });
  return { ...rival, person: stepped.person, plot: stepped.plot };
}

export function rivalAtHome(rival) {
  return inAccord(rival.hearth, rival.person.x, rival.person.y);
}
