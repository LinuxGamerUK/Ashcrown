import { writeFileSync } from "node:fs";
import { SeedRejected, generateMap, summarise } from "../src/map.mjs";

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  if (i === -1) return fallback;
  return process.argv[i + 1];
}

const seed = arg("--seed", "ashcrown");
const full = arg("--full", "");

try {
  const map = generateMap(seed);
  const summary = summarise(map);
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  if (full) {
    const payload = {
      ...summary,
      layers: {
        encoding: "row-major uint8 base64",
        height: Buffer.from(map.layers.height).toString("base64"),
        water: Buffer.from(map.layers.water).toString("base64"),
        fertility: Buffer.from(map.layers.fertility).toString("base64"),
      },
      wrecks: map.wrecks,
      wildlife: map.wildlife,
    };
    writeFileSync(full, `${JSON.stringify(payload)}\n`);
  }
} catch (err) {
  if (err instanceof SeedRejected) {
    process.stderr.write(`${err.message}\n`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
