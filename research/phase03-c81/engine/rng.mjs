// Deterministic RNG for offline experimentation. This is a remake policy, not a recovered C 8.1 RNG.
export class DeterministicRNG {
  constructor(seed = 1, script = null) {
    this.seed = seed >>> 0;
    this.state = this.seed;
    this.script = script;
    this.log = [];
  }
  nextUint32() {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0;
    return this.state;
  }
  draw(limit = 100) {
    if (!Number.isInteger(limit) || limit <= 0 || limit > 2 ** 32) throw new Error('limit must be an integer between 1 and 2^32');
    if (this.script) {
      const raw = this.script[this.log.length];
      if (!Number.isInteger(raw) || raw < 0 || raw >= limit) throw new Error('bad scripted draw');
      this.log.push({ raw, limit, value: raw });
      return raw;
    }
    const cutoff = 2 ** 32 - (2 ** 32 % limit);
    for (;;) {
      const raw = this.nextUint32();
      if (raw < cutoff) {
        const value = Math.floor(raw / (cutoff / limit));
        this.log.push({ raw, limit, value });
        return value;
      }
    }
  }
  // percent may be fractional; compares with 0..1 uniform scaled to 10000 basis points.
  chance(percent) {
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error('bad percent');
    return this.draw(10000) < Math.round(percent * 100);
  }
}
