// Embervale's geography: one hand-placed valley, generated dressing, and the
// five-stop Sun-Seed Road that gives the open world its main route.

export const WORLD = { width: 2600, depth: 1900 };

export const LANDMARKS = [
  { id: "windmill", name: "Windmill Hill", x: 760, z: 1060, kind: "windmill",
    task: "Plant a sun-seed by the turning sails", color: "#f4c95d" },
  { id: "lighthouse", name: "Lake Lumen Light", x: 1320, z: 1260, kind: "lighthouse",
    task: "Wake the light over Lake Lumen", color: "#7fd4e8" },
  { id: "observatory", name: "Pine Observatory", x: 1640, z: 740, kind: "observatory",
    task: "Carry the seed to the star dome", color: "#b9a7e8" },
  { id: "ruins", name: "Ruins of Aurel", x: 2070, z: 1010, kind: "ruins",
    task: "Set a seed among the old arches", color: "#ef9b62" },
  { id: "shrine", name: "Sky Shrine", x: 2260, z: 360, kind: "shrine",
    task: "Finish the road at the Sky Shrine", color: "#ffffff" },
];

export const VILLAGES = [
  { name: "Emberford", x: 420, z: 1430, houses: 9, roof: "#b5543c" },
  { name: "Mossbank", x: 1040, z: 860, houses: 6, roof: "#4d7a52" },
  { name: "Dunewick", x: 1960, z: 1240, houses: 6, roof: "#c98a45" },
];

// The road is a route, not decoration: it links every quest stop and village.
export const ROAD = [
  [300, 1560], [420, 1430], [560, 1300], [760, 1060], [940, 1010],
  [1040, 860], [1160, 1030], [1320, 1260], [1460, 1040], [1640, 740],
  [1840, 820], [2070, 1010], [2180, 700], [2260, 360], [2380, 300],
];
export const ROAD_BRANCHES = [
  [[1040, 860], [880, 650], [760, 430]],
  [[1460, 1040], [1640, 1260], [1960, 1240], [2070, 1010]],
  [[420, 1430], [330, 1180], [420, 920]],
];

export const LAKE = { x: 1240, z: 1430, rx: 430, rz: 230 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  const x = ax + dx * t, z = az + dz * t;
  return Math.hypot(px - x, pz - z);
}

