// Crescent Tactics — board geometry, terrain rules and class definitions.
// One place for every number the tactics rules share, so combat, AI and
// rendering always agree about what a forest or a knight means.

export const BOARD = { cols: 12, rows: 9, tile: 56, x: 24, y: 96 };
export const VIEW = { width: 1280, height: 720 };
export const TITLE = "Sang Bulan — Crescent Tactics";

export const TERRAIN = {
  ".": { name: "Moonlit plain", cost: 1, cover: 0,  passable: true,  glyph: "" },
  "F": { name: "Pine forest",   cost: 2, cover: 22, passable: true,  glyph: "♣" },
  "H": { name: "High ground",   cost: 2, cover: 8,  passable: true,  glyph: "▲", high: true },
  "W": { name: "River",         cost: 99, cover: 0, passable: false, glyph: "≈" },
  "#": { name: "Ruined wall",   cost: 99, cover: 0, passable: false, glyph: "▦" },
  "S": { name: "Moon shrine",   cost: 1, cover: 12, passable: true,  glyph: "☾", shrine: true },
  "B": { name: "Stone bridge",  cost: 1, cover: 0,  passable: true,  glyph: "=" },
  "R": { name: "Ember rocks",   cost: 2, cover: 14, passable: true,  glyph: "◆" },
};

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) return null;
  return TERRAIN[map[y][x]] || TERRAIN["."];
}
export function terrainChar(map, x, y) {
  if (x < 0 || y < 0 || x >= BOARD.cols || y >= BOARD.rows) return "#";
  return map[y][x];
}

// Player classes: silhouettes differ (sword, bow, staff, lantern, lance).
export const CLASSES = {
  knight: { label: "Moon Knight", icon: "⚔", hp: 34, move: 4, atk: 11, def: 4, range: [1, 1], speed: 6,
            ability: "Crescent Cleave", abilityText: "Hit every adjacent foe", color: "#f6cd69", dark: "#8a5a12" },
  archer: { label: "Star Archer", icon: "➶", hp: 24, move: 4, atk: 10, def: 2, range: [2, 3], speed: 9,
            ability: "Volley of Stars", abilityText: "Strike a foe at range 2-4, sure hit", color: "#7ee0a3", dark: "#14532d" },
  mage:   { label: "Tide Mage", icon: "✦", hp: 22, move: 3, atk: 12, def: 1, range: [1, 2], speed: 7,
            ability: "Lunar Nova", abilityText: "Blast a tile and its neighbours", color: "#b79cff", dark: "#4c1d95" },
  medic:  { label: "Lantern Medic", icon: "✚", hp: 25, move: 4, atk: 6, def: 2, range: [1, 2], speed: 8,
            ability: "Dawn Lantern", abilityText: "Heal every ally within 2 tiles", color: "#ffd7e8", dark: "#9d2c5c" },
  lancer: { label: "Comet Lancer", icon: "♞", hp: 29, move: 5, atk: 10, def: 3, range: [1, 2], speed: 10,
            ability: "Comet Charge", abilityText: "Bonus damage after moving 3+ tiles", color: "#7cc7ff", dark: "#155e8a" },
  // Enemy force of the Eclipse Court.
  wolf:   { label: "Umbral Wolf", icon: "♟", hp: 20, move: 5, atk: 8, def: 1, range: [1, 1], speed: 11,
            ability: "Pounce", abilityText: "Fast melee hunter", color: "#c4b5fd", dark: "#3b2d63" },
  brute:  { label: "Eclipse Brute", icon: "♜", hp: 40, move: 3, atk: 12, def: 4, range: [1, 1], speed: 4,
            ability: "Slam", abilityText: "Slow, armoured, heavy", color: "#fca5a5", dark: "#7f1d1d" },
  stinger:{ label: "Thorn Stinger", icon: "♝", hp: 22, move: 4, atk: 9, def: 2, range: [2, 3], speed: 8,
            ability: "Thorn Shot", abilityText: "Keeps its distance and shoots", color: "#fda4af", dark: "#881337" },
  hexer:  { label: "Void Hexer", icon: "♞", hp: 21, move: 3, atk: 11, def: 1, range: [1, 2], speed: 7,
            ability: "Void Bolt", abilityText: "Magic ignores half of defence", color: "#e879f9", dark: "#701a75" },
  warden: { label: "Eclipse Warden", icon: "♛", hp: 58, move: 3, atk: 14, def: 5, range: [1, 2], speed: 6,
            ability: "Total Eclipse", abilityText: "Boss: blasts the nearest hero", color: "#fbbf24", dark: "#451a03" },
};

export const ABILITY_COOLDOWN = 3;
export const CRIT_CHANCE = 12;
export const COUNTER_FACTOR = 0.65;

export function tileCenter(x, y) {
  return { px: BOARD.x + x * BOARD.tile + BOARD.tile / 2,
           py: BOARD.y + y * BOARD.tile + BOARD.tile / 2 };
}
export function pixelToTile(px, py) {
  const x = Math.floor((px - BOARD.x) / BOARD.tile);
  const y = Math.floor((py - BOARD.y) / BOARD.tile);
  return (x >= 0 && y >= 0 && x < BOARD.cols && y < BOARD.rows) ? { x, y } : null;
}
export function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
export function inRangeBand(dist, range) { return dist >= range[0] && dist <= range[1]; }
