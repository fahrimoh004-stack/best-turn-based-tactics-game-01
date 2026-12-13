// Enemy AI: every foe scores every reachable tile plus every target it
// could hit from there, then takes the best. Ranged foes keep distance,
// wolves hunt the weakest hero, everyone prefers cover and high ground.

import { manhattan, terrainAt, inRangeBand } from "./config.js";
import { reachableTiles } from "./pathfinding.js";
import { previewAttack } from "./combat.js";
import { livingUnits } from "./units.js";

export function chooseEnemyAction(foe, units, map, rng) {
  const heroes = livingUnits(units, "hero");
  if (!heroes.length) return { moveTo: { x: foe.x, y: foe.y }, target: null };
  const ranged = foe.range[1] >= 2;
  let best = null;

  for (const spot of reachableTiles(foe, units, map).tiles) {
    const terrain = terrainAt(map, spot.x, spot.y);
    let score = (terrain ? terrain.cover : 0) * 0.35 + (terrain && terrain.high ? 6 : 0);
    score -= spot.cost * 0.4;
    const nearest = Math.min(...heroes.map((h) => manhattan(spot, h)));
    // Melee closes in; ranged foes hover at their sweet-spot distance.
    score += ranged ? -Math.abs(nearest - foe.range[1]) * 4 : -nearest * 5;
    if (nearest === 1 && ranged && foe.range[0] > 1) score -= 18;

    let target = null, targetScore = -Infinity;
    for (const hero of heroes) {
      const d = manhattan(spot, hero);
      if (!inRangeBand(d, foe.range)) continue;
      const ghost = { ...foe, x: spot.x, y: spot.y };
      const preview = previewAttack(ghost, hero, map);
      let s = preview.damage * (preview.hit / 100) * 3;
      if (preview.lethal) s += 60;                    // finish wounded heroes
      s += (1 - hero.hp / hero.maxHp) * 14;            // focus the hurt
      if (hero.kind === "medic") s += 10;              // silence the healer
      if (hero.kind === "mage" || hero.kind === "archer") s += 5;
      if (preview.counter) s -= preview.counter.damage * 1.6;
      s += rng.next() * 2;                             // seeded tie-breaks
      if (s > targetScore) { targetScore = s; target = hero; }
    }
    const total = score + (target ? targetScore + 25 : 0);
    if (!best || total > best.total) best = { moveTo: { x: spot.x, y: spot.y }, target, total };
  }
  return best;
}

export function wardenBlastTarget(units) {
  // Boss special: the hero nearest the Warden takes eclipse damage.
  const warden = livingUnits(units, "foe").find((u) => u.boss);
  const heroes = livingUnits(units, "hero");
  if (!warden || !heroes.length) return null;
  return heroes.sort((a, b) => manhattan(warden, a) - manhattan(warden, b))[0];
}
