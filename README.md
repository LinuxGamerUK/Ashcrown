# Ashcrown

A slow browser RTS. You build a homestead on a procedural map, keep a small group of people alive, and only then find out whether the other homesteads are a worse problem than the world.

Up to ten players. Solo, co-op, and PvP use the same simulation. Factions are data, not skins. Art in this repository is original.

What runs: a map seed, and a local page that draws that terrain.

```
node --test
node sim/bin/map.mjs --seed ashcrown
node client/serve.mjs
```

The page listens on localhost only. A seed that cannot place ten homes is rejected. Grids are not printed unless you pass `--full`, and that file is gitignored.

## Layout

Everything for this project lives in this repository.

| Path | What it is |
|---|---|
| `sim/` | Authoritative simulation. Clients send orders. This process is truth. |
| `client/` | Three.js renderer. It draws state and does not decide it. |
| `shared/` | Map and faction data read by both sides. |
| `art/` | Blender sources and the glTF exports. Final meshes are made by hand. |
| `docs/` | Roadmap and the teardown contract. |

A hosted test, when one exists, is a separate container and a separate data directory. It does not share a folder, a database, or a process with any other application. See `docs/TEARDOWN.md`.

## Stack

- Client: Three.js `WebGPURenderer`, with the WebGL 2 fallback that renderer already has.
- Simulation: one long-running process. Browsers talk to it over a WebSocket and never write positions.
- Art: Blender, one `.glb` per placeable, one shared palette.

## License

MIT. See `LICENSE`.
