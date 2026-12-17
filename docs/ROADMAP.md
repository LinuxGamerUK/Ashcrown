# Roadmap

Grey boxes until a match is worth playing. Ten factions are the end of the project, not the start. One faction exists until the engine survives a second faction that breaks its rules.

The seed always places ten start sockets. Fewer players occupy a subset. The server generates the map. The client only draws it.

1. Map, no graphics. A seed goes in. Height, water, fertility, wrecks, wildlife, and ten legal start sockets come out. A seed that cannot place ten sockets is rejected. Done: `node --test`.
2. A camera on that data. Terrain only. `node client/serve.mjs`, then open the local page. Drag to orbit.
3. One hearth, placed only in a start socket. Buildings do nothing outside its radius. Right-click a socket post to move the hearth. Right-click inside the ring to place a stake. A stake outside is refused.
4. One person, three needs (food, rest, warmth), one job (haul). The world can kill you with no enemy. The blue figure hauls a meal from the socket's food to the hearth. Hunger kills if the pile is empty. Cold kills outside the ring.
5. A food chain. Grow, harvest, eat. One crop inside the ring grows, is cut when ripe, and is eaten at the hearth. A crop outside the ring never grows, and hunger still kills.
6. A wall and a second building. Keys 1, 2, and 3 choose a stake, a shelter, or a wall. All three must stand inside the ring. One shelter. A wall is not a tile the person can cross. The shelter makes rest return faster at the hearth.
7. One hostile animal. Combat is a system before it is a faction. A red stalker circles outside the ring and will not enter while the person is home. If the person is outside and they meet, both lose health. Either can die of it.
8. Leaving home hurts. Food, warmth, and signal, not a timer that forbids combat. A right-click outside the ring sends the person there. Signal and warmth fall outside and recover inside. Low signal turns them back. The stalker can still meet them out there.
9. Save and load from the seed plus a snapshot. The map is not stored. S saves this seed in the browser. L loads it. A snapshot for another map, or a building outside the hearth, is refused.
10. An opponent that plays through the same fog as a player. A rival homesteads on another socket. Their step is not given the player, so they cannot see you. Their socket cannot be taken.
11. Two browsers, one match, one shared homestead.
12. PvP damage, and a reconnect that does not rewind the match.
13. First real art pass. One faction. Started: the Parish blockout is in the scene. Flat colour, no textures. Not finished.
14. A second faction that breaks a rule the first one relies on. The zone follows a moving home, or units go useless off a network.
15. The other eight factions, one at a time. Each socket starts with a shelter and a wall in that faction's kit, and scrub grows on the fertile ground outside the homes. Only the Parish kit was modelled by hand. The other nine buildings are still a shared blockout shape in their own colours. Not a finished faction.

Attacking is legal from the start, except while headquarters are still being placed: until every hearth is down, players cannot hurt each other or build inside someone else's home. The world is not part of that truce.

Threats scale with time, not with how much a player has stored. Losses buy a quieter stretch. Raids maim and leave.
