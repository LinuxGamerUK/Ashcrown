import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { generateMap, SeedRejected } from "/sim/src/map.mjs";
import {
  keepInside,
  nearestSocket,
  placeHearth,
  PlacementRejected,
} from "/sim/src/accord.mjs";
import { blocksOf, hasShelter, placeBuilding } from "/sim/src/buildings.mjs";
import { buildTerrainGeometry } from "./terrain.mjs";
import { createPerson, stepPerson, plotAt } from "/sim/src/person.mjs";
import { createStalker, stepCombat } from "/sim/src/beast.mjs";

const status = document.querySelector("#status");
const params = new URLSearchParams(location.search);
const seed = params.get("seed") || "ashcrown";
const SOCKET_CLICK = 6;

try {
  const map = generateMap(seed);
  const built = buildTerrainGeometry(map);
  let hearth = placeHearth(map, 0);
  let stakes = [];
  let tool = "stake";
  let person = createPerson(hearth);
  let plot = plotAt(map, hearth);
  let beast = createStalker(map, hearth);
  let order = null;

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

  const terrain = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ vertexColors: true }),
  );
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14110e);
  scene.add(terrain);

  const markers = new THREE.Group();
  scene.add(markers);

  function ground(x, y, lift) {
    const i = y * map.size + x;
    const h = map.layers.water[i] ? map.rules.seaLevel : map.layers.height[i];
    return new THREE.Vector3(
      x - map.size / 2,
      (h / 255) * built.heightScale + lift,
      y - map.size / 2,
    );
  }

  function post(x, y, height, color) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, height, 1.4),
      new THREE.MeshBasicMaterial({ color }),
    );
    const at = ground(x, y, height / 2);
    mesh.position.copy(at);
    return mesh;
  }

  function redraw() {
    markers.clear();
    for (const site of map.sockets) {
      const active = site.id === hearth.socketId;
      markers.add(post(site.x, site.y, active ? 14 : 5, active ? 0xf0c36a : 0x8a7a62));
    }
    for (const building of stakes) {
      if (building.kind === "wall") {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.1, 0.7),
          new THREE.MeshBasicMaterial({ color: 0xb7b1a6 }),
        );
        const at = ground(building.x, building.y, 0.55);
        slab.position.copy(at);
        markers.add(slab);
      } else if (building.kind === "shelter") {
        markers.add(post(building.x, building.y, 7, 0x8f5a3c));
      } else {
        markers.add(post(building.x, building.y, 3, 0xd7d2c8));
      }
    }
    const segments = 96;
    const positions = new Float32Array(segments * 6);
    const indices = [];
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const cx = Math.cos(angle);
      const sy = Math.sin(angle);
      for (const [slot, radius] of [[0, hearth.radius - 0.7], [1, hearth.radius]]) {
        const gx = Math.max(0, Math.min(map.size - 1, Math.round(hearth.x + cx * radius)));
        const gy = Math.max(0, Math.min(map.size - 1, Math.round(hearth.y + sy * radius)));
        const at = ground(gx, gy, 1.6);
        const o = (i * 2 + slot) * 3;
        positions[o] = at.x;
        positions[o + 1] = at.y;
        positions[o + 2] = at.z;
      }
      const a = i * 2;
      const b = a + 1;
      const c = ((i + 1) % segments) * 2;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    ringGeo.setIndex(indices);
    markers.add(new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xf0c36a, side: THREE.DoubleSide }),
    ));
    writeStatus();
  }

  function writeStatus(extra) {
    if (!person.alive) {
      status.textContent = `${seed} · died of ${person.cause}`;
      return;
    }
    const job = person.carrying ? "carrying" : "hauling";
    const note = extra ? ` · ${extra}` : "";
    status.textContent = `${seed} · food ${person.food} · rest ${person.rest} · warmth ${person.warmth} · signal ${person.signal} · hp ${person.health} · crop ${plot.growth} · stalker ${beast.alive ? beast.health : "dead"} · ${order ? "out" : job} · ${tool}${note}`;
  }

  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
  camera.position.set(160, 130, 160);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 6, 0);
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;

  renderer.domElement.addEventListener("contextmenu", (event) => event.preventDefault());
  renderer.domElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 2) return;
    down = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (event.button !== 2 || !down) return;
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    down = null;
    if (moved > 5) return;
    pointer.x = (event.clientX / innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObject(terrain)[0];
    if (!hit) return;
    const x = Math.round(hit.point.x + map.size / 2);
    const y = Math.round(hit.point.z + map.size / 2);
    const socket = nearestSocket(map, x, y, SOCKET_CLICK);
    if (socket) {
      hearth = placeHearth(map, socket.id);
      stakes = keepInside(hearth, stakes);
      plot = plotAt(map, hearth, plot.growth);
      order = null;
      redraw();
      placePlotMesh();
      placeOrderMesh();
      return;
    }
    try {
      stakes = placeBuilding(hearth, stakes, x, y, tool, plot);
      redraw();
    } catch (err) {
      if (err instanceof PlacementRejected && err.message === "outside the hearth") {
        order = { x, y };
        placeOrderMesh();
        writeStatus();
      } else if (err instanceof PlacementRejected) {
        status.textContent = err.message;
      }
    }
  });

  const personMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3.2, 1.1),
    new THREE.MeshBasicMaterial({ color: 0x9fd4ff }),
  );
  const plotMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.35, 2.4),
    new THREE.MeshBasicMaterial({ color: 0x6b542c }),
  );
  scene.add(personMesh);
  scene.add(plotMesh);
  const beastMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.4, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xc45b4a }),
  );
  scene.add(beastMesh);
  const orderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 6, 0.6),
    new THREE.MeshBasicMaterial({ color: 0xd27bff }),
  );
  orderMesh.visible = false;
  scene.add(orderMesh);

  function placeOrderMesh() {
    orderMesh.visible = Boolean(order);
    if (!order) return;
    orderMesh.position.copy(ground(order.x, order.y, 3));
  }

  function placeBeastMesh() {
    const at = ground(beast.x, beast.y, beast.alive ? 1.2 : 0.3);
    beastMesh.position.copy(at);
    beastMesh.scale.y = beast.alive ? 1 : 0.25;
    beastMesh.material.color.setHex(beast.alive ? 0xc45b4a : 0x6a625c);
  }

  function placePersonMesh() {
    const at = ground(person.x, person.y, person.alive ? 1.6 : 0.4);
    personMesh.position.copy(at);
    personMesh.scale.y = person.alive ? 1 : 0.35;
  }

  function placePlotMesh() {
    const at = ground(plot.x, plot.y, 0.25);
    plotMesh.position.copy(at);
    const ripe = plot.growth / 100;
    plotMesh.material.color.setRGB(0.42 - ripe * 0.2, 0.33 + ripe * 0.35, 0.16);
  }

  const life = setInterval(() => {
    if (!person.alive) {
      clearInterval(life);
      return;
    }
    ({ person, plot, order } = stepPerson(person, hearth, plot, {
      blocks: blocksOf(stakes),
      shelter: hasShelter(stakes),
      order,
    }));
    if (person.alive && beast.alive) {
      ({ person, beast } = stepCombat(person, beast, hearth, blocksOf(stakes)));
    }
    placePersonMesh();
    placeBeastMesh();
    placeOrderMesh();
    placePlotMesh();
    writeStatus();
  }, 250);

  addEventListener("keydown", (event) => {
    if (event.key === "1") tool = "stake";
    if (event.key === "2") tool = "shelter";
    if (event.key === "3") tool = "wall";
    writeStatus();
  });

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  redraw();
  placePersonMesh();
  placePlotMesh();
  placeBeastMesh();
  placeOrderMesh();
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
} catch (err) {
  status.textContent = err instanceof SeedRejected ? err.message : "terrain failed";
}
