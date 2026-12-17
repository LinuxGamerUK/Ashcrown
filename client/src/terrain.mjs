// Grid to buffers. No renderer here, so the tests do not need a GPU.

export function buildTerrainGeometry(map, heightScale = 28) {
  const size = map.size;
  const sea = map.rules.seaLevel;
  const positions = new Float32Array(size * size * 3);
  const colors = new Float32Array(size * size * 3);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const water = map.layers.water[i] === 1;
      const h = water ? sea : map.layers.height[i];
      const o = i * 3;
      positions[o] = x - size / 2;
      positions[o + 1] = (h / 255) * heightScale;
      positions[o + 2] = y - size / 2;
      if (water) {
        colors[o] = 0.18;
        colors[o + 1] = 0.28;
        colors[o + 2] = 0.34;
      } else {
        const fertile = map.layers.fertility[i] / 255;
        colors[o] = 0.34 - fertile * 0.12;
        colors[o + 1] = 0.28 + fertile * 0.22;
        colors[o + 2] = 0.18;
      }
    }
  }

  const quads = (size - 1) * (size - 1);
  const indices = new Uint32Array(quads * 6);
  let w = 0;
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const a = y * size + x;
      const b = a + 1;
      const c = a + size;
      const d = c + 1;
      indices[w++] = a;
      indices[w++] = c;
      indices[w++] = b;
      indices[w++] = b;
      indices[w++] = c;
      indices[w++] = d;
    }
  }

  return { positions, colors, indices, size, heightScale };
}