export function distanceToRoad(x, z) {
  let best = Infinity;
  const lines = [ROAD, ...ROAD_BRANCHES];
  for (const line of lines) {
    for (let i = 0; i < line.length - 1; i++) {
      const d = distanceToSegment(x, z, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

export function inLake(x, z, pad = 0) {
  const dx = (x - LAKE.x) / (LAKE.rx + pad);
  const dz = (z - LAKE.z) / (LAKE.rz + pad);
  return dx * dx + dz * dz < 1;
}

// Rolling ground with a mountain rim; flattened near the road so the route
// reads as a travelled way and the cart can actually follow it.
export function heightAt(x, z) {
  let h = 14 * Math.sin(x * 0.004) * Math.cos(z * 0.005)
        + 9 * Math.sin((x + z) * 0.007)
        + 5 * Math.cos(x * 0.013 - z * 0.009);
  const rim = Math.max(0, 190 - Math.min(x, z, WORLD.width - x, WORLD.depth - z));
  h += rim * rim * 0.0011;
  const summit = Math.hypot(x - 2260, z - 360);
  h += Math.max(0, 520 - summit) * 0.16;
  if (inLake(x, z, 60)) h = Math.min(h, -4);
  const road = distanceToRoad(x, z);
  if (road < 90) h *= 0.25 + 0.75 * (road / 90);
  return h;
}

export function biomeAt(x, z) {
  if (inLake(x, z)) return "water";
  if (z < 300 || heightAt(x, z) > 80) return "snow";
  if (x > 1830 && z > 640) return "desert";
  if (x > 850 && x < 1850 && z > 430 && z < 1080) return "forest";
  if (inLake(x, z, 90)) return "shore";
  return "meadow";
}

function scatter(rand, count, accept) {
  const out = [];
  let guard = count * 30;
  while (out.length < count && guard-- > 0) {
    const x = 90 + rand() * (WORLD.width - 180);
    const z = 90 + rand() * (WORLD.depth - 180);
    if (accept(x, z)) out.push({ x, z, s: 0.75 + rand() * 0.7, r: rand() * Math.PI * 2 });
  }
  return out;
}

export function buildScenery() {
  const rand = mulberry(20261224);
  const clear = (x, z) => !inLake(x, z, 24) && distanceToRoad(x, z) > 42
    && LANDMARKS.every((l) => Math.hypot(x - l.x, z - l.z) > 95)
    && VILLAGES.every((v) => Math.hypot(x - v.x, z - v.z) > 105);
  const trees = scatter(rand, 460, (x, z) => clear(x, z) && biomeAt(x, z) !== "desert");
  const pines = trees.filter((t) => biomeAt(t.x, t.z) === "forest" || t.z < 620);
  const leafy = trees.filter((t) => !pines.includes(t));
  const cacti = scatter(rand, 70, (x, z) => clear(x, z) && biomeAt(x, z) === "desert");
  const rocks = scatter(rand, 150, (x, z) => !inLake(x, z, 8) && distanceToRoad(x, z) > 30);
  const flowers = scatter(rand, 320, (x, z) => clear(x, z) && biomeAt(x, z) === "meadow");
  const houses = [];
  for (const village of VILLAGES) {
    for (let i = 0; i < village.houses; i++) {
      const a = (i / village.houses) * Math.PI * 2 + rand() * 0.5;
      const d = 62 + rand() * 78;
      houses.push({
        x: village.x + Math.cos(a) * d, z: village.z + Math.sin(a) * d * 0.78,
        s: 0.85 + rand() * 0.45, r: rand() * 0.7 - 0.35, roof: village.roof,
        wall: ["#f2dfba", "#e8cfa8", "#f6ecd4", "#dfc49c"][i % 4],
      });
    }
  }
  const lamps = [];
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1];
    const steps = Math.floor(Math.hypot(bx - ax, bz - az) / 150);
    for (let s = 1; s <= steps; s++) {
      const t = s / (steps + 1);
      lamps.push({ x: ax + (bx - ax) * t + 26, z: az + (bz - az) * t + 18, s: 1, r: 0 });
    }
  }
  const fireflies = scatter(rand, 36, (x, z) => !inLake(x, z) && z > 500);
  return { pines, leafy, cacti, rocks, flowers, houses, lamps, fireflies };
}

export const VILLAGERS = [
  { name: "Mara the baker", x: 455, z: 1395, coat: "#b5543c",
    line: "Follow the lamp road north. The windmill keeper loves a sunrise seed." },
  { name: "Old Fen", x: 385, z: 1470, coat: "#4d6a8a",
    line: "Your cart is faster on the road than in the long grass, mind." },
  { name: "Sella of Mossbank", x: 1075, z: 830, coat: "#4d7a52",
    line: "Deer gather east of Mossbank at dawn. Walk softly and they stay." },
  { name: "Tam the ferryman", x: 1245, z: 1215, coat: "#8a6a3b",
    line: "Lake Lumen is shallow at the shore, but the light keeps boats honest." },
  { name: "Ivo the stargazer", x: 1605, z: 785, coat: "#5b4d8a",
    line: "From the observatory steps you can see the shrine snow. Almost there." },
  { name: "Nia of Dunewick", x: 1995, z: 1205, coat: "#c98a45",
    line: "The Aurel arches hum when the desert wind turns. Listen on your way." },
];

export const ANIMALS = [
  { kind: "deer", x: 1180, z: 700 }, { kind: "deer", x: 1240, z: 760 },
  { kind: "deer", x: 640, z: 1130 }, { kind: "rabbit", x: 560, z: 1160 },
  { kind: "rabbit", x: 1510, z: 920 }, { kind: "goat", x: 2140, z: 520 },
  { kind: "goat", x: 2050, z: 430 }, { kind: "deer", x: 1740, z: 1120 },
];
