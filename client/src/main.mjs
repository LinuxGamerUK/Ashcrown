import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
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
import { capture, restore, SaveRejected } from "/sim/src/save.mjs";
import { createStalker, stepCombat } from "/sim/src/beast.mjs";
import { claimHearth, createRival, stepRival } from "/sim/src/opponent.mjs";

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
  let rival = createRival(map, 1);
  rival.buildings = map.sockets.find((site) => site.id === 1).camp.map((building) => ({ ...building }));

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
  scene.add(new THREE.HemisphereLight(0xffe2c4, 0x243040, 0.95));
  const sun = new THREE.DirectionalLight(0xffd7b0, 1.45);
  sun.position.set(80, 140, 30);
  scene.add(sun);

  const kits = {};
  const loader = new GLTFLoader();
  const jobs = [];
  for (const name of ["hearth", "person", "stalker", "crop", "wall", "shelter", "stake"]) {
    jobs.push(loader.loadAsync(`/art/export/glb/f01/${name}.glb`).then((gltf) => {
      kits[name] = gltf.scene;
    }));
  }
  for (let id = 2; id <= 10; id++) {
    const fid = `f${String(id).padStart(2, "0")}`;
    for (const name of ["hearth", "person", "wall", "shelter", "stake", "crop"]) {
      jobs.push(loader.loadAsync(`/art/export/glb/${fid}/${name}.glb`).then((gltf) => {
        kits[`${fid}-${name}`] = gltf.scene;
      }));
    }
  }
  for (const name of ["hull", "relay", "silo", "scrub", "rock"]) {
    jobs.push(loader.loadAsync(`/art/export/glb/world/${name}.glb`).then((gltf) => {
      kits[name] = gltf.scene;
    }));
  }
  await Promise.all(jobs);

  function kit(name) {
    return kits[name].clone(true);
  }

  const props = new THREE.Group();
  scene.add(props);
  function drop(name, x, y) {
    const model = kit(name);
    model.position.copy(ground(x, y, 0));
    model.rotation.y = ((x * 13 + y * 7) % 63) / 10;
    props.add(model);
  }
  for (const wreck of map.wrecks) drop(wreck.kind, wreck.x, wreck.y);
  for (const stone of map.stones) drop("rock", stone.x, stone.y);
  for (const grove of map.groves) drop("scrub", grove.x, grove.y);
  for (const animal of map.wildlife) {
    if (animal.kind === "grazer") drop("scrub", animal.x, animal.y);
    else if (animal.kind === "burrower") drop("rock", animal.x, animal.y);
  }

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
      const fid = `f${String(site.id + 1).padStart(2, "0")}`;
      const key = site.id === 0 ? "hearth" : `${fid}-hearth`;
      const model = kit(key);
      model.position.copy(ground(site.x, site.y, 0));
      markers.add(model);
      for (const building of site.camp) {
        const builtKey = site.id === 0 ? building.kind : `${fid}-${building.kind}`;
        const piece = kit(builtKey);
        piece.position.copy(ground(building.x, building.y, 0));
        markers.add(piece);
      }
    }
    for (const building of stakes) {
      const kind = building.kind === "wall" || building.kind === "shelter" ? building.kind : "stake";
      const model = kit(kind);
      model.position.copy(ground(building.x, building.y, 0));
      markers.add(model);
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
      try {
        hearth = claimHearth(map, socket.id, [rival.hearth.socketId]);
      } catch (err) {
        if (err instanceof PlacementRejected) status.textContent = err.message;
        return;
      }
      stakes = keepInside(hearth, stakes);
      plot = plotAt(map, hearth, plot.growth);
      order = null;
      redraw();
      placePlotMesh();
      placeOrderMesh();
      return;
    }
    try {
      const occupied = stakes.concat(map.sockets.flatMap((site) => site.camp));
      const next = placeBuilding(hearth, occupied, x, y, tool, plot);
      stakes = stakes.concat(next[next.length - 1]);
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

  const personMesh = kit("person");
  const plotMesh = kit("crop");
  scene.add(personMesh);
  scene.add(plotMesh);
  const beastMesh = kit("stalker");
  scene.add(beastMesh);
  const rivalMesh = kit("f02-person");
  const rivalPlot = kit("crop");
  scene.add(rivalMesh);
  scene.add(rivalPlot);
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
    beastMesh.position.copy(ground(beast.x, beast.y, 0));
    beastMesh.scale.y = beast.alive ? 1 : 0.2;
  }

  function placePersonMesh() {
    personMesh.position.copy(ground(person.x, person.y, 0));
    personMesh.scale.y = person.alive ? 1 : 0.35;
  }

  function placeRivalMesh() {
    rivalMesh.position.copy(ground(rival.person.x, rival.person.y, 0));
    rivalMesh.scale.y = rival.person.alive ? 1 : 0.35;
    rivalPlot.position.copy(ground(rival.plot.x, rival.plot.y, 0));
    rivalPlot.scale.y = 0.3 + (rival.plot.growth / 100) * 0.7;
  }

  function placePlotMesh() {
    plotMesh.position.copy(ground(plot.x, plot.y, 0));
    plotMesh.scale.y = 0.3 + (plot.growth / 100) * 0.7;
  }

  function worldBlocks(x, y) {
    if (blocksOf(stakes)(x, y)) return true;
    for (const site of map.sockets) {
      for (const building of site.camp) {
        if (building.kind === "wall" && building.x === x && building.y === y) return true;
      }
    }
    return false;
  }

  function worldShelter() {
    if (hasShelter(stakes)) return true;
    const site = map.sockets.find((entry) => entry.id === hearth.socketId);
    return site.camp.some((building) => building.kind === "shelter");
  }

  const life = setInterval(() => {
    if (person.alive) {
      ({ person, plot, order } = stepPerson(person, hearth, plot, {
        blocks: worldBlocks,
        shelter: worldShelter(),
        order,
      }));
      if (person.alive && beast.alive) {
        ({ person, beast } = stepCombat(person, beast, hearth, worldBlocks));
      }
    }
    if (rival.person.alive) rival = stepRival(rival);
    placePersonMesh();
    placeRivalMesh();
    placeBeastMesh();
    placeOrderMesh();
    placePlotMesh();
    writeStatus();
  }, 250);

  addEventListener("keydown", (event) => {
    if (event.key === "1") tool = "stake";
    if (event.key === "2") tool = "shelter";
    if (event.key === "3") tool = "wall";
    if (event.key === "s" || event.key === "S") {
      const snap = capture({ seed, hearth, buildings: stakes, person, plot, beast, order });
      localStorage.setItem(`ashcrown:${seed}`, JSON.stringify(snap));
      writeStatus("saved");
      return;
    }
    if (event.key === "l" || event.key === "L") {
      try {
        const raw = localStorage.getItem(`ashcrown:${seed}`);
        if (!raw) {
          writeStatus("nothing saved");
          return;
        }
        const back = restore(map, JSON.parse(raw));
        hearth = back.hearth;
        stakes = back.buildings;
        person = back.person;
        plot = back.plot;
        beast = back.beast;
        order = back.order;
        redraw();
        placePersonMesh();
        placePlotMesh();
        placeBeastMesh();
        placeOrderMesh();
        writeStatus("loaded");
      } catch (err) {
        status.textContent = err instanceof SaveRejected ? err.message : "save could not be read";
      }
      return;
    }
    writeStatus();
  });

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  redraw();
  placePersonMesh();
  placeRivalMesh();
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
