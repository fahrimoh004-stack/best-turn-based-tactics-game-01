// Seeded random numbers: the same seed always replays the same battle,
// which keeps screenshots deterministic and lets players share a seed.

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text ?? "crescent");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRng {
  constructor(seed) { this.state = (hashSeed(seed) || 1) >>> 0; this.seed = String(seed); }
  next() {
    // mulberry32: small, fast, good enough for hit rolls.
    this.state = (this.state + 0x6D2B79F5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min, max) { return min + Math.floor(this.next() * (max - min + 1)); }
  chance(percent) { return this.next() * 100 < percent; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}
