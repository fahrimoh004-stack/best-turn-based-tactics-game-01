// Crescent Tactics — game state and turn flow.
// Player phase: each hero moves once and acts once, in any order.
// Enemy phase: the Eclipse Court answers, one foe at a time.

import { BOARD, manhattan, terrainChar, inRangeBand, tileCenter, ABILITY_COOLDOWN } from "./config.js";
import { SeededRng } from "./rng.js";
import { missionById, MISSIONS } from "./maps.js";
import { spawnMissionUnits, livingUnits, unitAt, refreshSide } from "./units.js";
import { reachableTiles, pathTo, attackTilesFrom } from "./pathfinding.js";
import { previewAttack, resolveAttack, applyHeal, healAmount, abilityTargets } from "./combat.js";
import { chooseEnemyAction, wardenBlastTarget } from "./ai.js";
import { SoundBank } from "./audio.js";
import { drawGame } from "./render.js";
import { attachInput } from "./input.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const sound = new SoundBank();

const state = {
  screen: "title", mission: MISSIONS[0], units: [], round: 1, phase: "hero",
  selected: null, cursor: { x: 1, y: 4 }, hoverUnit: null,
  moveTiles: [], attackTiles: [], abilityUnits: [], abilityMode: false,
  pathPreview: null, preview: null, previewTarget: null, reach: null,
  log: [], hint: "", floaters: [], banner: "", bannerUntil: 0,
  unlocked: 1, campaignCursor: 0, upgrades: { hp: 0, atk: 0, move: 0 },
  rng: new SeededRng("crescent"), stars: "", endLine: "", busy: false,
};
try {
  const saved = JSON.parse(localStorage.getItem("crescent-tactics") || "null");
  if (saved) { state.unlocked = saved.unlocked || 1; state.upgrades = saved.upgrades || state.upgrades; }
} catch { /* private mode: campaign simply starts fresh */ }
function saveProgress() {
  try { localStorage.setItem("crescent-tactics", JSON.stringify({ unlocked: state.unlocked, upgrades: state.upgrades })); }
  catch { /* ignore */ }
}
function log(line) { state.log.push(line); if (state.log.length > 8) state.log.shift(); }
function banner(text, ms = 1400) { state.banner = text; state.bannerUntil = performance.now() + ms; }
function floater(unit, text, color) {
  const c = tileCenter(unit.x, unit.y);
  state.floaters.push({ text, color, px: c.px, py: c.py - 26, age: 0 });
}
function playEvents(events) {
  for (const e of events) {
    if (e.type === "miss") { floater(e.unit, e.text, "#cdbd8d"); sound.miss(); }
    if (e.type === "hit" || e.type === "counter") { floater(e.unit, e.text, "#ffb3b3"); sound.hit(); }
    if (e.type === "crit") { floater(e.unit, e.text, "#ffe066"); sound.crit(); }
    if (e.type === "death") { floater(e.unit, e.text, "#ffffff"); sound.death(); log(e.unit.name + " falls ✦"); }
  }
}

function startMission(id, seed) {
  state.mission = missionById(id);
  state.rng = new SeededRng(seed || ("mission-" + id + "-" + Date.now() % 100000));
  state.units = spawnMissionUnits(state.mission, state.upgrades);
  state.round = 1; state.phase = "hero"; state.screen = "battle"; state.busy = false;
  state.selected = null; state.preview = null; state.previewTarget = null;
  state.moveTiles = []; state.attackTiles = []; state.abilityUnits = []; state.abilityMode = false;
  state.log = [state.mission.brief];
  state.hint = "Click a hero, then a blue tile. E ends your turn.";
  const first = livingUnits(state.units, "hero")[0];
  state.cursor = first ? { x: first.x, y: first.y } : { x: 0, y: 0 };
  banner("☾ " + state.mission.name);
}
function showCampaign() { state.screen = "campaign"; state.campaignCursor = Math.min(state.unlocked, 6) - 1; }

