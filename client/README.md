# client

The renderer. Not started.

Three.js `WebGPURenderer` (WebGL 2 fallback included). It draws terrain, units, and fog from server snapshots. It does not simulate, pathfind, or decide combat.

Custom materials, when they exist, are written in TSL. ShaderMaterial does not run on this renderer.
