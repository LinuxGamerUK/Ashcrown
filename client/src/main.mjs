import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { generateMap, SeedRejected } from "/sim/src/map.mjs";
import { buildTerrainGeometry } from "./terrain.mjs";

const status = document.querySelector("#status");
const params = new URLSearchParams(location.search);
const seed = params.get("seed") || "ashcrown";

try {
  const map = generateMap(seed);
  const built = buildTerrainGeometry(map);

  const renderer = new THREE.WebGPURenderer({
    antialias: true,
    forceWebGL: params.has("webgl"),
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  document.body.prepend(renderer.domElement);
  await renderer.init();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(built.positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(built.colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(built.indices, 1));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14110e);
  scene.add(new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true }),
  ));

  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
  camera.position.set(160, 130, 160);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 6, 0);
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  const water = map.layers.water.reduce((sum, cell) => sum + cell, 0);
  status.textContent = `${seed} · ${map.size}² · ${water} water · drag to look`;
} catch (err) {
  status.textContent = err instanceof SeedRejected ? err.message : "terrain failed";
}
