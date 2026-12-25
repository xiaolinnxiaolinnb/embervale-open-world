// Embervale game loop: movement on foot and by cart, the five-landmark
// Sun-Seed Road quest, villagers, animals, fireflies and the day cycle.
import { Input } from "./input.js";
import { ValleyAudio } from "./audio.js";
import { drawScene, daylightOf } from "./render-world.js";
import { drawHud } from "./hud.js";
import {
  ANIMALS, LANDMARKS, VILLAGERS, VILLAGES, WORLD,
  buildScenery, distanceToRoad, inLake,
} from "./world-data.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const titleCard = document.getElementById("title-card");
const toast = document.getElementById("toast");
const input = new Input(canvas);
const audio = new ValleyAudio();

const state = {
  started: false,
  time: 0,
  dayPhase: 0.30,
  player: { x: 470, z: 1385 },
  playerSpeed: 0,
  walkCycle: 0,
  yaw: -0.85,
  pitch: 0.12,
  cameraDist: 148,
  cart: { x: 512, z: 1418 },
  cartSpeed: 0,
  cartWheel: 0,
  inCart: false,
  stamina: 1,
  questIndex: 0,
  planted: new Set(),
  fireflyCount: 0,
  collectedFireflies: new Set(),
  scenery: buildScenery(),
  villagers: VILLAGERS.map((v) => ({ ...v, homeX: v.x, homeZ: v.z, wander: Math.random() * 9 })),
  animals: ANIMALS.map((a) => ({ ...a, homeX: a.x, homeZ: a.z, wander: Math.random() * 9 })),
  mapOpen: false,
  prompt: "",
  nearestPlace: "Emberford",
  victoryAt: 0,
  stepDistance: 0,
};

let toastTimer = 0;
function showToast(text, seconds = 4.2) {
  toast.textContent = text;
  toast.classList.add("show");
  toastTimer = seconds;
}

function startGame() {
  if (state.started) return;
  state.started = true;
  titleCard.classList.add("hidden");
  audio.start();
  showToast("Follow the lamp road north-west to Windmill Hill. Your cart waits beside you — press F to drive.");
}

document.getElementById("start").addEventListener("click", startGame);

// Staged views for the maker's screenshots: real game states, reached with
// ?scene=cover|cart|lake|shrine. Ordinary play never needs them.
function applyScene(name) {
  const scenes = {
    cover: { x: 545, z: 1325, yaw: -0.91, quest: 0, phase: 0.30, cart: [585, 1355] },
    cart: { x: 1210, z: 1085, yaw: -0.48, quest: 2, phase: 0.43, inCart: true },
    lake: { x: 975, z: 1245, yaw: 0.02, quest: 1, phase: 0.56, cart: [930, 1295] },
    shrine: { x: 2165, z: 475, yaw: -0.68, quest: 4, phase: 0.34, cart: [2080, 565] },
  };
  const scene = scenes[name];
  if (!scene) return;
  state.player.x = scene.x;
  state.player.z = scene.z;
  state.yaw = scene.yaw;
  state.questIndex = scene.quest;
  state.dayPhase = scene.phase;
  state.planted = new Set(LANDMARKS.slice(0, scene.quest).map((mark) => mark.id));
  state.inCart = Boolean(scene.inCart);
  if (scene.inCart) {
    state.cart.x = scene.x;
    state.cart.z = scene.z;
    state.cartSpeed = 150;
  } else if (scene.cart) {
    state.cart.x = scene.cart[0];
    state.cart.z = scene.cart[1];
  }
  state.started = true;
  titleCard.classList.add("hidden");
}

const params = new URLSearchParams(window.location.search);
if (params.get("scene")) applyScene(params.get("scene"));
if (params.get("play") === "1") {
  state.started = true;
  titleCard.classList.add("hidden");
}

function clampToWorld(body) {
  body.x = Math.max(55, Math.min(WORLD.width - 55, body.x));
  body.z = Math.max(55, Math.min(WORLD.depth - 55, body.z));
}

function pushOutOfBuildings(body) {
  const solids = [
    ...state.scenery.houses.map((h) => ({ x: h.x, z: h.z, r: 34 * h.s })),
    ...LANDMARKS.map((mark) => ({ x: mark.x, z: mark.z, r: 42 })),
  ];
  for (const solid of solids) {
    const dx = body.x - solid.x, dz = body.z - solid.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01 && dist < solid.r) {
      body.x = solid.x + (dx / dist) * solid.r;
      body.z = solid.z + (dz / dist) * solid.r;
    }
  }
}

