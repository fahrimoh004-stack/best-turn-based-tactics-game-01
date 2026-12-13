// Rendering: moonlit battlefield, class silhouettes, range overlays,
// initiative strip, HUD panels and every screen (title/campaign/help/end).

import { BOARD, VIEW, TITLE, terrainChar, tileCenter, TERRAIN } from "./config.js";
import { MISSIONS } from "./maps.js";
import { initiativeOrder, hpFraction, livingUnits } from "./units.js";

const INK = "#f6ecd2", GOLD = "#f6cd69", DIM = "#b9ac86", PANEL = "rgba(16,20,48,.92)";

export function drawGame(ctx, state, now) {
  drawSky(ctx, now);
  if (state.screen === "title") return drawTitle(ctx, state, now);
  if (state.screen === "campaign") return drawCampaign(ctx, state, now);
  drawBattle(ctx, state, now);
  if (state.screen === "help") drawHelp(ctx);
  if (state.screen === "victory" || state.screen === "defeat") drawEnd(ctx, state);
  if (state.screen === "upgrade") drawUpgrade(ctx, state);
}

function drawSky(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, "#0a1030"); g.addColorStop(0.55, "#131c47"); g.addColorStop(1, "#1d2757");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % VIEW.width, y = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(now / 900 + i));
    ctx.fillStyle = "#fff7d6"; ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Crescent moon, top right.
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(1196, 62, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0d1436"; ctx.beginPath(); ctx.arc(1212, 52, 30, 0, Math.PI * 2); ctx.fill();
}
function text(ctx, s, x, y, size = 18, color = INK, align = "left", bold = false) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.font = (bold ? "bold " : "") + size + "px Georgia, serif";
  ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL; ctx.strokeStyle = "rgba(246,205,105,.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
export function buttonRects(state) {
  // Clickable HUD buttons, shared by render + input hit-testing.
  if (state.screen === "title") return [
    { id: "campaign", x: 490, y: 452, w: 300, h: 54, label: "▶  Campaign" },
    { id: "help", x: 490, y: 522, w: 300, h: 46, label: "How to play  (H)" },
  ];
  if (state.screen === "victory" || state.screen === "defeat") return [
    { id: "next", x: 490, y: 470, w: 300, h: 54, label: state.screen === "victory" ? "Choose a blessing ▶" : "Try again ↻" },
    { id: "campaign", x: 490, y: 540, w: 300, h: 44, label: "Campaign map" },
  ];
  if (state.screen === "upgrade") return [
    { id: "up-hp", x: 250, y: 360, w: 240, h: 120, label: "♥ +4 Max HP" },
    { id: "up-atk", x: 520, y: 360, w: 240, h: 120, label: "⚔ +1 Attack" },
    { id: "up-move", x: 790, y: 360, w: 240, h: 120, label: "♞ +1 Movement" },
  ];
  if (state.screen !== "battle") return [];
  return [
    { id: "ability", x: 724, y: 560, w: 158, h: 44, label: "✦ Ability (Q)" },
    { id: "wait", x: 892, y: 560, w: 158, h: 44, label: "Wait (W)" },
    { id: "endturn", x: 1060, y: 560, w: 196, h: 44, label: "End Turn ⏎ (E)" },
    { id: "help", x: 724, y: 614, w: 158, h: 36, label: "Help (H)" },
    { id: "restart", x: 892, y: 614, w: 158, h: 36, label: "Restart (R)" },
    { id: "campaign", x: 1060, y: 614, w: 196, h: 36, label: "Campaign map" },
  ];
}
function drawButtons(ctx, state) {
  for (const b of buttonRects(state)) {
    const hot = b.id === "endturn" || b.id === "campaign" && state.screen !== "battle";
    ctx.fillStyle = hot ? "#8a5a12" : "rgba(38,48,102,.95)";
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, b.h > 80 ? 24 : 18, INK, "center", true);
  }
}

