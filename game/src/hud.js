// Heads-up display: quest card, compass, minimap with the road and route,
// status bars, and the full valley map on M.
import { LANDMARKS, LAKE, ROAD, VILLAGES, WORLD } from "./world-data.js";

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(17,27,39,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,226,154,.42)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function questTarget(state) {
  return state.questIndex < LANDMARKS.length ? LANDMARKS[state.questIndex] : null;
}

function drawQuestCard(ctx, state) {
  const target = questTarget(state);
  panel(ctx, 22, 22, 318, target ? 118 : 104);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "700 12px Georgia, serif";
  ctx.fillText(target ? `THE SUN-SEED ROAD · ${state.planted.size} / ${LANDMARKS.length}` : "THE ROAD IS COMPLETE", 40, 48);
  ctx.fillStyle = "#fff7df";
  ctx.font = "600 23px Georgia, serif";
  ctx.fillText(target ? target.name : "Free roam in Embervale", 40, 78);
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = "#e6dcc2";
  const dist = target
    ? Math.round(Math.hypot(state.player.x - target.x, state.player.z - target.z))
    : 0;
  ctx.fillText(target ? `${target.task}` : "Gather fireflies and visit old friends.", 40, 102);
  if (target) {
    ctx.fillStyle = "#a8d8c9";
    ctx.font = "700 14px Georgia, serif";
    ctx.fillText(`◆ ${dist} paces · follow the light pillar`, 40, 126);
  }
  // Seed pips.
  LANDMARKS.forEach((mark, i) => {
    ctx.beginPath();
    ctx.arc(286 + i * 0, 0, 0, 0, 0);
    ctx.closePath();
    const x = 262 + i * 16, y = 42;
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = state.planted.has(mark.id) ? "#ffd166" : "rgba(255,255,255,.22)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,226,154,.6)";
    ctx.stroke();
  });
}

function drawCompass(ctx, state, width) {
  const cx = width / 2;
  panel(ctx, cx - 190, 18, 380, 42, 0.58);
  const dirs = [["N", -Math.PI / 2], ["NE", -Math.PI / 4], ["E", 0], ["SE", Math.PI / 4],
    ["S", Math.PI / 2], ["SW", Math.PI * 0.75], ["W", Math.PI], ["NW", -Math.PI * 0.75]];
  ctx.textAlign = "center";
  for (const [name, angle] of dirs) {
    let diff = angle - state.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.15) continue;
    const x = cx + diff * 145;
    ctx.fillStyle = name === "N" ? "#ffd166" : "#eef3f6";
    ctx.font = name.length === 1 ? "700 18px Georgia, serif" : "600 13px Georgia, serif";
    ctx.fillText(name, x, 46);
  }
  const target = questTarget(state);
  if (target) {
    const angle = Math.atan2(target.z - state.player.z, target.x - state.player.x);
    let diff = angle - state.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const x = cx + Math.max(-1.15, Math.min(1.15, diff)) * 145;
    ctx.fillStyle = "#ffd166";
    ctx.font = "18px Georgia, serif";
    ctx.fillText("✦", x, 46);
  }
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.moveTo(cx - 6, 20); ctx.lineTo(cx + 6, 20); ctx.lineTo(cx, 29);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = "left";
}

function mapPoint(x, z, box) {
  return [box.x + (x / WORLD.width) * box.w, box.y + (z / WORLD.depth) * box.h];
}

