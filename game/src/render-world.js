// Third-person valley renderer: a perspective ground mesh, a painted sky,
// and billboard landmarks/trees/houses sorted far-to-near. No assets.
import {
  WORLD, LANDMARKS, VILLAGES, biomeAt, distanceToRoad, heightAt,
} from "./world-data.js";
import { drawAnimal, drawCart, drawPlayer, drawVillager } from "./render-actors.js";

const CELL = 52;
const terrainCache = buildTerrainCache();

function buildTerrainCache() {
  const cells = [];
  for (let z = 0; z < WORLD.depth; z += CELL) {
    for (let x = 0; x < WORLD.width; x += CELL) {
      const cx = x + CELL / 2, cz = z + CELL / 2;
      cells.push({
        x, z, cx, cz,
        biome: biomeAt(cx, cz),
        road: distanceToRoad(cx, cz),
        shade: 0.92 + ((Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.16,
        corners: [
          [x, z, heightAt(x, z)], [x + CELL, z, heightAt(x + CELL, z)],
          [x + CELL, z + CELL, heightAt(x + CELL, z + CELL)], [x, z + CELL, heightAt(x, z + CELL)],
        ],
      });
    }
  }
  return cells;
}

export class Projector {
  constructor(state, width, height) {
    this.width = width;
    this.height = height;
    this.yaw = state.yaw;
    this.fx = Math.cos(state.yaw);
    this.fz = Math.sin(state.yaw);
    this.rx = -Math.sin(state.yaw);
    this.rz = Math.cos(state.yaw);
    const dist = state.cameraDist;
    this.camX = state.player.x - this.fx * dist;
    this.camZ = state.player.z - this.fz * dist;
    this.camH = heightAt(state.player.x, state.player.z) + 74 + state.pitch * 90;
    this.focal = width * 0.40;
    this.horizon = height * (0.38 + state.pitch * 0.35);
  }

  point(x, z, h = null) {
    const dx = x - this.camX, dz = z - this.camZ;
    const depth = dx * this.fx + dz * this.fz;
    const side = dx * this.rx + dz * this.rz;
    const ground = h === null ? heightAt(x, z) : h;
    return {
      x: this.width / 2 + (side / Math.max(14, depth)) * this.focal,
      y: this.horizon + ((this.camH - ground) / Math.max(14, depth)) * this.focal,
      depth, side, unit: this.focal / Math.max(14, depth),
    };
  }

  visible(p, margin = 1.25) {
    return p.depth > 18 && p.depth < 1250 && Math.abs(p.side) < p.depth * margin;
  }
}

const BIOME_COLORS = {
  meadow: [104, 168, 82], forest: [72, 132, 74], desert: [222, 184, 116],
  snow: [238, 244, 248], shore: [216, 196, 140], water: [62, 150, 190],
};

function rgb([r, g, b], mul = 1, alpha = 1) {
  return `rgba(${Math.round(r * mul)},${Math.round(g * mul)},${Math.round(b * mul)},${alpha})`;
}

export function daylightOf(phase) {
  return Math.max(0.08, Math.min(1, Math.sin(phase * Math.PI * 2 - 0.45) * 0.72 + 0.52));
}

function drawSky(ctx, state, proj) {
  const { width, height } = proj;
  const light = daylightOf(state.dayPhase);
  const grad = ctx.createLinearGradient(0, 0, 0, proj.horizon + 90);
  if (light > 0.72) {
    grad.addColorStop(0, "#5fb2e8"); grad.addColorStop(0.62, "#a8d8f0"); grad.addColorStop(1, "#f7e3ae");
  } else if (light > 0.34) {
    grad.addColorStop(0, "#49689b"); grad.addColorStop(0.6, "#d98d68"); grad.addColorStop(1, "#f6c177");
  } else {
    grad.addColorStop(0, "#101a33"); grad.addColorStop(0.7, "#26365c"); grad.addColorStop(1, "#4a4a6e");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  // Stars fade in at night; positions are fixed so they do not swim.
  if (light < 0.5) {
    ctx.fillStyle = `rgba(255,250,220,${0.75 - light})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % width;
      const y = (i * 97.7) % (proj.horizon * 0.85);
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.3, i % 5 === 0 ? 2.4 : 1.3);
    }
  }
  const sunA = state.dayPhase * Math.PI * 2 - 0.45;
  const sunX = width * (0.5 + Math.cos(sunA) * 0.38);
  const sunY = proj.horizon - Math.sin(sunA) * height * 0.34;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 105);
  glow.addColorStop(0, light > 0.3 ? "rgba(255,236,170,.95)" : "rgba(230,238,255,.9)");
  glow.addColorStop(0.18, light > 0.3 ? "rgba(255,205,110,.55)" : "rgba(180,200,240,.35)");
  glow.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 110, sunY - 110, 220, 220);
  ctx.beginPath();
  ctx.arc(sunX, sunY, light > 0.3 ? 22 : 17, 0, Math.PI * 2);
  ctx.fillStyle = light > 0.3 ? "#fff3bd" : "#eef3ff";
  ctx.fill();
  drawClouds(ctx, state, proj, light);
  drawFarMountains(ctx, state, proj, light);
}

function drawClouds(ctx, state, proj, light) {
  ctx.fillStyle = light > 0.4 ? "rgba(255,255,255,.62)" : "rgba(190,200,225,.30)";
  for (let i = 0; i < 11; i++) {
    const drift = (state.time * (3 + i % 3) + i * 310) % (proj.width + 420) - 210;
    const y = 36 + (i * 43) % Math.max(60, proj.horizon * 0.40);
    const s = 0.42 + (i % 4) * 0.14;
    ctx.beginPath();
    ctx.ellipse(drift, y, 72 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift - 42 * s, y + 7 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 48 * s, y + 6 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 4 * s, y - 13 * s, 40 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant birds: two arcs each, drifting across the sky.
  if (light > 0.45) {
    ctx.strokeStyle = "rgba(38,52,72,.75)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = ((state.time * 17 + i * 197) % (proj.width + 160)) - 80;
      const y = 88 + (i * 41) % 130 + Math.sin(state.time * 2 + i) * 5;
      const flap = Math.sin(state.time * 7 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(x - 11, y + flap); ctx.quadraticCurveTo(x - 3, y - 5, x, y);
      ctx.quadraticCurveTo(x + 3, y - 5, x + 11, y + flap);
      ctx.stroke();
    }
  }
}

function drawFarMountains(ctx, state, proj, light) {
  const layers = [
    { base: 118, amp: 74, color: light > 0.4 ? "#7d9bb8" : "#2c3c5e", speed: 90 },
    { base: 72, amp: 52, color: light > 0.4 ? "#5d8268" : "#22344a", speed: 170 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(0, proj.horizon + 26);
    for (let x = 0; x <= proj.width; x += 32) {
      const world = x + state.yaw * layer.speed;
      const peak = Math.abs(Math.sin(world * 0.006)) * layer.amp
        + Math.abs(Math.sin(world * 0.017 + 2)) * layer.amp * 0.42;
      ctx.lineTo(x, proj.horizon + 18 - layer.base * 0.28 - peak);
    }
    ctx.lineTo(proj.width, proj.horizon + 26);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  }
}

function drawTerrain(ctx, state, proj) {
  const light = daylightOf(state.dayPhase);
  const visible = [];
  for (const cell of terrainCache) {
    const dx = cell.cx - proj.camX, dz = cell.cz - proj.camZ;
    const depth = dx * proj.fx + dz * proj.fz;
    const side = dx * proj.rx + dz * proj.rz;
    if (depth < 8 || depth > 1180 || Math.abs(side) > depth * 1.35 + 90) continue;
    visible.push({ cell, depth });
  }
  visible.sort((a, b) => b.depth - a.depth);
  for (const { cell } of visible) {
    const pts = cell.corners.map(([x, z, h]) => proj.point(x, z, h));
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    let color = BIOME_COLORS[cell.biome];
    let mul = cell.shade * (0.38 + light * 0.72);
    if (cell.biome === "water") {
      mul *= 0.92 + 0.13 * Math.sin(state.time * 1.7 + cell.cx * 0.035 + cell.cz * 0.02);
    }
    if (cell.road < 34 && cell.biome !== "water") {
      color = [196, 158, 104];
      mul = (0.9 + cell.shade * 0.12) * (0.42 + light * 0.68);
    } else if (cell.road < 52 && cell.biome !== "water") {
      color = [174, 150, 96];
    }
    ctx.fillStyle = rgb(color, mul);
    ctx.fill();
  }
}

function shadow(ctx, p, w) {
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, w, w * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(24,38,28,.28)";
  ctx.fill();
}

function label(ctx, p, text, lift, accent = "#ffd98a") {
  const size = Math.max(11, Math.min(19, p.unit * 5.2));
  ctx.font = `600 ${size}px Georgia, serif`;
  const w = ctx.measureText(text).width + 18;
  const x = p.x - w / 2, y = p.y - lift - size - 10;
  ctx.fillStyle = "rgba(18,28,40,.72)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, size + 11, 9);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.textAlign = "center";
  ctx.fillText(text, p.x, y + size + 1);
  ctx.textAlign = "left";
}

function drawPine(ctx, p, s) {
  const u = p.unit * s;
  shadow(ctx, p, 17 * u);
  ctx.fillStyle = "#6b4630";
  ctx.fillRect(p.x - 2.4 * u, p.y - 20 * u, 4.8 * u, 20 * u);
  const greens = ["#2e5d3e", "#37704a", "#44855a"];
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * u, top = p.y - (78 - i * 19) * u, base = p.y - (26 + i * 16) * u;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, base); ctx.lineTo(p.x, top); ctx.lineTo(p.x + w / 2, base);
    ctx.closePath();
    ctx.fillStyle = greens[i];
    ctx.fill();
  }
}

function drawLeafyTree(ctx, p, s, seed) {
  const u = p.unit * s;
  shadow(ctx, p, 20 * u);
  ctx.strokeStyle = "#6b4630";
  ctx.lineWidth = Math.max(1, 5 * u);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.quadraticCurveTo(p.x + 3 * u, p.y - 30 * u, p.x - 2 * u, p.y - 48 * u);
  ctx.stroke();
  const tones = seed > 0.72 ? ["#d98a4a", "#e8a75c", "#c96f3e"] : ["#4d8a4a", "#63a457", "#7cb968"];
  const blobs = [[0, -66, 27], [-20, -52, 20], [20, -54, 21], [2, -84, 19]];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.beginPath();
    ctx.arc(p.x + dx * u, p.y + dy * u, r * u, 0, Math.PI * 2);
    ctx.fillStyle = tones[i % tones.length];
    ctx.fill();
  });
}

function drawHouse(ctx, p, house) {
  const u = p.unit * house.s;
  shadow(ctx, p, 42 * u);
  ctx.fillStyle = house.wall;
  ctx.fillRect(p.x - 30 * u, p.y - 38 * u, 60 * u, 38 * u);
  ctx.beginPath();
  ctx.moveTo(p.x - 38 * u, p.y - 38 * u);
  ctx.lineTo(p.x, p.y - 66 * u);
  ctx.lineTo(p.x + 38 * u, p.y - 38 * u);
  ctx.closePath();
  ctx.fillStyle = house.roof;
  ctx.fill();
  ctx.fillStyle = "#6b4630";
  ctx.fillRect(p.x - 6 * u, p.y - 24 * u, 12 * u, 24 * u);
  ctx.fillStyle = "#ffe6a0";
  ctx.fillRect(p.x - 22 * u, p.y - 30 * u, 10 * u, 10 * u);
  ctx.fillRect(p.x + 13 * u, p.y - 30 * u, 10 * u, 10 * u);
  ctx.fillStyle = "#8a8f96";
  ctx.fillRect(p.x + 17 * u, p.y - 62 * u, 8 * u, 18 * u);
}

function drawLamp(ctx, p, state) {
  const u = p.unit;
  ctx.strokeStyle = "#4a3b2c";
  ctx.lineWidth = Math.max(1, 2.4 * u);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 34 * u); ctx.stroke();
  const light = daylightOf(state.dayPhase);
  if (light < 0.72) {
    const glow = ctx.createRadialGradient(p.x, p.y - 37 * u, 1, p.x, p.y - 37 * u, 30 * u);
    glow.addColorStop(0, "rgba(255,214,120,.85)");
    glow.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - 32 * u, p.y - 69 * u, 64 * u, 64 * u);
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y - 37 * u, 4.4 * u, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd98a";
  ctx.fill();
}

function drawRock(ctx, p, s) {
  const u = p.unit * s;
  shadow(ctx, p, 16 * u);
  ctx.beginPath();
  ctx.moveTo(p.x - 18 * u, p.y);
  ctx.lineTo(p.x - 9 * u, p.y - 17 * u);
  ctx.lineTo(p.x + 5 * u, p.y - 23 * u);
  ctx.lineTo(p.x + 18 * u, p.y - 8 * u);
  ctx.lineTo(p.x + 14 * u, p.y);
  ctx.closePath();
  ctx.fillStyle = "#8d949c";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x - 9 * u, p.y - 17 * u);
  ctx.lineTo(p.x + 5 * u, p.y - 23 * u);
  ctx.lineTo(p.x + 3 * u, p.y);
  ctx.lineTo(p.x - 12 * u, p.y);
  ctx.closePath();
  ctx.fillStyle = "#aab2ba";
  ctx.fill();
}

function drawCactus(ctx, p, s) {
  const u = p.unit * s;
  shadow(ctx, p, 13 * u);
  ctx.strokeStyle = "#4d7a52";
  ctx.lineCap = "round";
  ctx.lineWidth = 9 * u;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 48 * u); ctx.stroke();
  ctx.lineWidth = 6.5 * u;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 30 * u); ctx.lineTo(p.x - 15 * u, p.y - 30 * u); ctx.lineTo(p.x - 15 * u, p.y - 44 * u);
  ctx.moveTo(p.x, p.y - 22 * u); ctx.lineTo(p.x + 15 * u, p.y - 22 * u); ctx.lineTo(p.x + 15 * u, p.y - 37 * u);
  ctx.stroke();
  ctx.lineCap = "butt";
}

function drawFlowers(ctx, p, s, seed) {
  const u = p.unit * s;
  const colors = ["#ff8fab", "#ffd166", "#ffffff", "#c39bd3"];
  for (let i = 0; i < 7; i++) {
    const dx = Math.sin(seed * 40 + i * 2.4) * 16 * u;
    const dy = -Math.abs(Math.cos(seed * 31 + i)) * 5 * u;
    ctx.beginPath();
    ctx.arc(p.x + dx, p.y + dy, Math.max(0.8, 1.35 * u), 0, Math.PI * 2);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
  }
}

function drawWindmill(ctx, p, state) {
  const u = p.unit;
  shadow(ctx, p, 44 * u);
  ctx.beginPath();
  ctx.moveTo(p.x - 27 * u, p.y); ctx.lineTo(p.x - 15 * u, p.y - 96 * u);
  ctx.lineTo(p.x + 15 * u, p.y - 96 * u); ctx.lineTo(p.x + 27 * u, p.y);
  ctx.closePath();
  ctx.fillStyle = "#f0dfbc"; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x - 21 * u, p.y - 96 * u); ctx.lineTo(p.x, p.y - 122 * u); ctx.lineTo(p.x + 21 * u, p.y - 96 * u);
  ctx.closePath(); ctx.fillStyle = "#9c4a38"; ctx.fill();
  ctx.fillStyle = "#6b4630";
  ctx.fillRect(p.x - 7 * u, p.y - 30 * u, 14 * u, 30 * u);
  ctx.fillStyle = "#ffe6a0";
  ctx.fillRect(p.x - 5 * u, p.y - 74 * u, 10 * u, 12 * u);
  const hubY = p.y - 104 * u;
  ctx.save();
  ctx.translate(p.x, hubY);
  ctx.rotate(state.time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "rgba(255,248,225,.94)";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(9 * u, -16 * u); ctx.lineTo(7 * u, -58 * u); ctx.lineTo(-3 * u, -58 * u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#7a5a3b"; ctx.lineWidth = Math.max(1, 2 * u); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(p.x, hubY, 6 * u, 0, Math.PI * 2);
  ctx.fillStyle = "#7a4a2c"; ctx.fill();
}

function drawLighthouse(ctx, p, state) {
  const u = p.unit;
  shadow(ctx, p, 40 * u);
  for (let i = 0; i < 5; i++) {
    const w = (30 - i * 3.4) * u;
    ctx.fillStyle = i % 2 ? "#f6f0df" : "#c7503f";
    ctx.fillRect(p.x - w / 2, p.y - (i + 1) * 24 * u, w, 24 * u);
  }
  ctx.fillStyle = "#33404f";
  ctx.fillRect(p.x - 13 * u, p.y - 134 * u, 26 * u, 16 * u);
  ctx.beginPath();
  ctx.moveTo(p.x - 17 * u, p.y - 134 * u); ctx.lineTo(p.x, p.y - 154 * u); ctx.lineTo(p.x + 17 * u, p.y - 134 * u);
  ctx.closePath(); ctx.fillStyle = "#9c4a38"; ctx.fill();
  const beamA = Math.sin(state.time * 0.45) * 0.75;
  const light = daylightOf(state.dayPhase);
  const alpha = 0.12 + (1 - light) * 0.42;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 126 * u);
  ctx.lineTo(p.x + Math.cos(beamA) * 230 * u, p.y - 126 * u + Math.sin(beamA) * 54 * u - 24 * u);
  ctx.lineTo(p.x + Math.cos(beamA) * 230 * u, p.y - 126 * u + Math.sin(beamA) * 54 * u + 24 * u);
  ctx.closePath();
  ctx.fillStyle = `rgba(255,232,150,${alpha})`;
  ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y - 126 * u, 7 * u, 0, Math.PI * 2);
  ctx.fillStyle = "#fff0ae"; ctx.fill();
}

function drawObservatory(ctx, p, state) {
  const u = p.unit;
  shadow(ctx, p, 52 * u);
  ctx.fillStyle = "#ddd3bd";
  ctx.fillRect(p.x - 42 * u, p.y - 46 * u, 84 * u, 46 * u);
  ctx.fillStyle = "#b9a888";
  ctx.fillRect(p.x - 48 * u, p.y - 54 * u, 96 * u, 10 * u);
  ctx.beginPath();
  ctx.arc(p.x, p.y - 54 * u, 40 * u, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = "#5d7a96"; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.35)";
  ctx.lineWidth = Math.max(1, 1.6 * u);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(p.x + i * 13 * u, p.y - 54 * u, 40 * u, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(p.x + 8 * u, p.y - 82 * u);
  ctx.rotate(-0.62 + Math.sin(state.time * 0.12) * 0.08);
  ctx.fillStyle = "#e8c87a";
  ctx.fillRect(0, -5 * u, 58 * u, 10 * u);
  ctx.fillStyle = "#8a6a3b";
  ctx.fillRect(48 * u, -8 * u, 12 * u, 16 * u);
  ctx.restore();
  ctx.fillStyle = "#ffe6a0";
  ctx.fillRect(p.x - 28 * u, p.y - 34 * u, 11 * u, 13 * u);
  ctx.fillRect(p.x + 18 * u, p.y - 34 * u, 11 * u, 13 * u);
  ctx.fillStyle = "#5b4632";
  ctx.fillRect(p.x - 7 * u, p.y - 28 * u, 14 * u, 28 * u);
}

function drawRuins(ctx, p) {
  const u = p.unit;
  shadow(ctx, p, 66 * u);
  ctx.fillStyle = "#d9b47e";
  for (const dx of [-52, -18, 20, 54]) {
    const h = dx === 20 ? 58 : 92;
    ctx.fillRect(p.x + (dx - 8) * u, p.y - h * u, 16 * u, h * u);
    ctx.fillRect(p.x + (dx - 12) * u, p.y - (h + 8) * u, 24 * u, 9 * u);
  }
  ctx.fillRect(p.x - 66 * u, p.y - 104 * u, 92 * u, 13 * u);
  ctx.save();
  ctx.translate(p.x + 38 * u, p.y - 4 * u);
  ctx.rotate(0.5);
  ctx.fillRect(-34 * u, -7 * u, 68 * u, 14 * u);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(p.x, p.y - 46 * u, 17 * u, 0, Math.PI * 2);
  ctx.strokeStyle = "#b98a52"; ctx.lineWidth = 6 * u; ctx.stroke();
}

function drawShrine(ctx, p, state) {
  const u = p.unit;
  shadow(ctx, p, 58 * u);
  ctx.fillStyle = "#eef3f6";
  ctx.beginPath();
  ctx.moveTo(p.x - 62 * u, p.y); ctx.lineTo(p.x - 34 * u, p.y - 30 * u);
  ctx.lineTo(p.x + 34 * u, p.y - 30 * u); ctx.lineTo(p.x + 62 * u, p.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#9c4a38";
  ctx.fillRect(p.x - 34 * u, p.y - 34 * u, 8 * u, 34 * u);
  ctx.fillRect(p.x + 26 * u, p.y - 34 * u, 8 * u, 34 * u);
  ctx.beginPath();
  ctx.moveTo(p.x - 52 * u, p.y - 82 * u);
  ctx.quadraticCurveTo(p.x, p.y - 104 * u, p.x + 52 * u, p.y - 82 * u);
  ctx.lineTo(p.x + 42 * u, p.y - 70 * u);
  ctx.quadraticCurveTo(p.x, p.y - 88 * u, p.x - 42 * u, p.y - 70 * u);
  ctx.closePath();
  ctx.fillStyle = "#7a3b46"; ctx.fill();
  ctx.fillRect(p.x - 40 * u, p.y - 72 * u, 80 * u, 8 * u);
  const pulse = 0.65 + Math.sin(state.time * 2.4) * 0.2;
  const glow = ctx.createRadialGradient(p.x, p.y - 48 * u, 2, p.x, p.y - 48 * u, 44 * u);
  glow.addColorStop(0, `rgba(255,226,140,${pulse})`);
  glow.addColorStop(1, "rgba(255,226,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - 46 * u, p.y - 94 * u, 92 * u, 92 * u);
  ctx.beginPath(); ctx.arc(p.x, p.y - 48 * u, 8 * u, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9a8"; ctx.fill();
  for (const dx of [-58, 58]) {
    ctx.strokeStyle = "#7a5a3b"; ctx.lineWidth = Math.max(1, 2.4 * u);
    ctx.beginPath(); ctx.moveTo(p.x + dx * u, p.y); ctx.lineTo(p.x + dx * u, p.y - 62 * u); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x + dx * u, p.y - 62 * u);
    ctx.lineTo(p.x + (dx + (dx < 0 ? -22 : 22)) * u, p.y - 54 * u + Math.sin(state.time * 3 + dx) * 2 * u);
    ctx.lineTo(p.x + dx * u, p.y - 44 * u);
    ctx.closePath(); ctx.fillStyle = "#e8a75c"; ctx.fill();
  }
}

const LANDMARK_DRAW = {
  windmill: drawWindmill, lighthouse: drawLighthouse, observatory: drawObservatory,
  ruins: drawRuins, shrine: drawShrine,
};

function drawQuestBeacon(ctx, p, state, color) {
  const u = p.unit;
  const pulse = 0.20 + Math.sin(state.time * 3) * 0.07;
  const grad = ctx.createLinearGradient(0, p.y - 260 * u, 0, p.y);
  grad.addColorStop(0, "rgba(255,230,150,0)");
  grad.addColorStop(1, `rgba(255,214,110,${pulse})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x - 5 * u, p.y);
  ctx.lineTo(p.x - 11 * u, p.y - 260 * u);
  ctx.lineTo(p.x + 11 * u, p.y - 260 * u);
  ctx.lineTo(p.x + 5 * u, p.y);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, (30 + Math.sin(state.time * 3) * 5) * u, 8 * u, 0, 0, Math.PI * 2);
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, 2.6 * u); ctx.stroke();
  ctx.font = `${Math.max(18, 24 * u)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("✦", p.x, p.y - 268 * u + Math.sin(state.time * 2) * 5 * u);
  ctx.textAlign = "left";
}

export function drawScene(ctx, state) {
  const proj = new Projector(state, ctx.canvas.width, ctx.canvas.height);
  drawSky(ctx, state, proj);
  drawTerrain(ctx, state, proj);
  const items = [];
  const add = (x, z, draw, lift = 0, nearOk = false) => {
    const p = proj.point(x, z, heightAt(x, z) + lift);
    const minDepth = nearOk === true ? 0 : (typeof nearOk === "number" ? nearOk : 118);
    if (proj.visible(p) && p.depth > minDepth) items.push({ p, draw });
  };
  const s = state.scenery;
  for (const t of s.pines) add(t.x, t.z, (p) => drawPine(ctx, p, t.s * 0.84));
  for (const t of s.leafy) add(t.x, t.z, (p) => drawLeafyTree(ctx, p, t.s * 0.82, t.r / 6.3));
  for (const t of s.cacti) add(t.x, t.z, (p) => drawCactus(ctx, p, t.s));
  for (const t of s.rocks) add(t.x, t.z, (p) => drawRock(ctx, p, t.s));
  for (const t of s.flowers) add(t.x, t.z, (p) => drawFlowers(ctx, p, t.s, t.r));
  for (const house of s.houses) add(house.x, house.z, (p) => drawHouse(ctx, p, house));
  for (const lamp of s.lamps) add(lamp.x, lamp.z, (p) => drawLamp(ctx, p, state));
  for (const village of VILLAGES) {
    add(village.x, village.z, (p) => { if (p.depth < 760) label(ctx, p, village.name, 92 * p.unit, "#cfe8c9"); });
  }
  LANDMARKS.forEach((mark, i) => {
    add(mark.x, mark.z, (p) => {
      LANDMARK_DRAW[mark.kind](ctx, p, state);
      if (i === state.questIndex) drawQuestBeacon(ctx, p, state, mark.color);
      if (state.planted.has(mark.id)) {
        ctx.font = `${Math.max(15, 20 * p.unit)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe9a8";
        ctx.fillText("✿", p.x + 34 * p.unit, p.y - 8 * p.unit);
        ctx.textAlign = "left";
      }
      label(ctx, p, mark.name, 168 * p.unit, mark.color);
    });
  });
  for (const person of state.villagers) {
    add(person.x, person.z, (p) => {
      drawVillager(ctx, p, person, state.time);
      if (p.depth < 330) label(ctx, p, person.name, 58 * p.unit, "#f4ead2");
    }, 0, 165);
  }
  for (const animal of state.animals) {
    add(animal.x, animal.z, (p) => drawAnimal(ctx, p, animal, state.time), 0, 175);
  }
  if (daylightOf(state.dayPhase) < 0.62) {
    s.fireflies.forEach((fly, i) => {
      if (state.collectedFireflies.has(i)) return;
      const bob = Math.sin(state.time * 2.2 + i * 1.7) * 7;
      add(fly.x, fly.z, (p) => {
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 13 * p.unit);
        glow.addColorStop(0, "rgba(255,240,150,.95)");
        glow.addColorStop(1, "rgba(255,240,150,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(p.x - 14 * p.unit, p.y - 14 * p.unit, 28 * p.unit, 28 * p.unit);
      }, 16 + bob);
    });
  }
  add(state.cart.x, state.cart.z, (p) => drawCart(ctx, p, state), 0, true);
  add(state.player.x, state.player.z, (p) => drawPlayer(ctx, p, state), 0, true);
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const item of items) item.draw(item.p);
  const light = daylightOf(state.dayPhase);
  if (light < 0.92) {
    ctx.fillStyle = `rgba(16,24,52,${(0.92 - light) * 0.34})`;
    ctx.fillRect(0, 0, proj.width, proj.height);
  }
  const vignette = ctx.createRadialGradient(
    proj.width / 2, proj.height / 2, proj.height * 0.42,
    proj.width / 2, proj.height / 2, proj.height * 0.95,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(10,16,28,.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, proj.width, proj.height);
  return proj;
}
