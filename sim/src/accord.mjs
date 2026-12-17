export class PlacementRejected extends Error {
  constructor(reason) {
    super(reason);
    this.name = "PlacementRejected";
  }
}

export function placeHearth(map, socketId) {
  if (!Number.isInteger(socketId)) {
    throw new PlacementRejected("hearth must sit on a start socket");
  }
  const site = map.sockets.find((socket) => socket.id === socketId);
  if (!site) throw new PlacementRejected("hearth must sit on a start socket");
  return {
    socketId: site.id,
    x: site.x,
    y: site.y,
    radius: map.rules.homeRadius,
  };
}

export function inAccord(hearth, x, y) {
  const dx = x - hearth.x;
  const dy = y - hearth.y;
  return dx * dx + dy * dy <= hearth.radius * hearth.radius;
}

export function placeStake(hearth, x, y) {
  if (!inAccord(hearth, x, y)) throw new PlacementRejected("outside the hearth");
  return { x, y, kind: "stake" };
}

export function keepInside(hearth, stakes) {
  return stakes.filter((stake) => inAccord(hearth, stake.x, stake.y));
}

export function nearestSocket(map, x, y, maxDist) {
  let best = null;
  let bestD = Infinity;
  for (const site of map.sockets) {
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestD) {
      best = site;
      bestD = d;
    }
  }
  if (!best || bestD > maxDist) return null;
  return best;
}