function nearest(list, maxDist) {
  let best = null, bestDist = maxDist;
  for (const item of list) {
    const dist = Math.hypot(state.player.x - item.x, state.player.z - item.z);
    if (dist < bestDist) { best = item; bestDist = dist; }
  }
  return best ? { item: best, dist: bestDist } : null;
}

function updatePrompt() {
  const target = LANDMARKS[state.questIndex];
  const person = nearest(state.villagers, 92);
  const cartDist = Math.hypot(state.player.x - state.cart.x, state.player.z - state.cart.z);
  if (target && Math.hypot(state.player.x - target.x, state.player.z - target.z) < 118) {
    state.prompt = `Press E to plant a sun-seed at ${target.name}`;
  } else if (person) {
    state.prompt = `Press E to talk with ${person.item.name}`;
  } else if (!state.inCart && cartDist < 100) {
    state.prompt = "Press F to drive the seed cart";
  } else if (state.inCart) {
    state.prompt = "W drive · S brake · A/D steer · F step down";
  } else {
    state.prompt = "WASD move · drag to look · Shift run · F cart · M map · T wait";
  }
  let place = "the open road", best = 330;
  for (const spot of [...VILLAGES, ...LANDMARKS]) {
    const dist = Math.hypot(state.player.x - spot.x, state.player.z - spot.z);
    if (dist < best) { best = dist; place = spot.name; }
  }
  state.nearestPlace = place;
}

function interact() {
  const target = LANDMARKS[state.questIndex];
  if (target && Math.hypot(state.player.x - target.x, state.player.z - target.z) < 118) {
    state.planted.add(target.id);
    state.questIndex += 1;
    audio.chime(state.planted.size - 1);
    const next = LANDMARKS[state.questIndex];
    if (next) {
      showToast(`✿ ${target.name} wakes. Next: ${next.name}, ${Math.round(Math.hypot(next.x - state.player.x, next.z - state.player.z))} paces away. Follow the gold dashes on your map.`, 5.5);
    } else {
      state.victoryAt = state.time;
      showToast("✿ The Sky Shrine blooms. The whole valley glows — Embervale is yours to roam.", 7);
    }
    return;
  }
  const person = nearest(state.villagers, 92);
  if (person) {
    showToast(`${person.item.name}: “${person.item.line}”`, 5.5);
    audio.tone(660, 0.35, 0.06, "triangle");
  }
}

function toggleCart() {
  if (state.inCart) {
    state.inCart = false;
    state.cartSpeed = 0;
    state.player.x = state.cart.x + 34;
    state.player.z = state.cart.z + 20;
    showToast("You step down from the cart.");
    return;
  }
  const dist = Math.hypot(state.player.x - state.cart.x, state.player.z - state.cart.z);
  if (dist < 105) {
    state.inCart = true;
    state.player.x = state.cart.x;
    state.player.z = state.cart.z;
    showToast("Driving the seed cart. Roads are fast; long grass and water are not.");
    audio.tone(220, 0.4, 0.08, "triangle", 120);
  }
}

function updateOnFoot(dt) {
  const fx = Math.cos(state.yaw), fz = Math.sin(state.yaw);
  const rx = -Math.sin(state.yaw), rz = Math.cos(state.yaw);
  let mx = 0, mz = 0;
  if (input.down("w", "arrowup")) { mx += fx; mz += fz; }
  if (input.down("s", "arrowdown")) { mx -= fx; mz -= fz; }
  if (input.down("d", "arrowright")) { mx += rx; mz += rz; }
  if (input.down("a", "arrowleft")) { mx -= rx; mz -= rz; }
  const len = Math.hypot(mx, mz);
  const running = input.down("shift") && state.stamina > 0.03 && len > 0;
  let speed = running ? 218 : 124;
  if (inLake(state.player.x, state.player.z)) speed *= 0.45;
  else if (distanceToRoad(state.player.x, state.player.z) > 60) speed *= 0.88;
  state.stamina = Math.max(0, Math.min(1,
    state.stamina + (running ? -dt * 0.24 : dt * 0.16)));
  if (len > 0) {
    state.player.x += (mx / len) * speed * dt;
    state.player.z += (mz / len) * speed * dt;
    state.playerSpeed = speed;
    state.walkCycle += dt * (running ? 11.5 : 8.2);
    state.stepDistance += speed * dt;
    if (state.stepDistance > 52) {
      state.stepDistance = 0;
      if (inLake(state.player.x, state.player.z)) audio.splash();
      else audio.step();
    }
  } else {
    state.playerSpeed = 0;
  }
  clampToWorld(state.player);
  pushOutOfBuildings(state.player);
}

