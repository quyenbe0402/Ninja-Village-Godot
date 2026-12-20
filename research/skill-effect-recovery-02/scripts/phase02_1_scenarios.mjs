// Controlled multi-round scenarios for Phase 02.1 coverage.
// These are EXPERIMENTAL simulation scenarios, not recovered gameplay.
import { createEngine, BattleSimulator, loadDatabase, TRIGGER_BY_TYPE } from '../engine/index.mjs';

export const zeros = n => Array(n).fill(0);
export const triggerOf = t => TRIGGER_BY_TYPE[t] || 'UNKNOWN';

// A helper skill id per type (direct collection) used as probe/helper actions inside scenarios.
let helperCache = null;
export function helperIds() {
  if (helperCache) return helperCache;
  const { db } = loadDatabase();
  const direct = Object.values(db.skills).filter(s => s.inDirectCollection);
  const byType = t => direct.filter(s => s.type === t).sort((a, b) => a.id - b.id)[0].id;
  helperCache = {
    type0: byType(0), type20: byType(20), type38: byType(38), type31: byType(31)
  };
  return helperCache;
}

// Main scenario: 3 rounds where possible, or 2 rounds for battle-ending triggers.
// Each scenario must produce at least one skill.action.result event for the target skill id.
export function buildMultiTurnScenario(skill) {
  const t = skill.type;
  const id = skill.id;
  const h = helperIds();
  const base = {
    allies: [{ id: 'a', power: 1000, skills: [id] }],
    enemies: [{ id: 'e', power: 10000, gender: 'M', skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id }],
    maxRounds: 3
  };
  switch (t) {
    case 2:
      base.allies[0].gearPower = 500;
      break;
    case 3:
      base.allies.unshift({ id: 'dead', power: 0, initialPower: 500, alive: false, skills: [] });
      base.enemies[0].power = 10000;
      break;
    case 4:
      base.enemies = [
        { id: 'e1', power: 1000, rootId: 'dup', skills: [] },
        { id: 'e2', power: 1000, rootId: 'dup', skills: [] }
      ];
      break;
    case 5:
      base.enemies[0].power = 10000;
      break;
    case 10:
      // Owner dies in round 1; one enemy is killed by the on_death effect, a second enemy stays alive so 3 rounds complete.
      base.allies = [
        { id: 'a', power: 100, skills: [id] },
        { id: 'dummy', power: 1000, skills: [] }
      ];
      base.enemies = [
        { id: 'e1', power: 1000, skills: [h.type38] },
        { id: 'e2', power: 10000, skills: [] }
      ];
      base.schedule = [{ round: 1, side: 'enemies', unitId: 'e1', skillId: h.type38 }];
      base.maxRounds = 3;
      break;
    case 13:
      base.enemies[0].power = 10000;
      break;
    case 14:
      base.allies[0].power = 500;
      base.enemies[0].power = 10000;
      break;
    case 15:
      // Round 1 enemy activates Ninjutsu -> passive type15 stores copiedNinjutsu.
      // Round 2 owner uses the copied skill -> copied_skill.use and status consumed. Round 3 enemy acts again.
      base.allies = [{ id: 'a', power: 1000, skills: [id, h.type0] }];
      base.enemies = [{ id: 'e', power: 1000, skills: [h.type0] }];
      base.schedule = [
        { round: 1, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 2, side: 'allies', unitId: 'a', skillId: h.type0 },
        { round: 3, side: 'enemies', unitId: 'e', skillId: h.type0 }
      ];
      base.maxRounds = 3;
      break;
    case 16:
      // Round 1 enemy Ninjutsu -> reaction negates enemy Ninjutsu. Round 2 enemy attempt blocked (negation consumed). Round 3 acts.
      base.allies = [{ id: 'a', power: 1000, skills: [id, h.type0] }];
      base.enemies = [{ id: 'e', power: 1000, skills: [h.type0] }];
      base.schedule = [
        { round: 1, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 2, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 3, side: 'enemies', unitId: 'e', skillId: h.type0 }
      ];
      base.maxRounds = 3;
      break;
    case 19:
    case 20:
      base.allies = [
        { id: 'dead', power: 0, initialPower: 500, alive: false, skills: [] },
        ...(t === 19 ? [{ id: 'dead2', power: 0, initialPower: 500, alive: false, skills: [] }] : []),
        { id: 'a', power: 1000, skills: [id] }
      ];
      base.enemies = [{ id: 'e', power: 10000, skills: [] }];
      base.schedule = [{ round: 1, side: 'allies', unitId: 'a', skillId: id }];
      base.maxRounds = 3;
      break;
    case 21:
    case 32:
      // Battle ends with ally victory in round 2; on_victory / after_battle runs at battle end.
      base.allies = [{ id: 'a', power: 6000, skills: [id, h.type38] }];
      base.enemies = [{ id: 'e', power: 3000, skills: [h.type0] }];
      base.schedule = [
        { round: 1, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 2, side: 'allies', unitId: 'a', skillId: h.type38 }
      ];
      base.maxRounds = 3;
      break;
    case 22:
      base.enemies[0].gearPower = 500;
      base.enemies[0].power = 10000;
      break;
    case 30:
      // Owner dies in round 1 -> disables enemy Ninjutsu. Rounds 2-3 enemy actions are blocked.
      base.allies = [
        { id: 'a', power: 100, skills: [id] },
        { id: 'dummy', power: 1000, skills: [] }
      ];
      base.enemies = [{ id: 'e', power: 1000, skills: [h.type38, h.type0] }];
      base.schedule = [
        { round: 1, side: 'enemies', unitId: 'e', skillId: h.type38 },
        { round: 2, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 3, side: 'enemies', unitId: 'e', skillId: h.type0 }
      ];
      base.maxRounds = 3;
      break;
    case 31:
      // Round 1: poison enemy e (power 100) then ally b kills e, poison remains on dead e.
      // Round 2: enemy healer tries to revive e -> blocked by poison in a later round.
      base.allies = [
        { id: 'a', power: 1000, skills: [id] },
        { id: 'b', power: 2000, skills: [h.type38] }
      ];
      base.enemies = [
        { id: 'e', power: 100, skills: [] },
        { id: 'healer', power: 1000, skills: [h.type20] }
      ];
      base.schedule = [
        { round: 1, side: 'allies', unitId: 'a', skillId: id },
        { round: 1, side: 'allies', unitId: 'b', skillId: h.type38 },
        { round: 2, side: 'enemies', unitId: 'healer', skillId: h.type20 }
      ];
      base.maxRounds = 3;
      break;
    case 33:
      base.allies[0].power = 1000;
      base.enemies[0].power = 500;
      break;
    case 34:
      // Silence enemy; enemy action round 2 blocked, round 3 acts after expiration.
      base.allies = [{ id: 'a', power: 1000, skills: [id] }];
      base.enemies = [{ id: 'e', power: 10000, skills: [h.type0] }];
      base.schedule = [
        { round: 1, side: 'allies', unitId: 'a', skillId: id },
        { round: 2, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 3, side: 'enemies', unitId: 'e', skillId: h.type0 }
      ];
      base.maxRounds = 3;
      break;
    case 38:
      // Ally higher BP: seal enemy and apply BP difference. Enemy round 2 blocked, round 3 acts after seal expires.
      base.allies = [{ id: 'a', power: 5000, skills: [id] }];
      base.enemies = [{ id: 'e', power: 4000, skills: [h.type0] }];
      base.schedule = [
        { round: 1, side: 'allies', unitId: 'a', skillId: id },
        { round: 2, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 3, side: 'enemies', unitId: 'e', skillId: h.type0 }
      ];
      base.maxRounds = 3;
      break;
    case 41:
      // Ally total lower: buffs all allies and seals enemies. Enemy round 2 blocked, round 3 acts after seal expires.
      base.allies = [{ id: 'a', power: 500, skills: [id] }, { id: 'b', power: 500, skills: [] }];
      base.enemies = [{ id: 'e', power: 3000, skills: [h.type0] }];
      base.schedule = [
        { round: 1, side: 'allies', unitId: 'a', skillId: id },
        { round: 2, side: 'enemies', unitId: 'e', skillId: h.type0 },
        { round: 3, side: 'enemies', unitId: 'e', skillId: h.type0 }
      ];
      base.maxRounds = 3;
      break;
    case 42:
      // Enemy kills marked Sasuke in round 1 -> marked Naruto passive triggers (berserk + immunity, enemy BP 1).
      // Round 2 enemy hostile attempt is blocked by immunity. Battle continues because enemy BP is 1 (alive).
      base.allies = [
        { id: 'sasuke', power: 100, isCommemSusanooSasuke: true, skills: [] },
        { id: 'naruto', power: 1000, isNaruto: true, skills: [id, h.type0] }
      ];
      base.enemies = [{ id: 'e', power: 1000, skills: [h.type38] }];
      base.schedule = [
        { round: 1, side: 'enemies', unitId: 'e', skillId: h.type38 },
        { round: 2, side: 'enemies', unitId: 'e', skillId: h.type38 }
      ];
      base.maxRounds = 3;
      break;
    default:
      // Instantaneous effect types: apply once in round 1 and keep both sides alive through 3 rounds.
      base.enemies[0].power = Math.max(10000, Number(base.enemies[0].power) || 10000);
      break;
  }
  return base;
}

