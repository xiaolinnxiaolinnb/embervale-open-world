// People, animals, the traveller and her cart. All are drawn as layered
// vector shapes whose limbs swing with the same clock that moves them.

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function limb(ctx, x, y, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.lineCap = "butt";
}

export function drawPlayer(ctx, p, state) {
  if (state.inCart) return; // seated figure is part of the cart drawing
  const u = p.unit;
  const moving = state.playerSpeed > 8;
  const stride = moving ? Math.sin(state.walkCycle) : 0;
  const bob = moving ? Math.abs(Math.cos(state.walkCycle)) * 2.4 * u : Math.sin(state.time * 1.8) * 0.5 * u;
  ellipse(ctx, p.x, p.y, 17 * u, 4.4 * u, "rgba(24,38,28,.32)");
  // Legs and boots, swinging opposite each other.
  limb(ctx, p.x - 4.5 * u, p.y - 17 * u - bob, p.x - 5 * u + stride * 7 * u, p.y - Math.max(0, stride) * 3 * u, 5.4 * u, "#4a3b52");
  limb(ctx, p.x + 4.5 * u, p.y - 17 * u - bob, p.x + 5 * u - stride * 7 * u, p.y - Math.max(0, -stride) * 3 * u, 5.4 * u, "#55455e");
  ellipse(ctx, p.x - 5 * u + stride * 7 * u, p.y - Math.max(0, stride) * 3 * u, 4.6 * u, 2.2 * u, "#3a2a20");
  ellipse(ctx, p.x + 5 * u - stride * 7 * u, p.y - Math.max(0, -stride) * 3 * u, 4.6 * u, 2.2 * u, "#3a2a20");
  // Cloak: a tapered shape that flares a little while running.
  const flare = state.playerSpeed > 150 ? 4 : 0;
  ctx.beginPath();
  ctx.moveTo(p.x - (11 + flare) * u, p.y - 15 * u - bob);
  ctx.quadraticCurveTo(p.x - 12 * u, p.y - 38 * u - bob, p.x - 6 * u, p.y - 45 * u - bob);
  ctx.lineTo(p.x + 6 * u, p.y - 45 * u - bob);
  ctx.quadraticCurveTo(p.x + 12 * u, p.y - 38 * u - bob, p.x + (11 + flare) * u, p.y - 15 * u - bob);
  ctx.quadraticCurveTo(p.x, p.y - 10 * u - bob, p.x - (11 + flare) * u, p.y - 15 * u - bob);
  ctx.closePath();
  ctx.fillStyle = "#2e6a72";
  ctx.fill();
  ctx.strokeStyle = "#e8c87a";
  ctx.lineWidth = Math.max(1, 1.5 * u);
  ctx.beginPath();
  ctx.moveTo(p.x - (11 + flare) * u, p.y - 15 * u - bob);
  ctx.quadraticCurveTo(p.x, p.y - 10 * u - bob, p.x + (11 + flare) * u, p.y - 15 * u - bob);
  ctx.stroke();
  // Arms.
  limb(ctx, p.x - 9 * u, p.y - 41 * u - bob, p.x - 14 * u - stride * 4 * u, p.y - 24 * u - bob, 4.6 * u, "#2e6a72");
  limb(ctx, p.x + 9 * u, p.y - 41 * u - bob, p.x + 14 * u + stride * 4 * u, p.y - 24 * u - bob, 4.6 * u, "#35757e");
  ellipse(ctx, p.x - 14 * u - stride * 4 * u, p.y - 23 * u - bob, 2.7 * u, 2.7 * u, "#e8b48c");
  ellipse(ctx, p.x + 14 * u + stride * 4 * u, p.y - 23 * u - bob, 2.7 * u, 2.7 * u, "#e8b48c");
  // Backpack with the glowing seed pouch.
  ctx.fillStyle = "#8a5a34";
  ctx.beginPath();
  ctx.roundRect(p.x - 8 * u, p.y - 43 * u - bob, 16 * u, 19 * u, 4 * u);
  ctx.fill();
  ctx.fillStyle = "#a06a3e";
  ctx.beginPath();
  ctx.roundRect(p.x - 8 * u, p.y - 43 * u - bob, 16 * u, 7 * u, 3 * u);
  ctx.fill();
  const glow = 0.55 + Math.sin(state.time * 3.2) * 0.25;
  ellipse(ctx, p.x, p.y - 31 * u - bob, 4.6 * u, 4.6 * u, `rgba(255,226,140,${glow})`);
  // Head, hair and a wide travelling hat.
  ellipse(ctx, p.x, p.y - 52 * u - bob, 7.4 * u, 8 * u, "#e8b48c");
  // Seen from behind: hair covers the back of the head, tied in a braid.
  ctx.beginPath();
  ctx.arc(p.x, p.y - 53 * u - bob, 7.5 * u, Math.PI * 0.92, Math.PI * 2.08);
  ctx.quadraticCurveTo(p.x + 6 * u, p.y - 43 * u - bob, p.x + 2.5 * u, p.y - 42 * u - bob);
  ctx.lineTo(p.x - 2.5 * u, p.y - 42 * u - bob);
  ctx.quadraticCurveTo(p.x - 6 * u, p.y - 43 * u - bob, p.x - 7.4 * u, p.y - 52 * u - bob);
  ctx.closePath();
  ctx.fillStyle = "#5a3a26";
  ctx.fill();
  limb(ctx, p.x + 3 * u, p.y - 44 * u - bob, p.x + 6 * u, p.y - 34 * u - bob, 3.4 * u, "#5a3a26");
  ellipse(ctx, p.x, p.y - 58 * u - bob, 15 * u, 3.6 * u, "#c98a45");
  ctx.beginPath();
  ctx.arc(p.x, p.y - 58 * u - bob, 8.6 * u, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = "#dda558";
  ctx.fill();
  ctx.fillStyle = "#2e6a72";
  ctx.fillRect(p.x - 8.6 * u, p.y - 60.5 * u - bob, 17.2 * u, 3 * u);
}

export function drawCart(ctx, p, state) {
  const u = p.unit;
  const rolling = state.inCart && Math.abs(state.cartSpeed) > 10;
  ellipse(ctx, p.x, p.y, 34 * u, 7 * u, "rgba(24,38,28,.34)");
  // Dust puffs while driving.
  if (rolling) {
    for (let i = 0; i < 4; i++) {
      const t = (state.time * 2.4 + i * 0.27) % 1;
      ellipse(ctx, p.x - 26 * u - t * 22 * u, p.y - 3 * u - t * 9 * u,
        (4 + t * 8) * u, (2.5 + t * 4) * u, `rgba(216,196,150,${0.4 - t * 0.34})`);
    }
  }
  // Wheels with spokes that turn with distance travelled.
  for (const dx of [-24, 24]) {
    const wy = p.y - 11 * u;
    ctx.beginPath();
    ctx.arc(p.x + dx * u, wy, 11 * u, 0, Math.PI * 2);
    ctx.fillStyle = "#5a3f2a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + dx * u, wy, 8.6 * u, 0, Math.PI * 2);
    ctx.fillStyle = "#c9a86a";
    ctx.fill();
    ctx.strokeStyle = "#7a5a3b";
    ctx.lineWidth = Math.max(1, 1.7 * u);
    for (let i = 0; i < 4; i++) {
      const a = state.cartWheel + i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(p.x + dx * u - Math.cos(a) * 8 * u, wy - Math.sin(a) * 8 * u);
      ctx.lineTo(p.x + dx * u + Math.cos(a) * 8 * u, wy + Math.sin(a) * 8 * u);
      ctx.stroke();
    }
  }
  // Cart bed, side rails and seed sacks.
  ctx.fillStyle = "#9c6a3e";
  ctx.beginPath();
  ctx.roundRect(p.x - 34 * u, p.y - 30 * u, 68 * u, 15 * u, 4 * u);
  ctx.fill();
  ctx.fillStyle = "#b57f4a";
  ctx.fillRect(p.x - 34 * u, p.y - 30 * u, 68 * u, 5 * u);
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = Math.max(1, 2 * u);
  for (const dx of [-30, -15, 0, 15, 30]) {
    ctx.beginPath();
    ctx.moveTo(p.x + dx * u, p.y - 30 * u);
    ctx.lineTo(p.x + dx * u, p.y - 42 * u);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(p.x - 34 * u, p.y - 42 * u);
  ctx.lineTo(p.x + 34 * u, p.y - 42 * u);
  ctx.stroke();
  ellipse(ctx, p.x - 20 * u, p.y - 34 * u, 8.5 * u, 6 * u, "#d9c49a");
  ellipse(ctx, p.x + 22 * u, p.y - 33 * u, 7.8 * u, 5.6 * u, "#cbb287");
  ctx.fillStyle = "#a06a3e";
  ctx.fillRect(p.x - 7 * u, p.y - 40 * u, 15 * u, 11 * u);
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = Math.max(1, 1.3 * u);
  ctx.strokeRect(p.x - 7 * u, p.y - 40 * u, 15 * u, 11 * u);
  ellipse(ctx, p.x - 20 * u, p.y - 38 * u, 3 * u, 2.2 * u, "#ffe9a8");
  // Lantern pole at the front corner.
  limb(ctx, p.x + 32 * u, p.y - 30 * u, p.x + 36 * u, p.y - 62 * u, 2.4 * u, "#5a4632");
  ellipse(ctx, p.x + 36 * u, p.y - 64 * u, 5 * u, 6 * u, "#ffd98a");
  ctx.strokeStyle = "#5a4632";
  ctx.lineWidth = Math.max(1, 1.4 * u);
  ctx.strokeRect(p.x + 32.5 * u, p.y - 70 * u, 7 * u, 12 * u);
  if (state.inCart) {
    // Seated traveller holding the reins.
    const bob = rolling ? Math.sin(state.time * 9) * 1.1 * u : 0;
    ctx.beginPath();
    ctx.moveTo(p.x - 10 * u, p.y - 34 * u + bob);
    ctx.quadraticCurveTo(p.x - 11 * u, p.y - 56 * u + bob, p.x - 5 * u, p.y - 60 * u + bob);
    ctx.lineTo(p.x + 7 * u, p.y - 60 * u + bob);
    ctx.quadraticCurveTo(p.x + 12 * u, p.y - 50 * u + bob, p.x + 10 * u, p.y - 34 * u + bob);
    ctx.closePath();
    ctx.fillStyle = "#2e6a72";
    ctx.fill();
    limb(ctx, p.x + 8 * u, p.y - 55 * u + bob, p.x + 22 * u, p.y - 43 * u + bob, 4.4 * u, "#35757e");
    limb(ctx, p.x - 8 * u, p.y - 55 * u + bob, p.x + 16 * u, p.y - 40 * u + bob, 4.4 * u, "#2e6a72");
    ellipse(ctx, p.x + 1 * u, p.y - 68 * u + bob, 7.2 * u, 7.8 * u, "#e8b48c");
    ctx.beginPath();
    ctx.arc(p.x + 1 * u, p.y - 69 * u + bob, 7.3 * u, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(p.x + 7 * u, p.y - 59 * u + bob, p.x + 3 * u, p.y - 58 * u + bob);
    ctx.lineTo(p.x - 1 * u, p.y - 58 * u + bob);
    ctx.quadraticCurveTo(p.x - 5 * u, p.y - 59 * u + bob, p.x - 6.2 * u, p.y - 68 * u + bob);
    ctx.closePath();
    ctx.fillStyle = "#5a3a26";
    ctx.fill();
    ellipse(ctx, p.x + 1 * u, p.y - 74 * u + bob, 14.6 * u, 3.5 * u, "#c98a45");
    ctx.beginPath();
    ctx.arc(p.x + 1 * u, p.y - 74 * u + bob, 8.4 * u, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = "#dda558";
    ctx.fill();
  }
}

export function drawVillager(ctx, p, person, time) {
  const u = p.unit;
  const bob = Math.sin(time * 1.6 + person.x) * 0.7 * u;
  ellipse(ctx, p.x, p.y, 13 * u, 3.6 * u, "rgba(24,38,28,.3)");
  limb(ctx, p.x - 3.5 * u, p.y - 14 * u, p.x - 4 * u, p.y, 4.6 * u, "#4c4238");
  limb(ctx, p.x + 3.5 * u, p.y - 14 * u, p.x + 4 * u, p.y, 4.6 * u, "#584c40");
  ctx.beginPath();
  ctx.moveTo(p.x - 9 * u, p.y - 13 * u + bob);
  ctx.quadraticCurveTo(p.x - 10 * u, p.y - 34 * u + bob, p.x - 5 * u, p.y - 39 * u + bob);
  ctx.lineTo(p.x + 5 * u, p.y - 39 * u + bob);
  ctx.quadraticCurveTo(p.x + 10 * u, p.y - 34 * u + bob, p.x + 9 * u, p.y - 13 * u + bob);
  ctx.closePath();
  ctx.fillStyle = person.coat;
  ctx.fill();
  const wave = Math.sin(time * 2.2 + person.z) * 3 * u;
  limb(ctx, p.x - 8 * u, p.y - 35 * u + bob, p.x - 13 * u, p.y - 20 * u + bob, 4 * u, person.coat);
  limb(ctx, p.x + 8 * u, p.y - 35 * u + bob, p.x + 14 * u, p.y - 30 * u + bob + wave, 4 * u, person.coat);
  ellipse(ctx, p.x, p.y - 46 * u + bob, 6.6 * u, 7.2 * u, "#e8b48c");
  ctx.beginPath();
  ctx.arc(p.x, p.y - 48 * u + bob, 6.8 * u, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = person.hair || "#4a3423";
  ctx.fill();
  // Speech dot invites the player to press E nearby.
  ellipse(ctx, p.x + 12 * u, p.y - 56 * u + bob, 4.6 * u, 4.6 * u, "rgba(255,247,223,.92)");
  ctx.fillStyle = "#7a5a3b";
  ctx.font = `700 ${Math.max(8, 8 * u)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("!", p.x + 12 * u, p.y - 53.4 * u + bob);
  ctx.textAlign = "left";
}

export function drawAnimal(ctx, p, animal, time) {
  const u = p.unit;
  const hop = animal.kind === "rabbit" ? Math.abs(Math.sin(time * 5 + animal.x)) * 5 * u : 0;
  const graze = animal.kind !== "rabbit" ? Math.sin(time * 0.7 + animal.z) * 3 * u : 0;
  ellipse(ctx, p.x, p.y, (animal.kind === "rabbit" ? 9 : 20) * u, 3.6 * u, "rgba(24,38,28,.28)");
  if (animal.kind === "rabbit") {
    ellipse(ctx, p.x, p.y - 7 * u - hop, 10 * u, 7 * u, "#cbb8a6");
    ellipse(ctx, p.x + 9 * u, p.y - 11 * u - hop, 5.6 * u, 5.2 * u, "#d8c6b4");
    ellipse(ctx, p.x + 7 * u, p.y - 21 * u - hop, 2.2 * u, 7 * u, "#d8c6b4");
    ellipse(ctx, p.x + 12 * u, p.y - 21 * u - hop, 2.2 * u, 7 * u, "#cbb8a6");
    ellipse(ctx, p.x - 10 * u, p.y - 9 * u - hop, 3.4 * u, 3.4 * u, "#ffffff");
    return;
  }
  const coat = animal.kind === "goat" ? "#e6ded0" : "#b57f4a";
  const dark = animal.kind === "goat" ? "#b8ab94" : "#96663a";
  for (const dx of [-13, -7, 9, 15]) {
    limb(ctx, p.x + dx * u, p.y - 18 * u, p.x + dx * u, p.y, 3.4 * u, dark);
  }
  ellipse(ctx, p.x, p.y - 26 * u, 23 * u, 12 * u, coat);
  if (animal.kind === "deer") {
    ellipse(ctx, p.x - 8 * u, p.y - 29 * u, 3 * u, 2.2 * u, "rgba(255,244,220,.8)");
    ellipse(ctx, p.x + 4 * u, p.y - 24 * u, 2.6 * u, 2 * u, "rgba(255,244,220,.8)");
  }
  const headX = p.x + 27 * u, headY = p.y - 38 * u + graze;
  limb(ctx, p.x + 17 * u, p.y - 31 * u, headX - 4 * u, headY + 4 * u, 7 * u, coat);
  ellipse(ctx, headX, headY, 8 * u, 6 * u, coat);
  ellipse(ctx, headX + 7 * u, headY + 2 * u, 4 * u, 3.2 * u, dark);
  ellipse(ctx, headX + 1 * u, headY - 1 * u, 1.5 * u, 1.5 * u, "#2c2118");
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(1, 1.8 * u);
  if (animal.kind === "deer") {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(headX - 2 * u, headY - 5 * u);
      ctx.quadraticCurveTo(headX + side * 5 * u, headY - 17 * u, headX + side * 9 * u, headY - 22 * u);
      ctx.moveTo(headX + side * 3 * u, headY - 13 * u);
      ctx.lineTo(headX + side * 9 * u, headY - 15 * u);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(headX - 3 * u, headY - 7 * u, 6 * u, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ellipse(ctx, headX + 4 * u, headY + 8 * u, 2.6 * u, 5 * u, dark);
  }
  limb(ctx, p.x - 22 * u, p.y - 31 * u, p.x - 28 * u, p.y - 20 * u, 3.4 * u, dark);
}