function updateCart(dt) {
  const onRoad = distanceToRoad(state.cart.x, state.cart.z) < 58;
  const maxSpeed = onRoad ? 355 : 205;
  if (input.down("w", "arrowup")) state.cartSpeed += 215 * dt;
  else if (input.down("s", "arrowdown")) state.cartSpeed -= 265 * dt;
  else state.cartSpeed *= Math.pow(0.42, dt);
  if (inLake(state.cart.x, state.cart.z)) state.cartSpeed *= Math.pow(0.16, dt);
  state.cartSpeed = Math.max(-95, Math.min(maxSpeed, state.cartSpeed));
  const steer = (input.down("a", "arrowleft") ? -1 : 0) + (input.down("d", "arrowright") ? 1 : 0);
  if (Math.abs(state.cartSpeed) > 6) {
    state.yaw += steer * dt * 1.25 * Math.sign(state.cartSpeed)
      * Math.min(1, Math.abs(state.cartSpeed) / 150);
  }
  state.cart.x += Math.cos(state.yaw) * state.cartSpeed * dt;
  state.cart.z += Math.sin(state.yaw) * state.cartSpeed * dt;
  clampToWorld(state.cart);
  pushOutOfBuildings(state.cart);
  state.player.x = state.cart.x;
  state.player.z = state.cart.z;
  state.playerSpeed = Math.abs(state.cartSpeed);
  state.cartWheel += (state.cartSpeed * dt) / 11;
  state.stamina = Math.min(1, state.stamina + dt * 0.1);
}

function updateFolkAndAnimals(dt) {
  for (const person of state.villagers) {
    person.wander += dt;
    person.x = person.homeX + Math.sin(person.wander * 0.16) * 34;
    person.z = person.homeZ + Math.cos(person.wander * 0.13) * 24;
  }
  for (const animal of state.animals) {
    animal.wander += dt;
    const dx = animal.x - state.player.x, dz = animal.z - state.player.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 150 && state.playerSpeed > 60) {
      animal.x += (dx / Math.max(1, dist)) * 92 * dt;
      animal.z += (dz / Math.max(1, dist)) * 92 * dt;
    } else {
      animal.x += Math.sin(animal.wander * 0.21) * 13 * dt;
      animal.z += Math.cos(animal.wander * 0.17) * 13 * dt;
      animal.x += (animal.homeX - animal.x) * dt * 0.03;
      animal.z += (animal.homeZ - animal.z) * dt * 0.03;
    }
    clampToWorld(animal);
  }
}

function collectFireflies() {
  if (daylightOf(state.dayPhase) > 0.62) return;
  state.scenery.fireflies.forEach((fly, i) => {
    if (state.collectedFireflies.has(i)) return;
    if (Math.hypot(state.player.x - fly.x, state.player.z - fly.z) < 58) {
      state.collectedFireflies.add(i);
      state.fireflyCount += 1;
      audio.chime(state.fireflyCount);
      showToast(`✦ Firefly gathered (${state.fireflyCount}/12). It rides in your seed pouch.`, 3.4);
    }
  });
}

function update(dt) {
  state.time += dt;
  state.dayPhase = (state.dayPhase + dt / 330) % 1;
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toast.classList.remove("show");
  }
  if (!state.started) {
    state.yaw += dt * 0.045; // slow title pan over Emberford
    return;
  }
  state.yaw += input.lookDelta;
  state.pitch = Math.max(-0.12, Math.min(0.48, state.pitch + input.pitchDelta));
  if (input.down("q")) state.yaw -= dt * 1.7;
  state.cameraDist = Math.max(96, Math.min(196, state.cameraDist + (input.zoomDelta || 0) * 9));
  if (input.tapped("m")) state.mapOpen = !state.mapOpen;
  if (input.tapped("f")) toggleCart();
  if (input.tapped("e")) interact();
  if (input.tapped("t")) {
    state.dayPhase = (state.dayPhase + 0.16) % 1;
    showToast("You wait a while and watch the valley light change.");
  }
  if (input.tapped("n")) showToast(audio.toggleMute() ? "Sound off." : "Sound on.");
  if (input.tapped("enter")) startGame();
  if (!state.mapOpen) {
    if (state.inCart) updateCart(dt);
    else updateOnFoot(dt);
  } else {
    state.playerSpeed = 0;
  }
  updateFolkAndAnimals(dt);
  collectFireflies();
  updatePrompt();
  audio.update(state.time, daylightOf(state.dayPhase));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, state);
  if (state.started) drawHud(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