// Blocked-activation scenario for during_battle skills: actor starts sealed.
export function buildBlockedScenario(skill) {
  const t = skill.type;
  const id = skill.id;
  return {
    allies: [{ id: 'a', power: 1000, skills: [id], statuses: { seal: { sourceSkillId: 21336, duration: 2 } } }],
    enemies: [{ id: 'e', power: 10000, gender: 'M', skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id }],
    maxRounds: 1
  };
}

// Expiry probe for skills that emit a finite-duration status.
export function buildExpiryScenario(skill) {
  const t = skill.type;
  const id = skill.id;
  const h = helperIds();
  if (t === 16) {
    // Enemy Ninjutsu triggers negation; enemy does not act again, so duration expires naturally.
    return {
      allies: [{ id: 'a', power: 1000, skills: [id, h.type0] }],
      enemies: [{ id: 'e', power: 1000, skills: [h.type0] }],
      schedule: [{ round: 1, side: 'enemies', unitId: 'e', skillId: h.type0 }],
      maxRounds: 3
    };
  }
  if (t === 38) {
    return {
      allies: [{ id: 'a', power: 5000, skills: [id] }],
      enemies: [{ id: 'e', power: 4000, skills: [] }],
      schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id }],
      maxRounds: 3
    };
  }
  if (t === 41) {
    return {
      allies: [{ id: 'a', power: 500, skills: [id] }, { id: 'b', power: 500, skills: [] }],
      enemies: [{ id: 'e', power: 3000, skills: [] }],
      schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id }],
      maxRounds: 3
    };
  }
  // type 34 silence
  return {
    allies: [{ id: 'a', power: 1000, skills: [id] }],
    enemies: [{ id: 'e', power: 10000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id }],
    maxRounds: 3
  };
}

