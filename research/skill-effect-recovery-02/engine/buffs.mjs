// Buff/debuff status manager for experimental plans. Status names, durations and stacking rules
// are a remake policy; exact client/server buff fields are UNKNOWN in examined C 8.1 client paths.
export class BuffManager {
  constructor(log = null) { this.log = log; }
  apply(unit, status, { sourceSkillId = null, duration = null, meta = {} } = {}) {
    unit.statuses ||= {};
    const prev = unit.statuses[status];
    let entry;
    if (status === 'poison') {
      entry = { ...prev, sourceSkillId, count: (prev?.count ?? 0) + 1 };
    } else {
      entry = { sourceSkillId, duration, ...meta };
    }
    unit.statuses[status] = entry;
    this._record({ kind: 'buff.apply', unit: unit.instanceId ?? unit.id, skillId: sourceSkillId, status, sourceSkillId, duration: entry.duration ?? null, before: prev ?? null, after: entry });
    return entry;
  }
  remove(unit, status, { sourceSkillId = null, reason = 'removed' } = {}) {
    unit.statuses ||= {};
    const prev = unit.statuses[status] ?? null;
    delete unit.statuses[status];
    this._record({ kind: 'buff.remove', unit: unit.instanceId ?? unit.id, skillId: sourceSkillId, status, sourceSkillId, reason, before: prev, after: null });
    return prev;
  }
  has(unit, status) { return Boolean(unit.statuses && unit.statuses[status]); }
  get(unit, status) { return unit.statuses ? unit.statuses[status] ?? null : null; }
  tick(unit) {
    if (!unit.statuses) return [];
    const expired = [];
    for (const [status, entry] of Object.entries(unit.statuses)) {
      if (entry && typeof entry.duration === 'number') {
        const before = structuredClone(entry);
        entry.duration -= 1;
        const willExpire = entry.duration <= 0;
        this._record({ kind: 'buff.tick', unit: unit.instanceId ?? unit.id, status, sourceSkillId: before.sourceSkillId ?? null, before, after: structuredClone(entry), expired: willExpire });
        if (willExpire) {
          expired.push(status);
          delete unit.statuses[status];
          this._record({ kind: 'buff.expire', unit: unit.instanceId ?? unit.id, status, sourceSkillId: before.sourceSkillId ?? null, before, after: null });
        }
      }
    }
    return expired;
  }
  _record(ev) { if (this.log) this.log.record(ev); }
}
