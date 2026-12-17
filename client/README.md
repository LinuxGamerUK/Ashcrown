# client

The renderer.

```
node client/serve.mjs
```

Then open the printed local address. `?seed=` picks the map. `?webgl` forces the WebGL 2 backend. Left-drag orbits. Right-click a start socket to move the hearth. Right-click inside the ring to place the selected building (keys 1, 2, and 3 are stake, shelter, wall). Right-click outside the ring to send the person. The Parish blockout is on the hearth, the person, the crop, the buildings, and the stalker.

Three.js `WebGPURenderer` (WebGL 2 fallback included). It draws what the simulation already decided.

Custom materials, when they exist, are written in TSL. ShaderMaterial does not run on this renderer. The terrain uses vertex colours on a basic material, so no custom shader yet.
