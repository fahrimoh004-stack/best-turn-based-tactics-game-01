// Combat maths: hit chance, damage preview, counters, healing, abilities.
// The preview the player confirms is exactly the roll that then happens.

import { CRIT_CHANCE, COUNTER_FACTOR, manhattan, terrainAt, inRangeBand } from "./config.js";

export function previewAttack(attacker, defender, map, opts = {}) {
  const atkTerrain = terrainAt(map, attacker.x, attacker.y);
  const defTerrain = terrainAt(map, defender.x, defender.y);
  const dist = manhattan(attacker, defender);
  let hit = 88 - (defTerrain ? defTerrain.cover : 0);
  if (atkTerrain && atkTerrain.high) hit += 15;
  if (defTerrain && defTerrain.high && !(atkTerrain && atkTerrain.high)) hit -= 10;
  if (dist >= 3) hit -= 6;
  if (opts.sureHit) hit = 100;
  hit = Math.max(25, Math.min(100, hit));
  const magic = attacker.kind === "mage" || attacker.kind === "hexer";
  const effectiveDef = magic ? Math.floor(defender.def / 2) : defender.def;
  let damage = Math.max(1, attacker.atk - effectiveDef + (opts.bonus || 0));
  if (atkTerrain && atkTerrain.high) damage += 1;
  const critDamage = Math.round(damage * 1.6);
  const canCounter = !opts.noCounter && defender.hp > damage &&
    inRangeBand(dist, defender.range) && defender.kind !== "medic";
  let counter = null;
  if (canCounter) {
    const c = previewAttack(defender, attacker, map, { noCounter: true });
    counter = { damage: Math.max(1, Math.round(c.damage * COUNTER_FACTOR)), hit: c.hit };
  }
  return { hit, damage, critChance: CRIT_CHANCE, critDamage, counter, dist,
           cover: defTerrain ? defTerrain.cover : 0,
           highGround: !!(atkTerrain && atkTerrain.high), lethal: damage >= defender.hp };
}

export function resolveAttack(attacker, defender, map, rng, opts = {}) {
  const preview = previewAttack(attacker, defender, map, opts);
  const events = [];
  if (!rng.chance(preview.hit)) {
    events.push({ type: "miss", unit: defender, text: "MISS" });
    return { preview, events, killed: false };
  }
  const crit = rng.chance(preview.critChance);
  const damage = crit ? preview.critDamage : preview.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  defender.flash = 1;
  events.push({ type: crit ? "crit" : "hit", unit: defender, text: (crit ? "CRIT " : "") + "-" + damage });
  if (defender.hp <= 0) {
    defender.dead = true;
    events.push({ type: "death", unit: defender, text: "✦" });
    return { preview, events, killed: true };
  }
  if (preview.counter && rng.chance(preview.counter.hit)) {
    attacker.hp = Math.max(0, attacker.hp - preview.counter.damage);
    attacker.flash = 1;
    events.push({ type: "counter", unit: attacker, text: "↩ -" + preview.counter.damage });
    if (attacker.hp <= 0) { attacker.dead = true; events.push({ type: "death", unit: attacker, text: "✦" }); }
  }
  return { preview, events, killed: false };
}

export function healAmount(medic) { return 10 + Math.floor(medic.atk / 2); }

export function applyHeal(medic, ally) {
  const amount = Math.min(healAmount(medic), ally.maxHp - ally.hp);
  ally.hp += amount;
  return amount;
}

export function abilityTargets(unit, units) {
  // Tiles/units the unit's special ability can affect right now.
  const foes = units.filter((u) => !u.dead && u.hp > 0 && u.side !== unit.side);
  const allies = units.filter((u) => !u.dead && u.hp > 0 && u.side === unit.side);
  switch (unit.kind) {
    case "knight": return foes.filter((f) => manhattan(unit, f) === 1);
    case "archer": return foes.filter((f) => { const d = manhattan(unit, f); return d >= 2 && d <= 4; });
    case "mage": return foes.filter((f) => manhattan(unit, f) <= 3);
    case "medic": return allies.filter((a) => manhattan(unit, a) <= 2 && a.hp < a.maxHp);
    case "lancer": return foes.filter((f) => inRangeBand(manhattan(unit, f), unit.range));
    default: return foes.filter((f) => inRangeBand(manhattan(unit, f), unit.range));
  }
}
