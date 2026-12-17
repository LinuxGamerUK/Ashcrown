# client

The renderer. Milestone 2 draws the terrain and nothing else.

```
node client/serve.mjs
```

Then open the printed local address. `?seed=` picks the map. `?webgl` forces the WebGL 2 backend. Drag with the left mouse button to orbit. Right-click a socket post to move the hearth. Right-click inside its ring to place a stake. A right-click outside the ring is refused. The blue figure is one person. The flat patch is a crop: it grows inside the ring, they cut it when it is ripe, and they eat it at the hearth. Keys 1, 2, and 3 choose a stake, a shelter, or a wall before the right-click. A wall is a low slab the person walks around. The shelter is the brown building, and only one can stand. A red stalker circles outside the ring. It comes in only if the person is already outside, and then both lose health.

Three.js `WebGPURenderer` (WebGL 2 fallback included). It draws the terrain, the ten start posts, the hearth ring, the buildings, the person, and the stalker. It does not pathfind. The simulation decides the fight.

Custom materials, when they exist, are written in TSL. ShaderMaterial does not run on this renderer. The terrain uses vertex colours on a basic material, so no custom shader yet.