function drawTitle(ctx, state, now) {
  text(ctx, "☾", 640, 150, 92, GOLD, "center");
  text(ctx, TITLE, 640, 252, 54, INK, "center", true);
  text(ctx, "Lead the Crescent Guard across six moonlit battlefields.", 640, 306, 22, DIM, "center");
  text(ctx, "Move, strike from cover, heal the wounded — rout the Eclipse Court.", 640, 338, 22, DIM, "center");
  // Hero parade: the five classes with their icons.
  const heroes = [["⚔","Moon Knight"],["➶","Star Archer"],["✦","Tide Mage"],["✚","Lantern Medic"],["♞","Comet Lancer"]];
  heroes.forEach(([icon, label], i) => {
    const x = 340 + i * 150, bob = Math.sin(now / 500 + i) * 4;
    ctx.fillStyle = "rgba(246,205,105,.14)"; ctx.beginPath(); ctx.arc(x, 404 + bob, 34, 0, Math.PI * 2); ctx.fill();
    text(ctx, icon, x, 404 + bob, 36, GOLD, "center", true);
    text(ctx, label, x, 448, 15, DIM, "center");
  });
  drawButtons(ctx, state);
  text(ctx, "Keyboard + mouse + touch  ·  M mute  ·  a make.fun bounty game", 640, 620, 16, DIM, "center");
}

