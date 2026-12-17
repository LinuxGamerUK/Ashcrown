# art

Original assets only. Nothing in here is copied from another game, and nothing generated is shipped as a final mesh.

```
art/palette/                  shared albedo
art/concepts/thumbnails/      sketches and references, never exported
art/source/kits/              reusable parts
art/source/factions/f01/      faction ids are assigned once and never renumbered
art/export/glb/               one .glb per placeable, same stem as the source
```

Blender builds `art/source/factions/f01/build.py` into `art/export/glb/f01/`. The first Parish kit is a blockout: hearth, person, crop, wall, shelter, stake, stalker. Flat colour, no textures yet. Triangle budgets are estimates until a scene is measured: a small unit 400–1,200, a building 800–3,000, a landmark about 5,000. One shared palette. No per-asset normal maps.