export function runScenario({ db, paramMap, engineMode = 'EXPERIMENTAL', skill, scenario, seed = 1, script = null, type13Model = 'B' }) {
  const { engine } = createEngine({ db, paramMap, mode: engineMode, seed, script, type13Model });
  const sim = new BattleSimulator(engine);
  try {
    return { sim, result: sim.run(scenario) };
  } catch (e) {
    return { sim, result: { error: String(e), events: [], rounds: [], rngLog: [], outcome: 'error' } };
  }
}

export function analyzeScenario(skill, result) {
  if (result.error) {
    return {
      executed: false, error: result.error, roundsCompleted: 0, tested: false, applied: false,
      blocked: false, expired: false, crossRound: false, sawResult: false, sawAppliedAction: false,
      resultOutcomes: [], eventCount: 0
    };
  }
  const evs = result.events || [];
  const id = Number(skill.id);
  const roundsCompleted = (result.rounds || []).length;
  const skillResults = evs.filter(e => e.kind === 'skill.action.result' && Number(e.skillId) === id);
  const sawResult = skillResults.length > 0;
  const outcomeSet = [...new Set(skillResults.map(e => e.outcome))];
  const applied = skillResults.some(e => e.outcome === 'applied');
  const blocked = skillResults.some(e => e.outcome === 'blocked');
  const sawAppliedAction = evs.some(e => e.kind === 'skill.experimental.action' && Number(e.skillId) === id && e.skipped !== true);
  const expiredEvents = evs.filter(e => e.kind === 'buff.expire' && (e.before?.sourceSkillId === id || e.sourceSkillId === id));
  const expired = expiredEvents.length > 0;
  const tested = roundsCompleted >= 2 && sawResult;
  return {
    executed: true, error: null, roundsCompleted, tested, applied: applied && sawAppliedAction,
    blocked, expired, sawResult, sawAppliedAction, resultOutcomes: outcomeSet, eventCount: evs.length,
    expiredStatuses: expiredEvents.map(e => e.status)
  };
}