function drawCampaign(ctx, state, now) {
  text(ctx, "☾  Campaign — the road to the Eclipse", 640, 64, 36, INK, "center", true);
  text(ctx, "Win a mission to unlock the next. Blessings: ♥+" + state.upgrades.hp +
    " HP · ⚔+" + state.upgrades.atk + " atk · ♞+" + state.upgrades.move + " move", 640, 104, 18, DIM, "center");
  // Winding road of mission nodes.
  ctx.strokeStyle = "rgba(246,205,105,.5)"; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
  ctx.beginPath();
  MISSIONS.forEach((m, i) => {
    const p = missionNode(i);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke(); ctx.setLineDash([]);
  MISSIONS.forEach((m, i) => {
    const p = missionNode(i);
    const unlocked = m.id <= state.unlocked, done = m.id < state.unlocked;
    ctx.fillStyle = done ? "#8a5a12" : unlocked ? "#2b3a7d" : "#232946";
    ctx.strokeStyle = unlocked ? GOLD : "#5a648f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, done ? "✓" : unlocked ? String(m.id) : "🔒", p.x, p.y - 8, 34, INK, "center", true);
    text(ctx, "par " + m.par, p.x, p.y + 26, 14, DIM, "center");
    text(ctx, m.name, p.x, p.y + 78, 18, unlocked ? INK : DIM, "center", true);
    text(ctx, m.objective, p.x, p.y + 102, 13, DIM, "center");
  });
  const sel = MISSIONS[state.campaignCursor] || MISSIONS[0];
  panel(ctx, 240, 560, 800, 104);
  text(ctx, sel.id + ". " + sel.name + " — " + sel.objective, 640, 592, 21, GOLD, "center", true);
  wrapText(ctx, sel.brief, 640, 626, 740, 17, INK);
  text(ctx, "Click a mission or use ← → then Enter", 640, 690, 15, DIM, "center");
}
export function missionNode(i) {
  return { x: 150 + i * 196, y: i % 2 === 0 ? 300 : 400 };
}
function wrapText(ctx, s, cx, y, maxW, size, color) {
  ctx.font = size + "px Georgia, serif";
  const words = s.split(" "); const lines = []; let line = "";
  for (const w of words) {
    if (ctx.measureText(line + " " + w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + " " + w : w;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => text(ctx, l, cx, y + i * (size + 5), size, color, "center"));
}

const TILE_COLORS = {
  ".": ["#2e4a3a", "#33523f"], "F": ["#1d3a2a", "#22452f"], "H": ["#6b5a35", "#77653c"],
  "W": ["#1c4e7d", "#22619c"], "#": ["#4a4a58", "#555564"], "S": ["#5c4a8a", "#6a56a0"],
  "B": ["#7a6248", "#866c50"], "R": ["#6e3b2e", "#7d4536"],
};
function drawBattle(ctx, state, now) {
  const { mission, units } = state;
  text(ctx, "☾ " + mission.id + ". " + mission.name, 24, 34, 26, INK, "left", true);
  text(ctx, mission.objective, 24, 64, 16, GOLD, "left");
  text(ctx, "Round " + state.round + " · " + (state.phase === "hero" ? "Your turn" : "Eclipse turn") +
    " · seed " + state.rng.seed, 1140, 34, 16, DIM, "right");
  drawInitiativeStrip(ctx, state);

  // Tiles + terrain.
  for (let y = 0; y < BOARD.rows; y++) for (let x = 0; x < BOARD.cols; x++) {
    const ch = terrainChar(mission.map, x, y);
    const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile;
    ctx.fillStyle = TILE_COLORS[ch][(x + y) % 2];
    ctx.fillRect(px, py, BOARD.tile, BOARD.tile);
    drawTerrainDetail(ctx, ch, px, py, x, y, now);
    ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 1;
    ctx.strokeRect(px + .5, py + .5, BOARD.tile - 1, BOARD.tile - 1);
  }
  // Movement range (blue), attack range (red), ability targets (violet).
  for (const t of state.moveTiles) overlay(ctx, t, "rgba(70,150,255,.58)");
  for (const t of state.attackTiles) overlay(ctx, t, "rgba(255,70,70,.52)");
  for (const u of state.abilityUnits) overlay(ctx, u, "rgba(200,120,255,.45)");
  // Path preview dots.
  if (state.pathPreview) for (const p of state.pathPreview) {
    const c = tileCenter(p.x, p.y);
    ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(c.px, c.py, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Cursor + selection.
  if (state.cursor) ring(ctx, state.cursor, "#ffffff", 3);
  if (state.selected) ring(ctx, state.selected, GOLD, 4);
  if (state.previewTarget) ring(ctx, state.previewTarget, "#ff5a5a", 4);

  for (const u of livingUnits(units)) drawUnit(ctx, u, state, now);
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    text(ctx, f.text, f.px, f.py - f.age / 22, 24, f.color, "center", true);
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, state);
  drawButtons(ctx, state);
  if (state.banner && now < state.bannerUntil) {
    panel(ctx, 340, 300, 600, 84, 16);
    text(ctx, state.banner, 640, 342, 34, GOLD, "center", true);
  }
}
function overlay(ctx, t, color) {
  ctx.fillStyle = color;
  ctx.fillRect(BOARD.x + t.x * BOARD.tile + 3, BOARD.y + t.y * BOARD.tile + 3, BOARD.tile - 6, BOARD.tile - 6);
}
function ring(ctx, t, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.strokeRect(BOARD.x + t.x * BOARD.tile + 2, BOARD.y + t.y * BOARD.tile + 2, BOARD.tile - 4, BOARD.tile - 4);
}
function drawTerrainDetail(ctx, ch, px, py, x, y, now) {
  const cx = px + 28, cy = py + 28;
  if (ch === "F") {
    ctx.fillStyle = "#123524";
    for (const [ox, oy, s] of [[-12, 8, 20], [10, 6, 24], [0, -8, 26]]) {
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy - s); ctx.lineTo(cx + ox - 11, cy + oy + 10);
      ctx.lineTo(cx + ox + 11, cy + oy + 10); ctx.closePath(); ctx.fill();
    }
  } else if (ch === "H") {
    ctx.fillStyle = "rgba(255,233,168,.75)";
    ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx - 16, cy + 12); ctx.lineTo(cx + 16, cy + 12);
    ctx.closePath(); ctx.fill();
  } else if (ch === "W") {
    ctx.strokeStyle = "rgba(190,230,255,.7)"; ctx.lineWidth = 2;
    const wob = Math.sin(now / 600 + x + y) * 3;
    ctx.beginPath(); ctx.moveTo(px + 8, cy + wob); ctx.quadraticCurveTo(cx, cy - 8 + wob, px + 48, cy + wob); ctx.stroke();
  } else if (ch === "#") {
    ctx.fillStyle = "#33333f"; ctx.fillRect(px + 6, py + 10, 44, 36);
    ctx.strokeStyle = "#6b6b7d"; ctx.strokeRect(px + 6, py + 10, 44, 36);
    ctx.beginPath(); ctx.moveTo(px + 6, py + 28); ctx.lineTo(px + 50, py + 28); ctx.stroke();
  } else if (ch === "S") {
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5c4a8a"; ctx.beginPath(); ctx.arc(cx + 7, cy - 5, 13, 0, Math.PI * 2); ctx.fill();
  } else if (ch === "B") {
    ctx.fillStyle = "rgba(60,42,26,.8)";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4, py + 8 + i * 12, 48, 5);
  } else if (ch === "R") {
    ctx.fillStyle = "#3f231c";
    ctx.beginPath(); ctx.moveTo(cx - 16, cy + 14); ctx.lineTo(cx - 4, cy - 14); ctx.lineTo(cx + 14, cy + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff9a5a"; ctx.beginPath(); ctx.arc(cx - 4, cy - 8, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function drawInitiativeStrip(ctx, state) {
  // Turn order: fastest first; spent heroes dim, current phase outlined.
  const order = initiativeOrder(state.units);
  text(ctx, "Turn order →", 724, 34, 14, DIM, "left");
  order.slice(0, 12).forEach((u, i) => {
    const x = 724 + i * 44, y = 62;
    ctx.fillStyle = u.side === "hero" ? "rgba(38,64,120,.95)" : "rgba(96,32,48,.95)";
    ctx.strokeStyle = u.side === state.phase ? GOLD : "rgba(255,255,255,.25)";
    ctx.lineWidth = u.side === state.phase ? 2.5 : 1;
    ctx.beginPath(); ctx.roundRect(x, y - 18, 40, 36, 8); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = u.acted ? 0.35 : 1;
    text(ctx, u.icon, x + 20, y - 4, 19, u.color, "center", true);
    text(ctx, String(u.speed), x + 20, y + 11, 11, DIM, "center");
    ctx.globalAlpha = 1;
  });
}
function drawUnit(ctx, u, state, now) {
  const { px, py } = tileCenter(u.x, u.y);
  const bob = u.side === "hero" && !u.acted && state.phase === "hero" ? Math.sin(now / 380 + u.id) * 2 : 0;
  // Shadow + body disc in class colour.
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(px, py + 20, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = u.acted && u.side === "hero" ? 0.55 : 1;
  const grad = ctx.createRadialGradient(px - 8, py - 12 + bob, 4, px, py + bob, 26);
  grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.25, u.color); grad.addColorStop(1, u.dark);
  ctx.fillStyle = u.flash > 0 ? "#ffffff" : grad;
  ctx.strokeStyle = u.side === "hero" ? GOLD : "#ff8a8a"; ctx.lineWidth = u.boss ? 4 : 2.5;
  ctx.beginPath(); ctx.arc(px, py + bob, u.boss ? 25 : 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Cat ears: every Crescent Guard hero is a moon-cat; foes get horns.
  ctx.fillStyle = u.dark;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(px + s * 14, py - 14 + bob); ctx.lineTo(px + s * 20, py - 28 + bob); ctx.lineTo(px + s * 4, py - 20 + bob);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, u.icon, px, py + 1 + bob, u.boss ? 28 : 23, "#141a38", "center", true);
  ctx.globalAlpha = 1;
  // HP bar + numbers.
  const w = 44, frac = hpFraction(u);
  ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fillRect(px - w / 2, py + 24, w, 8);
  ctx.fillStyle = frac > 0.5 ? "#5ee08a" : frac > 0.25 ? "#f6cd69" : "#ff5a5a";
  ctx.fillRect(px - w / 2 + 1, py + 25, (w - 2) * frac, 6);
  text(ctx, u.hp + "/" + u.maxHp, px, py + 40, 11, INK, "center", true);
  if (u.cooldown > 0 && u.side === "hero") text(ctx, "⏳" + u.cooldown, px + 20, py - 20, 12, "#cdbd8d", "center");
}
function drawHud(ctx, state) {
  panel(ctx, 716, 96, 548, 448);
  const sel = state.selected, hover = state.hoverUnit;
  const shown = state.previewTarget || hover || sel;
  let y = 126;
  if (shown) {
    text(ctx, shown.icon + " " + shown.name + " — " + shown.label, 736, y, 24, shown.color, "left", true); y += 32;
    text(ctx, "HP " + shown.hp + "/" + shown.maxHp + "   Move " + shown.move + "   Atk " + shown.atk +
      "   Def " + shown.def + "   Range " + shown.range[0] + "-" + shown.range[1] + "   Speed " + shown.speed,
      736, y, 17, INK); y += 28;
    const terrain = TERRAIN[state.mission.map[shown.y][shown.x]];
    text(ctx, "Terrain: " + terrain.name + (terrain.cover ? " (cover " + terrain.cover + ")" : "") +
      (terrain.high ? " (+hit/+dmg)" : ""), 736, y, 16, DIM); y += 28;
    text(ctx, "✦ " + shown.ability + ": " + shown.abilityText +
      (shown.cooldown ? "  ⏳ " + shown.cooldown + " rounds" : ""), 736, y, 16, "#d8c9ff"); y += 34;
  } else {
    text(ctx, "Select a hero ☾", 736, y, 24, GOLD, "left", true); y += 34;
    text(ctx, "Blue tiles = movement · red = attack range", 736, y, 17, INK); y += 28;
  }
  if (state.preview && sel && state.previewTarget) {
    const p = state.preview;
    ctx.fillStyle = "rgba(120,30,40,.55)"; ctx.beginPath(); ctx.roundRect(732, y - 16, 516, 118, 10); ctx.fill();
    text(ctx, "⚔ " + sel.name + " → " + state.previewTarget.name, 748, y + 6, 20, INK, "left", true);
    text(ctx, "Damage " + p.damage + (p.lethal ? "  ☠ LETHAL" : "") + "   Hit " + p.hit + "%" +
      "   Crit " + p.critChance + "% (" + p.critDamage + ")", 748, y + 36, 18, GOLD);
    text(ctx, p.counter ? "Counter: " + p.counter.damage + " dmg at " + p.counter.hit + "%"
      : "No counterattack", 748, y + 62, 17, INK);
    text(ctx, "Click target again / Enter to strike · Esc cancels", 748, y + 88, 15, DIM);
    y += 128;
  } else if (state.abilityMode && sel) {
    text(ctx, "✦ " + sel.ability + " — choose a highlighted target", 736, y, 19, "#d8c9ff", "left", true); y += 32;
  }
  // Objective tracker + message log.
  const foes = livingUnits(state.units, "foe").length;
  const heroes = livingUnits(state.units, "hero").length;
  text(ctx, "Heroes " + heroes + "  ·  Foes " + foes + "  ·  Par " + state.mission.par + " rounds", 736, y, 17, GOLD); y += 30;
  for (const line of state.log.slice(-5)) { text(ctx, "· " + line, 736, y, 15, DIM); y += 22; }
  text(ctx, state.hint, 736, 524, 15, "#9fd8ff");
}
function drawHelp(ctx) {
  ctx.fillStyle = "rgba(4,6,20,.78)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 70, 700, 580, 18);
  text(ctx, "How to play ☾", 640, 116, 36, GOLD, "center", true);
  const lines = [
    "Each round your heroes act first, in any order: move + one action.",
    "Click a hero → blue tiles are movement (forest/hills cost 2).",
    "Then red tiles are attack range. Click a foe to see damage,",
    "hit %, crit and counter — click again (or Enter) to strike.",
    "Forest ♣ and rocks ◆ give cover · hills ▲ give +hit/+damage.",
    "Rivers ≈ and walls ▦ block movement. The shrine ☾ heals.",
    "✦ Abilities (Q) cool down for 3 rounds. Medics heal allies.",
    "Keyboard: arrows or A·S·D cursor · Enter select · Esc cancel",
    "Tab next hero · Q ability · W wait · E end turn · R restart",
    "H help · M mute. Mouse and touch work everywhere.",
    "Win missions to unlock the next and choose a blessing.",
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 172 + i * 36, 20, INK, "center"));
  text(ctx, "Press H or Esc to return", 640, 610, 16, DIM, "center");
}
function drawEnd(ctx, state) {
  ctx.fillStyle = "rgba(4,6,20,.62)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 170, 600, 430, 18);
  const win = state.screen === "victory";
  text(ctx, win ? "☾ Victory!" : "🌑 The eclipse wins…", 640, 238, 46, win ? GOLD : "#fca5a5", "center", true);
  text(ctx, state.mission.name + " · " + state.round + " rounds (par " + state.mission.par + ")",
    640, 292, 21, INK, "center");
  text(ctx, win ? state.stars + "  " + state.endLine : state.endLine, 640, 334, 20, DIM, "center");
  text(ctx, "Heroes standing: " + livingUnits(state.units, "hero").length +
    " · Foes left: " + livingUnits(state.units, "foe").length, 640, 372, 18, INK, "center");
  drawButtons(ctx, state);
}
function drawUpgrade(ctx, state) {
  ctx.fillStyle = "rgba(4,6,20,.66)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 190, 150, 900, 400, 18);
  text(ctx, "☾ Choose a moon blessing", 640, 216, 38, GOLD, "center", true);
  text(ctx, "It applies to every hero for the rest of the campaign.", 640, 262, 20, DIM, "center");
  drawButtons(ctx, state);
  text(ctx, "Press 1, 2 or 3", 640, 522, 16, DIM, "center");
}
