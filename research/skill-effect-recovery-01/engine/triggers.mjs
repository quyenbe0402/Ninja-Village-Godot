// Trigger phases for direct skill types. These are inferred from skill_desc text, not from client combat code.
export const TRIGGER_BY_TYPE = {
  0: 'during_battle', 1: 'during_battle', 2: 'during_battle', 3: 'during_battle', 4: 'during_battle',
  5: 'during_battle', 7: 'during_battle', 10: 'on_death', 13: 'during_battle', 14: 'during_battle',
  15: 'passive', 16: 'reaction', 19: 'during_battle', 20: 'during_battle', 21: 'on_victory',
  22: 'during_battle', 30: 'on_death', 31: 'during_battle', 32: 'after_battle', 33: 'during_battle',
  34: 'during_battle', 35: 'during_battle', 37: 'during_battle', 38: 'during_battle',
  41: 'during_battle', 42: 'passive'
};
// Policy order used only in EXPERIMENTAL mode. Client/server priority is UNKNOWN.
export const PHASE_ORDER = ['reaction', 'during_battle', 'passive', 'on_death', 'on_victory', 'after_battle'];
export class TriggerSystem {
  triggerOf(type) { return TRIGGER_BY_TYPE[type] || 'UNKNOWN'; }
  typesForPhase(phase) { return Object.keys(TRIGGER_BY_TYPE).map(Number).filter(t => TRIGGER_BY_TYPE[t] === phase); }
  order(types) {
    return [...types].sort((a, b) => PHASE_ORDER.indexOf(this.triggerOf(a)) - PHASE_ORDER.indexOf(this.triggerOf(b)) || a - b);
  }
}