function drawMapContents(ctx, state, box, detailed) {
  // Land: meadow base, forest, desert, snow cap, lake.
  ctx.fillStyle = "#79a95e";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = "#5d8a55";
  ctx.fillRect(box.x + box.w * 0.33, box.y + box.h * 0.23, box.w * 0.38, box.h * 0.34);
  ctx.fillStyle = "#dfba78";
  ctx.fillRect(box.x + box.w * 0.70, box.y + box.h * 0.34, box.w * 0.30, box.h * 0.66);
  ctx.fillStyle = "#eef3f6";
  ctx.fillRect(box.x, box.y, box.w, box.h * 0.14);
  const [lakeX, lakeY] = mapPoint(LAKE.x, LAKE.z, box);
  ctx.beginPath();
  ctx.ellipse(lakeX, lakeY, (LAKE.rx / WORLD.width) * box.w, (LAKE.rz / WORLD.depth) * box.h, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#5aa7c9";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.stroke();
  // The road itself.
  ctx.beginPath();
  ROAD.forEach(([x, z], i) => {
    const [px, py] = mapPoint(x, z, box);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = "#e8d3a0";
  ctx.lineWidth = detailed ? 5 : 3;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.strokeStyle = "rgba(122,90,59,.65)";
  ctx.lineWidth = 1;
  ctx.stroke();
  // Remaining route from the player to the quest target, dashed gold.
  const target = questTarget(state);
  if (target) {
    const [px, py] = mapPoint(state.player.x, state.player.z, box);
    const [tx, ty] = mapPoint(target.x, target.z, box);
    ctx.beginPath();
    ctx.setLineDash([7, 6]);
    ctx.moveTo(px, py);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const village of VILLAGES) {
    const [x, y] = mapPoint(village.x, village.z, box);
    ctx.fillStyle = "#fff3cf";
    ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
    ctx.strokeStyle = "#7a5a3b";
    ctx.strokeRect(x - 3.5, y - 3.5, 7, 7);
    if (detailed) {
      ctx.fillStyle = "#24344a";
      ctx.font = "600 14px Georgia, serif";
      ctx.fillText(village.name, x + 9, y + 5);
    }
  }
  LANDMARKS.forEach((mark, i) => {
    const [x, y] = mapPoint(mark.x, mark.z, box);
    const done = state.planted.has(mark.id);
    const current = i === state.questIndex;
    ctx.beginPath();
    ctx.arc(x, y, current ? 8 : 6, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#ffd166" : current ? "#ffdf6b" : "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#5a4632";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#5a4632";
    ctx.font = "700 10px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(done ? "✿" : String(i + 1), x, y + 3.5);
    ctx.textAlign = "left";
    if (detailed) {
      ctx.fillStyle = "#24344a";
      ctx.font = "600 14px Georgia, serif";
      ctx.fillText(mark.name, x + 11, y + 5);
    }
  });
  // Player arrow.
  const [px, py] = mapPoint(state.player.x, state.player.z, box);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.yaw);
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-7, -6); ctx.lineTo(-3, 0); ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fillStyle = "#c7503f";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
  if (detailed) {
    ctx.fillStyle = "#24344a";
    ctx.font = "italic 15px Georgia, serif";
    ctx.fillText("Lake Lumen", lakeX - 38, lakeY + 5);
    ctx.fillText("the Sun-Seed Road", box.x + box.w * 0.38, box.y + box.h * 0.66);
  }
}

function drawMinimap(ctx, state, width) {
  const box = { x: width - 252, y: 22, w: 230, h: 168 };
  panel(ctx, box.x - 8, box.y - 8, box.w + 16, box.h + 34, 0.78);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 10);
  ctx.clip();
  drawMapContents(ctx, state, box, false);
  ctx.restore();
  ctx.fillStyle = "#ffd98a";
  ctx.font = "700 12px Georgia, serif";
  ctx.fillText("EMBERVALE · M MAP", box.x + 2, box.y + box.h + 20);
  ctx.fillStyle = "#fff7df";
  ctx.font = "11.5px Georgia, serif";
  const place = state.nearestPlace || "the open road";
  ctx.textAlign = "right"; ctx.fillText(place, box.x + box.w - 2, box.y + box.h + 20); ctx.textAlign = "left";
}

function bar(ctx, x, y, w, frac, color, labelText) {
  ctx.fillStyle = "rgba(255,255,255,.16)";
  ctx.beginPath(); ctx.roundRect(x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, w * Math.max(0, Math.min(1, frac))), 10, 5); ctx.fill();
  ctx.fillStyle = "#e6dcc2";
  ctx.font = "12px Georgia, serif";
  ctx.fillText(labelText, x + w + 9, y + 10);
}

function drawStatus(ctx, state, height) {
  panel(ctx, 22, height - 104, 300, 82, 0.66);
  ctx.fillStyle = "#fff7df";
  ctx.font = "600 16px Georgia, serif";
  ctx.fillText(state.inCart ? "Driving the seed cart" : "On foot in Embervale", 40, height - 76);
  bar(ctx, 40, height - 64, 150, state.stamina, "#8fd18b", "stamina");
  bar(ctx, 40, height - 44, 150, Math.min(1, state.fireflyCount / 12), "#ffd166",
    `fireflies ${state.fireflyCount}/12`);
  ctx.fillStyle = "#d9e4ee";
  ctx.font = "12.5px Georgia, serif";
  ctx.fillText(state.prompt || "WASD move · drag to look · F cart · E interact", 356, height - 34);
}

function drawBigMap(ctx, state, width, height) {
  ctx.fillStyle = "rgba(10,16,28,.62)";
  ctx.fillRect(0, 0, width, height);
  const box = { x: width / 2 - 430, y: 92, w: 860, h: 500 };
  panel(ctx, box.x - 18, box.y - 58, box.w + 36, box.h + 92, 0.92);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "600 30px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Embervale — The Sun-Seed Road", width / 2, box.y - 20);
  ctx.textAlign = "left";
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 14);
  ctx.clip();
  drawMapContents(ctx, state, box, true);
  ctx.restore();
  ctx.fillStyle = "#e6dcc2";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("Gold dashes point to your next landmark. Press M to return to the road.", box.x + 8, box.y + box.h + 30);
}

function drawVictory(ctx, state, width) {
  if (!state.victoryAt || state.time - state.victoryAt > 14) return;
  const boxW = 620;
  panel(ctx, width / 2 - boxW / 2, 92, boxW, 132, 0.86);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "600 36px Georgia, serif";
  ctx.fillText("✿ The valley wakes ✿", width / 2, 142);
  ctx.fillStyle = "#fff7df";
  ctx.font = "18px Georgia, serif";
  ctx.fillText("All five sun-seeds are planted. Embervale is yours to roam.", width / 2, 176);
  ctx.fillStyle = "#a8d8c9";
  ctx.font = "15px Georgia, serif";
  ctx.fillText(`Fireflies gathered: ${state.fireflyCount} / 12 · keep exploring`, width / 2, 204);
  ctx.textAlign = "left";
}

export function drawHud(ctx, state) {
  const { width, height } = ctx.canvas;
  drawQuestCard(ctx, state);
  drawCompass(ctx, state, width);
  drawMinimap(ctx, state, width);
  drawStatus(ctx, state, height);
  drawVictory(ctx, state, width);
  if (state.mapOpen) drawBigMap(ctx, state, width, height);
}