function refreshOverlays() {
  const u = state.selected;
  state.moveTiles = []; state.attackTiles = []; state.abilityUnits = []; state.pathPreview = null;
  if (!u || u.acted || state.phase !== "hero") return;
  if (!u.moved) {
    state.reach = reachableTiles(u, state.units, state.mission.map);
    state.moveTiles = state.reach.tiles.filter((t) => !(t.x === u.x && t.y === u.y));
  } else state.reach = null;
  if (state.abilityMode) state.abilityUnits = abilityTargets(u, state.units);
  else state.attackTiles = attackTilesFrom(u, u)
    .filter((t) => { const o = unitAt(state.units, t.x, t.y); return o && o.side !== u.side; });
}
function select(unit) {
  state.selected = unit; state.preview = null; state.previewTarget = null; state.abilityMode = false;
  if (unit) { state.cursor = { x: unit.x, y: unit.y }; sound.select();
    state.hint = unit.acted ? unit.name + " has acted — Tab for the next hero."
      : unit.name + ": blue = move, red = attack, Q = " + unit.ability + "."; }
  refreshOverlays();
}
function clearSelection() {
  state.selected = null; state.preview = null; state.previewTarget = null; state.abilityMode = false;
  state.moveTiles = []; state.attackTiles = []; state.abilityUnits = []; state.pathPreview = null;
}
function afterAction(unit) {
  unit.acted = true; unit.moved = true;
  clearSelection();
  if (checkEnd()) return;
  const next = livingUnits(state.units, "hero").find((h) => !h.acted);
  if (next) select(next);
  else state.hint = "All heroes have acted — press E to end the turn.";
}
function moveSelectedTo(x, y) {
  const u = state.selected;
  const path = state.reach ? pathTo(state.reach, u, { x, y }) : null;
  u.movedTiles = path ? path.length - 1 : manhattan(u, { x, y });
  u.x = x; u.y = y; u.moved = true; state.cursor = { x, y };
  sound.move(); log(u.name + " moves to " + terrainName(x, y) + ".");
  refreshOverlays();
  if (checkEnd()) return;
  state.hint = "Now strike a red foe, heal, use Q, or Wait (W).";
}
function terrainName(x, y) {
  const ch = terrainChar(state.mission.map, x, y);
  return { ".": "the plain", F: "the pines ♣", H: "high ground ▲", S: "the shrine ☾",
           B: "the bridge", R: "ember rocks ◆" }[ch] || "cover";
}
function strike(attacker, defender, opts = {}) {
  const { events } = resolveAttack(attacker, defender, state.mission.map, state.rng, opts);
  playEvents(events);
  log(attacker.name + " strikes " + defender.name + ".");
}
function useAbilityOn(target) {
  const u = state.selected;
  if (!u || u.cooldown > 0) return;
  sound.ability();
  if (u.kind === "knight") {
    for (const foe of abilityTargets(u, state.units)) strike(u, foe, { noCounter: true });
    log(u.name + " — Crescent Cleave!");
  } else if (u.kind === "archer") {
    strike(u, target, { sureHit: true, bonus: 2, noCounter: true });
  } else if (u.kind === "mage") {
    for (const foe of livingUnits(state.units, "foe").filter((f) => manhattan(f, target) <= 1)) {
      strike(u, foe, { bonus: 1, noCounter: true });
    }
    log(u.name + " — Lunar Nova ✦");
  } else if (u.kind === "medic") {
    for (const ally of abilityTargets(u, state.units)) {
      const healed = applyHeal(u, ally); floater(ally, "+" + healed, "#8affc1");
    }
    sound.heal(); log(u.name + " — Dawn Lantern heals the guard.");
  } else if (u.kind === "lancer") {
    const bonus = u.movedTiles >= 3 ? 5 : 1;
    strike(u, target, { bonus, noCounter: true });
    log(u.name + " — Comet Charge (+" + bonus + ")!");
  }
  u.cooldown = ABILITY_COOLDOWN;
  afterAction(u);
}
function healAlly(medic, ally) {
  const healed = applyHeal(medic, ally);
  floater(ally, "+" + healed, "#8affc1"); sound.heal();
  log(medic.name + " heals " + ally.name + " for " + healed + ".");
  afterAction(medic);
}

function checkEnd() {
  const heroes = livingUnits(state.units, "hero");
  const foes = livingUnits(state.units, "foe");
  if (!heroes.length) return endMission(false, "Every hero has fallen.");
  const m = state.mission;
  if (m.win === "shrine" && heroes.some((h) => terrainChar(m.map, h.x, h.y) === "S")) {
    return endMission(true, "The crescent shrine burns bright again ☾");
  }
  if (m.win === "boss" && !foes.some((f) => f.boss)) return endMission(true, "The Eclipse Warden shatters into starlight.");
  if (!foes.length) return endMission(true, "The Eclipse Court is routed.");
  return false;
}
function endMission(won, line) {
  state.screen = won ? "victory" : "defeat";
  state.endLine = line;
  state.stars = state.round <= state.mission.par ? "★★★" : state.round <= state.mission.par + 3 ? "★★☆" : "★☆☆";
  clearSelection();
  if (won) {
    sound.victory();
    if (state.mission.id >= state.unlocked && state.mission.id < 6) state.unlocked = state.mission.id + 1;
    saveProgress();
  } else sound.defeat();
  return true;
}