// Cross-round interaction evidence (Phase 02.2, deliberately strict):
// - the status/effect must be attributed to this skill id and the same target instanceId;
// - the consequence event must come after the application (seq and round);
// - the consequence round must be greater than the application round;
// - explicit state assertions (active status, final state) must agree.
export function hasCrossRoundEvidence(skill, result, mainScenario) {
  if (!result || result.error) return false;
  const t = skill.type;
  const id = Number(skill.id);
  const evs = (result.events || []).filter(e => e && Number.isFinite(Number(e.seq))).sort((a, b) => Number(a.seq) - Number(b.seq));
  const seq = e => Number(e.seq);
  // Status events do not carry a round field; borrow the current round from the event stream.
  const roundBySeq = new Map();
  let currentRound = null;
  for (const e of evs) {
    if (Number.isFinite(Number(e.round))) currentRound = Number(e.round);
    roundBySeq.set(seq(e), currentRound);
  }
  const round = e => (Number.isFinite(Number(e.round)) ? Number(e.round) : roundBySeq.get(seq(e)) ?? null);
  const sameUnit = (a, b) => a != null && b != null && String(a) === String(b);
  const appliedBySkill = status => evs.filter(e => e.kind === 'buff.apply' && e.status === status && Number(e.sourceSkillId) === id);
  // True when the last application of `status` on `unit` before event `before` came from this skill and has not expired/removed.
  const statusActiveAt = (unit, status, before) => {
    const prior = evs.filter(e => seq(e) < seq(before) && sameUnit(e.unit, unit)
      && ((e.kind === 'buff.apply' && e.status === status) || (e.kind === 'buff.remove' && e.status === status) || (e.kind === 'buff.expire' && e.status === status)));
    const last = prior[prior.length - 1];
    return Boolean(last && last.kind === 'buff.apply' && Number(last.sourceSkillId) === id);
  };
  const finalUnit = unit => [...(result.finalState?.allies || []), ...(result.finalState?.enemies || [])]
    .find(u => sameUnit(u.instanceId, unit));
  switch (t) {
    case 5: {
      const apply = evs.find(e => e.kind === 'skill.experimental.action' && Number(e.skillId) === id && e.status === 'nextTurnDebtPct' && e.skipped !== true);
      if (!apply) return false;
      return evs.some(e => e.kind === 'unit.next_turn_debt' && e.applied === true
        && sameUnit(e.target, apply.target) && Number(e.sourceSkillId) === id
        && seq(e) > seq(apply) && round(e) > round(apply));
    }
    case 15: {
      const apply = appliedBySkill('copiedNinjutsu').find(e => e.after?.skillId != null);
      if (!apply) return false;
      const copiedSkillId = Number(apply.after.skillId);
      const use = evs.find(e => e.kind === 'copied_skill.use' && sameUnit(e.unitId, apply.unit)
        && Number(e.sourceSkillId) === id && Number(e.skillId) === copiedSkillId
        && seq(e) > seq(apply) && round(e) > round(apply));
      if (!use) return false;
      return evs.some(e => e.kind === 'buff.remove' && sameUnit(e.unit, apply.unit) && e.status === 'copiedNinjutsu'
        && e.reason === 'copied_skill_used' && Number(e.before?.sourceSkillId) === id
        && seq(e) > seq(apply) && seq(e) < seq(use));
    }
    case 16: {
      return appliedBySkill('ninjutsuNegated').some(apply => {
        const blocked = evs.find(e => e.kind === 'skill.action.result' && e.blockedBy === 'ninjutsuNegated'
          && sameUnit(e.unitId, apply.unit) && seq(e) > seq(apply) && round(e) > round(apply));
        if (blocked) {
          const consumed = evs.some(e => e.kind === 'buff.remove' && e.status === 'ninjutsuNegated' && sameUnit(e.unit, apply.unit)
            && e.reason === 'negated_skill_consumed' && Number(e.before?.sourceSkillId) === id
            && seq(e) > seq(apply) && seq(e) < seq(blocked));
          return consumed;
        }
        return evs.some(e => e.kind === 'buff.expire' && e.status === 'ninjutsuNegated' && sameUnit(e.unit, apply.unit)
          && Number(e.sourceSkillId) === id && seq(e) > seq(apply) && round(e) > round(apply));
      });
    }
    case 19:
    case 20: {
      const roundsCompleted = (result.rounds || []).length;
      const reviveApplies = evs.filter(e => e.kind === 'skill.experimental.action' && Number(e.skillId) === id
        && e.op === 'revivePct' && e.skipped !== true && e.aliveAfter === true && Number(e.after) > 0);
      return reviveApplies.some(apply => {
        const revive = evs.find(e => e.kind === 'unit.revive' && Number(e.skillId) === id
          && sameUnit(e.targetInstanceId, apply.target) && seq(e) > seq(apply) && round(e) === round(apply));
        if (!revive) return false;
        if (roundsCompleted <= round(revive)) return false; // the revived state must survive into a later round
        const unit = finalUnit(revive.targetInstanceId);
        return Boolean(unit && unit.alive === true && Number(unit.power) > 0);
      });
    }
    case 30: {
      return appliedBySkill('ninjutsuDisabled').some(apply => {
        const blocked = evs.find(e => e.kind === 'skill.action.result' && e.blockedBy === 'ninjutsuDisabled'
          && sameUnit(e.unitId, apply.unit) && seq(e) > seq(apply) && round(e) > round(apply));
        if (!blocked || !statusActiveAt(apply.unit, 'ninjutsuDisabled', blocked)) return false;
        const unit = finalUnit(apply.unit);
        return Boolean(unit && unit.statuses?.ninjutsuDisabled && Number(unit.statuses.ninjutsuDisabled.sourceSkillId) === id);
      });
    }
    case 31: {
      return appliedBySkill('poison').some(apply => {
        const blockedRevive = evs.find(e => e.kind === 'skill.experimental.action_skip' && /poisoned/.test(e.reason || '')
          && sameUnit(e.target, apply.unit) && seq(e) > seq(apply) && round(e) > round(apply));
        if (!blockedRevive || !statusActiveAt(apply.unit, 'poison', blockedRevive)) return false;
        const unit = finalUnit(apply.unit);
        return Boolean(unit && unit.statuses?.poison && Number(unit.statuses.poison.count) >= 1);
      });
    }
    case 34:
    case 38:
    case 41: {
      const status = t === 34 ? 'silence' : 'seal';
      return appliedBySkill(status).some(apply => {
        const blocked = evs.find(e => e.kind === 'skill.action.result' && e.blockedBy === status
          && sameUnit(e.unitId, apply.unit) && seq(e) > seq(apply) && round(e) > round(apply));
        if (blocked && statusActiveAt(apply.unit, status, blocked)) return true;
        return evs.some(e => e.kind === 'buff.expire' && e.status === status && sameUnit(e.unit, apply.unit)
          && Number(e.sourceSkillId) === id && seq(e) > seq(apply) && round(e) > round(apply));
      });
    }
    case 42: {
      const applies = evs.filter(e => e.kind === 'buff.apply' && Number(e.sourceSkillId) === id
        && (e.status === 'berserk' || e.status === 'immuneNinjutsu'));
      const targets = [...new Set(applies.map(e => String(e.unit)))];
      return targets.some(unit => {
        const lastBerserk = applies.filter(e => e.status === 'berserk' && sameUnit(e.unit, unit)).pop();
        const lastImmune = applies.filter(e => e.status === 'immuneNinjutsu' && sameUnit(e.unit, unit)).pop();
        if (!lastBerserk || !lastImmune) return false;
        const blocked = evs.find(e => e.kind === 'effect.blocked_immunity' && sameUnit(e.target, unit)
          && seq(e) > seq(lastBerserk) && seq(e) > seq(lastImmune) && round(e) > round(lastBerserk) && round(e) > round(lastImmune));
        return Boolean(blocked && statusActiveAt(unit, 'immuneNinjutsu', blocked));
      });
    }
    default:
      return false;
  }
}

export const TERMINAL_OR_ENDING_TYPES = new Set([10, 21, 30, 32]);
