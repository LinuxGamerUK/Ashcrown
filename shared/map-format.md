# Map format

The simulation builds a map from a seed string. The same seed always builds the same map. A client never generates terrain.

`generateMap` returns ten start sockets, or it throws `SeedRejected`. A rejected seed is not a map.

## Layers

Square grid, 256 cells on a side. Each layer is row-major unsigned bytes, index `y * size + x`.

| Layer | Meaning |
|---|---|
| `height` | 0 to 255. |
| `water` | 1 where height is below sea level (112), otherwise 0. |
| `fertility` | 0 on water. Higher on low, flat land. |

## Homes

Ten sockets. Each home is a disk of radius 16. Disks are at least 8 cells apart at the edges. Every home has at least two exits onto buildable ground and exactly four food cells inside the disk. Buildable-cell counts across the ten disks stay within 28% of the richest disk.

Sockets are seats. A match with fewer than ten players uses a subset. The other sockets stay empty. The map does not change shape because someone did not connect.

## Outside the homes

24 wrecks and 12 wildlife dens, on land, outside every home disk plus the gap. Wreck kinds are `hull`, `relay`, `silo`. Wildlife kinds are `grazer`, `stalker`, `burrower`.

## Summary

The command line prints counts, the checksum, and the sockets. It does not print the grids. `--full <file>` writes the grids as base64. That file is generated output.