function endTurn() {
  if (state.screen !== "battle" || state.phase !== "hero" || state.busy) return;
  clearSelection();
  state.phase = "foe"; state.busy = true;
  banner("🌑 Eclipse turn"); sound.turn();
  const foes = livingUnits(state.units, "foe").sort((a, b) => b.speed - a.speed);
  let i = 0;
  const step = () => {
    if (state.screen !== "battle") { state.busy = false; return; }
    if (i >= foes.length) return startHeroRound();
    const foe = foes[i++];
    if (foe.dead || foe.hp <= 0) return step();
    const action = chooseEnemyAction(foe, state.units, state.mission.map, state.rng);
    foe.x = action.moveTo.x; foe.y = action.moveTo.y; foe.moved = true;
    if (action.target && !action.target.dead) {
      setTimeout(() => { strike(foe, action.target); foe.acted = true;
        if (!checkEnd()) setTimeout(step, 420); else state.busy = false; }, 300);
    } else { foe.acted = true; setTimeout(step, 300); }
  };
  setTimeout(step, 650);
}
function startHeroRound() {
  state.busy = false;
  if (checkEnd()) return;
  state.round += 1; state.phase = "hero";
  refreshSide(state.units, "hero"); refreshSide(state.units, "foe");
  // Shrine keeper + boss eclipse blast, once per round.
  for (const h of livingUnits(state.units, "hero")) {
    if (terrainChar(state.mission.map, h.x, h.y) === "S" && h.hp < h.maxHp) {
      h.hp = Math.min(h.maxHp, h.hp + 5); floater(h, "+5 ☾", "#8affc1");
    }
  }
  if (state.round % 3 === 0) {
    const victim = wardenBlastTarget(state.units);
    if (victim) {
      victim.hp = Math.max(0, victim.hp - 7); victim.flash = 1;
      floater(victim, "🌑 -7", "#e879f9"); sound.ability();
      log("Total Eclipse blasts " + victim.name + "!");
      if (victim.hp <= 0) victim.dead = true;
      if (checkEnd()) return;
    }
  }
  banner("☾ Round " + state.round + " — your turn"); sound.turn();
  const first = livingUnits(state.units, "hero").find((h) => !h.acted);
  if (first) select(first);
}

