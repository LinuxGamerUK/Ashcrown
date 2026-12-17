# client

The renderer. Milestone 2 draws the terrain and nothing else.

```
node client/serve.mjs
```

Then open the printed local address. `?seed=` picks the map. `?webgl` forces the WebGL 2 backend. Drag to orbit.

Three.js `WebGPURenderer` (WebGL 2 fallback included). It draws terrain from the seed. It does not simulate, pathfind, or decide combat. There are no units and no buildings yet.

Custom materials, when they exist, are written in TSL. ShaderMaterial does not run on this renderer. The terrain uses vertex colours on a basic material, so no custom shader yet.
