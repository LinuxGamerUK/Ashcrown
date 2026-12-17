# sim

The authoritative simulation. Milestone 1 is the map. There is no websocket and no camera yet.

```
node --test sim/src/map.test.mjs
node sim/bin/map.mjs --seed ashcrown
node sim/bin/map.mjs --seed ashcrown --full data/map.json
```

`data/` is generated output and is gitignored. A seed that cannot hold ten legal homes exits 1 and prints `seed rejected`.

It will become one long-running process. Browsers send orders over a WebSocket. The process replies with what that player is allowed to see, not with the whole map.

Single-player, co-op, and PvP are this same process. An AI opponent is another source of orders, limited to the same visibility as a player.