const actions = {
  hover(tile) {
    if (state.screen !== "battle" || !tile) { state.hoverUnit = null; return; }
    state.hoverUnit = unitAt(state.units, tile.x, tile.y);
    if (state.selected && state.reach && !state.selected.moved) {
      state.pathPreview = pathTo(state.reach, state.selected, tile);
    }
  },
  tile(x, y) {
    if (state.screen !== "battle" || state.phase !== "hero" || state.busy) return;
    state.cursor = { x, y };
    const clicked = unitAt(state.units, x, y);
    const sel = state.selected;
    if (sel && !sel.acted) {
      if (state.abilityMode) {
        if (state.abilityUnits.some((u) => u.id === (clicked || {}).id)) return useAbilityOn(clicked);
        if (sel.kind === "medic" || sel.kind === "knight") return useAbilityOn(sel);
      }
      if (clicked && clicked.side === "foe" && inRangeBand(manhattan(sel, clicked), sel.range)) {
        if (state.previewTarget && state.previewTarget.id === clicked.id) {
          state.preview = null; state.previewTarget = null;
          strike(sel, clicked); return afterAction(sel);
        }
        state.previewTarget = clicked;
        state.preview = previewAttack(sel, clicked, state.mission.map);
        sound.select(); return;
      }
      if (sel.kind === "medic" && clicked && clicked.side === "hero" && clicked.id !== sel.id &&
          manhattan(sel, clicked) <= 2 && clicked.hp < clicked.maxHp) return healAlly(sel, clicked);
      if (!sel.moved && state.moveTiles.some((t) => t.x === x && t.y === y)) return moveSelectedTo(x, y);
    }
    if (clicked && clicked.side === "hero") select(clicked);
    else if (clicked) { state.hoverUnit = clicked; }
    else clearSelection();
  },
  cursor(dx, dy) {
    if (state.screen === "campaign") {
      state.campaignCursor = Math.max(0, Math.min(5, state.campaignCursor + dx));
      return;
    }
    if (state.screen !== "battle") return;
    state.cursor = {
      x: Math.max(0, Math.min(BOARD.cols - 1, state.cursor.x + dx)),
      y: Math.max(0, Math.min(BOARD.rows - 1, state.cursor.y + dy)),
    };
    actions.hover(state.cursor);
  },
  confirm() {
    if (state.screen === "title") return showCampaign();
    if (state.screen === "campaign") return actions.campaignPick(state.campaignCursor);
    if (state.screen === "victory" || state.screen === "defeat") return actions.button("next");
    if (state.screen === "battle" && state.cursor) actions.tile(state.cursor.x, state.cursor.y);
  },
  cancel() {
    if (state.screen === "help") { state.screen = state.helpFrom || "title"; return; }
    if (state.previewTarget) { state.preview = null; state.previewTarget = null; return; }
    if (state.abilityMode) { state.abilityMode = false; refreshOverlays(); return; }
    clearSelection();
  },
  nextUnit() {
    if (state.screen !== "battle") return;
    const ready = livingUnits(state.units, "hero").filter((h) => !h.acted);
    if (!ready.length) { state.hint = "All heroes have acted — E ends the turn."; return; }
    const idx = state.selected ? ready.findIndex((h) => h.id === state.selected.id) : -1;
    select(ready[(idx + 1) % ready.length]);
  },
  campaignPick(i) {
    state.campaignCursor = i;
    const mission = MISSIONS[i];
    if (mission.id <= state.unlocked) startMission(mission.id);
    else banner("🔒 Win mission " + (mission.id - 1) + " first", 1200);
  },
  toggleHelp() {
    if (state.screen === "help") state.screen = state.helpFrom || "title";
    else { state.helpFrom = state.screen === "battle" ? "battle" : "title"; state.screen = "help"; }
  },
  toggleMute() { banner(sound.toggleMute() ? "🔇 Muted" : "🔊 Sound on", 900); },
  button(id) {
    sound.ensure();
    if (id === "campaign") return showCampaign();
    if (id === "help") return actions.toggleHelp();
    if (state.screen === "victory" && id === "next") { state.screen = "upgrade"; return; }
    if (state.screen === "defeat" && id === "next") return startMission(state.mission.id);
    if (id.startsWith("up-")) {
      if (id === "up-hp") state.upgrades.hp += 4;
      if (id === "up-atk") state.upgrades.atk += 1;
      if (id === "up-move") state.upgrades.move += 1;
      saveProgress(); sound.heal();
      const nextId = Math.min(6, state.mission.id + 1);
      if (state.mission.id >= 6) return showCampaign();
      return startMission(nextId);
    }
    if (state.screen !== "battle" || state.phase !== "hero" || state.busy) return;
    if (id === "endturn") return endTurn();
    if (id === "restart") return startMission(state.mission.id);
    if (!state.selected || state.selected.acted) { state.hint = "Select a hero first."; return; }
    if (id === "wait") { log(state.selected.name + " waits."); return afterAction(state.selected); }
    if (id === "ability") {
      const u = state.selected;
      if (u.cooldown > 0) { state.hint = u.ability + " recharges in " + u.cooldown + " rounds."; return; }
      state.abilityMode = !state.abilityMode;
      state.hint = state.abilityMode ? "✦ " + u.ability + ": " + u.abilityText + " — click a violet target."
        : "Ability cancelled.";
      refreshOverlays();
      if (state.abilityMode && (u.kind === "medic" || u.kind === "knight") && !state.abilityUnits.length) {
        state.hint = "No valid target for " + u.ability + " yet.";
      }
    }
  },
  // Screenshot staging helpers (also handy for debugging in console).
  startMission, showCampaign, refreshOverlays,
  teleport(kind, x, y) { const u = state.units.find((v) => v.kind === kind); if (u) { u.x = x; u.y = y; } },
  selectKind(kind) { const u = state.units.find((v) => v.kind === kind); if (u) select(u); },
  markMoved(kind) { const u = state.units.find((v) => v.kind === kind); if (u) { u.moved = true; refreshOverlays(); } },
  previewKind(kind) {
    const foe = state.units.find((v) => v.kind === kind);
    if (foe && state.selected) {
      state.previewTarget = foe;
      state.preview = previewAttack(state.selected, foe, state.mission.map);
      state.cursor = { x: foe.x, y: foe.y };
    }
  },
  woundKind(kind, amount) { const u = state.units.find((v) => v.kind === kind); if (u) u.hp = Math.max(1, u.hp - amount); },
};

attachInput(canvas, state, actions);
const params = new URLSearchParams(location.search);
if (params.get("shot")) stageShot(state, params.get("shot"), actions);
canvas.focus();

let last = performance.now();
function frame(now) {
  const dt = now - last; last = now;
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < 1150);
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 260);
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
