# client

The renderer. Milestone 2 draws the terrain and nothing else.

```
node client/serve.mjs
```

Then open the printed local address. `?seed=` picks the map. `?webgl` forces the WebGL 2 backend. Drag with the left mouse button to orbit. Right-click a socket post to move the hearth. Right-click inside its ring to place a stake. A right-click outside the ring is refused. The blue figure is one person. They haul food to the hearth. The status line is food, rest, and warmth.

Three.js `WebGPURenderer` (WebGL 2 fallback included). It draws the terrain, the ten start posts, the hearth ring, and stakes. It does not simulate, pathfind, or decide combat.

Custom materials, when they exist, are written in TSL. ShaderMaterial does not run on this renderer. The terrain uses vertex colours on a basic material, so no custom shader yet.
