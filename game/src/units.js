// Units: heroes of the Crescent Guard and foes of the Eclipse Court.

import { CLASSES } from "./config.js";

const HERO_NAMES = {
  knight: "Bulan", archer: "Sari", mage: "Tirta", medic: "Lentera", lancer: "Komet",
};
const FOE_NAMES = {
  wolf: "Umbral Wolf", brute: "Eclipse Brute", stinger: "Thorn Stinger",
  hexer: "Void Hexer", warden: "Eclipse Warden",
};

let nextId = 1;
export function resetUnitIds() { nextId = 1; }

export function createUnit(kind, x, y, side, upgrades = {}, scale = 1) {
  const base = CLASSES[kind];
  const hpBonus = side === "hero" ? (upgrades.hp || 0) : 0;
  const maxHp = Math.round(base.hp * scale) + hpBonus;
  return {
    id: nextId++, kind, side, x, y,
    name: side === "hero" ? HERO_NAMES[kind] : FOE_NAMES[kind],
    label: base.label, icon: base.icon, color: base.color, dark: base.dark,
    maxHp, hp: maxHp,
    move: base.move + (side === "hero" ? (upgrades.move || 0) : 0),
    atk: base.atk + (side === "hero" ? (upgrades.atk || 0) : Math.round((scale - 1) * 4)),
    def: base.def, range: [...base.range], speed: base.speed,
    ability: base.ability, abilityText: base.abilityText,
    moved: false, acted: false, cooldown: 0, movedTiles: 0,
    flash: 0, dead: false, boss: kind === "warden",
  };
}

export function spawnMissionUnits(mission, upgrades = {}) {
  resetUnitIds();
  const scale = 1 + (mission.id - 1) * 0.06;
  const heroes = mission.heroes.map(([k, x, y]) => createUnit(k, x, y, "hero", upgrades));
  const foes = mission.foes.map(([k, x, y]) => createUnit(k, x, y, "foe", {}, scale));
  return [...heroes, ...foes];
}

export function livingUnits(units, side) {
  return units.filter((u) => !u.dead && u.hp > 0 && (!side || u.side === side));
}
export function unitAt(units, x, y) {
  return units.find((u) => !u.dead && u.hp > 0 && u.x === x && u.y === y) || null;
}
export function initiativeOrder(units) {
  // Turn-order strip: fastest first, heroes win ties.
  return livingUnits(units).sort((a, b) =>
    b.speed - a.speed || (a.side === b.side ? a.id - b.id : a.side === "hero" ? -1 : 1));
}
export function refreshSide(units, side) {
  for (const u of livingUnits(units, side)) {
    u.moved = false; u.acted = false; u.movedTiles = 0;
    if (u.cooldown > 0) u.cooldown -= 1;
  }
}
export function hpFraction(unit) { return Math.max(0, Math.min(1, unit.hp / unit.maxHp)); }
