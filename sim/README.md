# sim

The authoritative simulation. Not started.

It will be one long-running process. Browsers send orders over a WebSocket. The process replies with what that player is allowed to see, not with the whole map.

Single-player, co-op, and PvP are this same process. An AI opponent is another source of orders, limited to the same visibility as a player.
