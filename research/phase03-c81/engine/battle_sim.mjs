// Deterministic multi-turn battle simulator for EXPERIMENTAL mode only.
// Every rule here is an offline simulation policy, not a recovered C 8.1 formula.
// Original trigger order, durations, stacking, RNG and target selection remain UNKNOWN.
const OPPOSITE = { allies: 'enemies', enemies: 'allies' };
const BLOCKING = ['seal', 'silence', 'ninjutsuDisabled', 'ninjutsuNegated'];
export const TARGETS_NEEDING_ENEMY = new Set(['current_enemy', 'enemy', 'all_enemy', 'all_enemies', 'enemy_team', 'allies+enemies', 'ally_naruto']);

// Phase 02.2 hard limits. They make every battle finite before execution starts.
export const MAX_ROUNDS = 100;
export const MAX_UNITS_PER_SIDE = 32;
export const MAX_SCHEDULE_ENTRIES = 2000;
export const MAX_EXTRA_ACTIONS_PER_UNIT_ROUND = 4;
export const MAX_TRIGGER_DEPTH_LIMIT = 16;
export const MAX_POWER = 1e15;
const MAX_IDENTIFIER_LENGTH = 128;

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// Identifiers must be non-empty strings or finite numbers with no control characters.
function validateIdentifier(value, label) {
  if (typeof value !== 'string' && typeof value !== 'number') throw new Error(`invalid ${label}: must be a string or a finite number`);
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`invalid ${label}: must be finite`);
  const text = String(value);
  if (text.trim().length === 0) throw new Error(`invalid ${label}: empty identifier`);
  if (text.length > MAX_IDENTIFIER_LENGTH) throw new Error(`invalid ${label}: longer than ${MAX_IDENTIFIER_LENGTH} characters`);
  if (/[\u0000-\u001f]/.test(text)) throw new Error(`invalid ${label}: contains control characters`);
  return text;
}

export function validateNumberField(value, label, { min = 0, max = MAX_POWER, integer = false } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`invalid ${label}: must be a finite number`);
  if (integer && !Number.isInteger(value)) throw new Error(`invalid ${label}: must be an integer`);
  if (value < min) throw new Error(`invalid ${label}: must be >= ${min}`);
  if (value > max) throw new Error(`invalid ${label}: must be <= ${max}`);
  return value;
}

// Validate one raw unit before any clone, log or RNG use.
function validateUnitRaw(raw, side, index) {
  if (!isPlainObject(raw)) throw new Error(`invalid ${side} unit at index ${index}: must be an object`);
  for (const field of ['id', 'heroId', 'characterId', 'cardId', 'instanceId', 'rootId']) {
    if (raw[field] != null) validateIdentifier(raw[field], `${side} unit ${index} ${field}`);
  }
  if (raw.power != null) validateNumberField(raw.power, `${side} unit ${index} power`);
  if (raw.initialPower != null) validateNumberField(raw.initialPower, `${side} unit ${index} initialPower`);
  if (raw.gearPower != null) validateNumberField(raw.gearPower, `${side} unit ${index} gearPower`);
  if (raw.damageDealt != null) validateNumberField(raw.damageDealt, `${side} unit ${index} damageDealt`);
  if (raw.nextTurnDebtPct != null) validateNumberField(raw.nextTurnDebtPct, `${side} unit ${index} nextTurnDebtPct`, { min: 0, max: 100 });
  if (raw.alive != null && typeof raw.alive !== 'boolean') throw new Error(`invalid ${side} unit ${index} alive: must be boolean`);
  if (raw.statuses != null && !isPlainObject(raw.statuses)) throw new Error(`invalid ${side} unit ${index} statuses: must be an object`);
  const power = Number(raw.power ?? 0);
  if (raw.alive === false && power > 0) throw new Error(`invalid ${side} unit ${index}: dead unit has positive power ${power}`);
  if (raw.skills != null) {
    if (!Array.isArray(raw.skills)) throw new Error(`invalid ${side} unit ${index} skills: must be an array`);
    for (const skillId of raw.skills) validateNumberField(skillId, `${side} unit ${index} skillId`, { min: 1, integer: true });
  }
  if (raw.skill != null) validateNumberField(raw.skill, `${side} unit ${index} skill`, { min: 1, integer: true });
}

// All explicit instanceIds from both teams are reserved before any implicit id is generated.
export function reserveExplicitIds(list, side, explicitIds, usedIds) {
  (list || []).forEach((raw, index) => {
    validateUnitRaw(raw, side, index);
    if (raw.instanceId == null) return;
    const explicit = validateIdentifier(raw.instanceId, `${side} unit ${index} instanceId`);
    if (explicitIds.has(explicit)) throw new Error(`ambiguous duplicate instanceId: ${explicit}`);
    explicitIds.add(explicit);
    usedIds.add(explicit);
  });
}

function makeUniqueInstanceId(base, used) {
  const root = String(base ?? 'unit');
  if (!used.has(root)) { used.add(root); return root; }
  let n = 2;
  while (used.has(`${root}#${n}`)) n++;
  const id = `${root}#${n}`;
  used.add(id);
  return id;
}

// Identity model (EXPERIMENTAL):
//   heroId     = character definition id (input heroId/characterId/cardId/id)
//   instanceId = unique battle participant id (never duplicated; explicit duplicates are rejected)
//   side       = 'allies' | 'enemies'
//   rootId     = shared character lineage (defaults to heroId) for duplicate-character conditions
// Legacy `id` is kept for backwards compatibility with Phase 02 callers and outputs.
export function prepareUnits(list, side, explicitIds, usedIds) {
  return (list || []).map((raw, index) => {
    const u = structuredClone(raw);
    const legacyRaw = u.id;
    const legacy = u.id != null ? String(u.id) : null;
    const explicit = u.instanceId != null ? String(u.instanceId) : null;
    const heroId = String(u.heroId ?? u.characterId ?? u.cardId ?? legacy ?? explicit ?? `unit${index + 1}`);
    const instanceId = explicit != null ? explicit : makeUniqueInstanceId(legacy ?? heroId, usedIds);
    if (explicit != null && !usedIds.has(explicit)) usedIds.add(explicit);
    const power = Number(u.power ?? 0);
    u.id = legacyRaw != null ? legacyRaw : instanceId;
    u.heroId = heroId;
    u.instanceId = instanceId;
    u.side = side;
    u.rootId = String(u.rootId ?? heroId);
    u.power = power;
    u.initialPower = Number(u.initialPower ?? power);
    u.alive = u.alive === false ? false : power > 0; // zero BP is always not alive
    u.statuses ||= {};
    u.skills = Array.isArray(u.skills) ? u.skills.map(Number) : (u.skill != null ? [Number(u.skill)] : []);
    u.autoSkillIndex ||= 0;
    u.damageDealt = Number(u.damageDealt ?? 0);
    return u;
  });
}

// Validate the whole schedule before execution. One action per participant per round is default;
// deliberate extra actions must be marked with extraAction: true and a reason.
function validateSchedule(rawSchedule, allies, enemies, maxRounds, explicitIds) {
  if (rawSchedule == null) return null;
  if (!Array.isArray(rawSchedule)) throw new Error('invalid schedule: must be an array');
  if (rawSchedule.length > MAX_SCHEDULE_ENTRIES) throw new Error(`invalid schedule: more than ${MAX_SCHEDULE_ENTRIES} entries`);
  const teams = { allies, enemies };
  const byInstance = { allies: new Map(allies.map(u => [u.instanceId, u])), enemies: new Map(enemies.map(u => [u.instanceId, u])) };
  const keys = new Map();
  return rawSchedule.map((raw, index) => {
    if (!isPlainObject(raw)) throw new Error(`invalid schedule entry ${index}: must be an object`);
    validateNumberField(raw.round, `schedule entry ${index} round`, { min: 1, max: maxRounds, integer: true });
    if (raw.side !== 'allies' && raw.side !== 'enemies') throw new Error(`invalid schedule side: ${String(raw.side)}`);
    if (raw.unitId == null) throw new Error(`invalid schedule entry ${index}: unitId is required`);
    const unitId = validateIdentifier(raw.unitId, `schedule entry ${index} unitId`);
    const team = teams[raw.side];
    const instanceMatches = team.filter(u => u.instanceId === unitId);
    const legacyMatches = team.filter(u => String(u.id) === unitId);
    if (!explicitIds.has(unitId) && legacyMatches.length > 1) throw new Error(`ambiguous actor reference: ${unitId}; use unique instanceId`);
    if (instanceMatches.length === 0) throw new Error(`invalid schedule reference: unitId ${unitId} not found on ${raw.side}`);
    if (instanceMatches.length > 1) throw new Error(`ambiguous duplicate instanceId: ${unitId}`);
    if (raw.skillId != null) validateNumberField(raw.skillId, `schedule entry ${index} skillId`, { min: 1, integer: true });
    if (raw.extraAction != null && typeof raw.extraAction !== 'boolean') throw new Error(`invalid schedule entry ${index} extraAction: must be boolean`);
    const extra = raw.extraAction === true;
    let reason = null;
    if (extra) {
      if (typeof raw.extraActionReason !== 'string' || raw.extraActionReason.trim().length === 0) throw new Error(`invalid schedule entry ${index}: intentional extra action needs extraActionReason`);
      reason = raw.extraActionReason.trim();
    }
    const key = `${raw.round}|${raw.side}|${unitId}`;
    const count = keys.get(key) ?? 0;
    if (count > 0 && !extra) throw new Error(`duplicate scheduled action for ${unitId} in round ${raw.round}`);
    if (count > MAX_EXTRA_ACTIONS_PER_UNIT_ROUND) throw new Error(`invalid schedule: more than ${MAX_EXTRA_ACTIONS_PER_UNIT_ROUND} extra actions for ${unitId} in round ${raw.round}`);
    keys.set(key, count + 1);
    return { ...structuredClone(raw), side: raw.side, unitId, skillId: raw.skillId ?? null, extraAction: extra, extraActionReason: reason };
  });
}
export function cloneStateUnits(units) { return structuredClone(units); }
export function isAlive(u) { return Boolean(u) && u.alive !== false && Number(u.power) > 0; }
export function unitRef(u) { return u.instanceId ?? u.id; }

export class BattleSimulator {
  constructor(engine, { maxRounds = 10, maxTriggerDepth = 4 } = {}) {
    this.engine = engine;
    this.maxRounds = validateNumberField(maxRounds, 'maxRounds', { min: 1, max: MAX_ROUNDS, integer: true });
    this.maxTriggerDepth = validateNumberField(maxTriggerDepth, 'maxTriggerDepth', { min: 0, max: MAX_TRIGGER_DEPTH_LIMIT, integer: true });
  }

  _hasEffect(result) {
    if (!result || !Array.isArray(result.applied)) return false;
    return result.applied.some(a => (a.applied || []).some(e => e && e.skipped !== true));
  }

  _planNeedsEnemy(plan) {
    if (!plan || !Array.isArray(plan.actions)) return true;
    return plan.actions.some(a => TARGETS_NEEDING_ENEMY.has(a.target));
  }

  _skillIdsOf(unit) {
    return (unit.skills || []).map(Number);
  }

  run(scenario = {}) {
    const engine = this.engine;
    // Validate the complete scenario before any RNG, log, or battle-state change.
    if (!isPlainObject(scenario)) throw new Error('invalid scenario: must be an object');
    if (scenario.allies != null && !Array.isArray(scenario.allies)) throw new Error('invalid scenario: allies must be an array');
    if (scenario.enemies != null && !Array.isArray(scenario.enemies)) throw new Error('invalid scenario: enemies must be an array');
    const maxRounds = scenario.maxRounds == null ? this.maxRounds : validateNumberField(scenario.maxRounds, 'maxRounds', { min: 1, max: MAX_ROUNDS, integer: true });
    const rawAllies = scenario.allies || [];
    const rawEnemies = scenario.enemies || [];
    if (rawAllies.length > MAX_UNITS_PER_SIDE) throw new Error(`invalid scenario: more than ${MAX_UNITS_PER_SIDE} allies`);
    if (rawEnemies.length > MAX_UNITS_PER_SIDE) throw new Error(`invalid scenario: more than ${MAX_UNITS_PER_SIDE} enemies`);
    const explicitIds = new Set();
    const usedIds = new Set();
    reserveExplicitIds(rawAllies, 'allies', explicitIds, usedIds);
    reserveExplicitIds(rawEnemies, 'enemies', explicitIds, usedIds);
    const allies = prepareUnits(rawAllies, 'allies', explicitIds, usedIds);
    const enemies = prepareUnits(rawEnemies, 'enemies', explicitIds, usedIds);
    if (allies.length === 0 || enemies.length === 0) throw new Error('both sides need at least one unit');
    const schedule = validateSchedule(scenario.schedule, allies, enemies, maxRounds, explicitIds);
    const units = [...allies, ...enemies];
    const startLog = engine.log.events.length;
    const startRng = engine.rng.log.length;
    if (engine.mode === 'STRICT') {
      const ev = engine.log.record({ kind: 'battle.sim.unsupported', mode: 'STRICT', reason: 'multi-turn simulation is EXPERIMENTAL_ONLY' });
      return { status: 'UNSUPPORTED', mode: 'STRICT', outcome: 'unsupported', reason: 'STRICT forbids experimental battle simulation', events: [ev], rngLog: [], rounds: [], finalState: { allies: structuredClone(scenario.allies || []), enemies: structuredClone(scenario.enemies || []) }, mutated: false };
    }
    const state = {
      scenario, allies, enemies, units, maxRounds,
      schedule,
      round: 0, rounds: [], outcome: null, ended: false, victoryEvent: null,
      triggerQueue: [], processedTriggers: new Set(), triggerLog: [], deathEventsSeen: new Set(),
      totalDamageDealt: 0, actionCounters: { attempted: 0, triggered: 0, applied: 0, blocked: 0, skipped: 0, unsupported: 0 }
    };
    const roundSeqs = [];
    for (let round = 1; round <= state.maxRounds && !state.ended; round++) {
      state.round = round;
      const startSeq = engine.log.events.length + 1;
      engine.log.record({ kind: 'round.start', round });
      this._applyNextTurnDebt(state);
      this._drainDeaths(state, 0);
      this._drainTriggerQueue(state);
      // Evaluate only after the complete pending trigger chain has settled.
      this._updateOutcome(state);
      const acts = state.ended ? (state.schedule || []).filter(a => a.round === round)
                               : this._actionsForRound(state, round);
      const endedAtStart = state.ended;
      for (const act of acts) {
        if (state.ended) {
          // Preserve the scheduled missing-target diagnostic without entering
          // the action pipeline, advancing automatic slots or consuming statuses.
          if (endedAtStart) {
            const actor = this._resolveActor(state[act.side], act.unitId);
            if (actor && isAlive(actor)) {
              const pick = this._pickSkill(state, actor, act, false);
              const skill = engine.registry.skill(pick.skillId);
              const ctx = this._ctxFor(state, actor, act.side, 'during_battle');
              if (skill && engine.experimentalEligibility(skill).ok &&
                  engine.triggers.triggerOf(skill.type) === 'during_battle' &&
                  !isAlive(ctx.enemy) && this._planNeedsEnemy(engine._buildPlan(skill, ctx))) {
                state.actionCounters.attempted++;
                engine.log.record({kind:'skill.action.attempted',round,side:act.side,unitId:unitRef(actor),
                  heroId:actor.heroId,skillId:pick.skillId,phase:'during_battle',isTrigger:false,
                  depth:0,copied:!!pick.copied,diagnosticOnly:true});
                state.actionCounters.skipped++;
                engine.log.record({kind:'skill.action.result',round,side:act.side,unitId:unitRef(actor),
                  heroId:actor.heroId,skillId:pick.skillId,type:skill.type,phase:'during_battle',
                  copied:!!pick.copied,attempted:true,triggered:false,applied:false,executed:false,
                  outcome:'skipped',reason:'missing target',roll:null,blockedBy:null,isTrigger:false,depth:0});
                continue;
              }
            }
          }
          engine.log.record({ kind: 'action.skipped', round, reason: 'battle_over', side: act.side, unitId: act.unitId, skillId: act.skillId ?? null });
          continue;
        }
        const side = act.side === 'enemies' ? 'enemies' : 'allies';
        const team = side === 'allies' ? allies : enemies;
        const actor = this._resolveActor(team, act.unitId, side, Boolean(act._auto));
        if (!actor) {
          state.actionCounters.attempted++;
          state.actionCounters.skipped++;
          engine.log.record({ kind: 'action.skipped', round, reason: 'missing_actor', side, unitId: act.unitId, skillId: act.skillId ?? null });
          continue;
        }
        this._executeScheduledAction(state, actor, side, act, { depth: 0, isTrigger: false });
        this._drainDeaths(state, 0);
        this._drainTriggerQueue(state);
        this._updateOutcome(state);
      }
      if (!state.ended) {
        this._tickRoundEnd(state);
        this._updateOutcome(state);
      } else {
        // Still expire statuses at the end of the round in which battle ended.
        this._tickRoundEnd(state);
      }
      const endSeq = engine.log.events.length;
      const roundEv = engine.log.record({ kind: 'round.end', round, startSeq, endSeq, outcome: state.outcome });
      state.rounds.push({ round, startSeq, endSeq: roundEv.seq, outcomeAfterRound: state.outcome });
    }
    // Victory and after-battle triggers run once after the battle ends.
    if (['allies_win', 'enemies_win'].includes(state.outcome)) {
      const winnerSide = state.outcome === 'allies_win' ? 'allies' : 'enemies';
      const winEv = engine.log.record({ kind: 'battle.end', round: state.round, outcome: state.outcome, winnerSide });
      state.victoryEvent = winEv;
      for (const unit of (winnerSide === 'allies' ? allies : enemies)) {
        for (const skillId of this._skillIdsOf(unit)) {
          const skill = engine.registry.skill(skillId);
          if (skill && engine.triggers.triggerOf(skill.type) === 'on_victory') {
            this._enqueueTrigger(state, { phase: 'on_victory', owner: unit, side: winnerSide, skillId, sourceSeq: winEv.seq, depth: 0, event: null, reason: 'battle_won' });
          }
        }
      }
      this._drainTriggerQueue(state);
      // after_battle: run once for every alive unit that owns an after_battle skill.
      for (const unit of units) {
        if (!isAlive(unit)) continue;
        for (const skillId of this._skillIdsOf(unit)) {
          const skill = engine.registry.skill(skillId);
          if (skill && engine.triggers.triggerOf(skill.type) === 'after_battle') {
            this._enqueueTrigger(state, { phase: 'after_battle', owner: unit, side: allies.includes(unit) ? 'allies' : 'enemies', skillId, sourceSeq: winEv.seq, depth: 0, event: null, reason: 'battle_ended' });
          }
        }
      }
      this._drainTriggerQueue(state);
    } else if (state.outcome === 'draw') {
      engine.log.record({ kind: 'battle.end', round: state.round, outcome: 'draw', winnerSide: null });
    }
    const events = engine.log.events.slice(startLog);
    const rngLog = engine.rng.log.slice(startRng);
    return {
      status: 'EXPERIMENTAL_ONLY', mode: engine.mode, seed: engine.rng.seed,
      outcome: state.outcome || (state.ended ? 'ended' : 'max_rounds'),
      maxRounds: state.maxRounds, rounds: state.rounds,
      finalState: { allies: cloneStateUnits(allies), enemies: cloneStateUnits(enemies) },
      summary: {
        roundsPlayed: state.round, actionsAttempted: state.actionCounters.attempted,
        actionsTriggered: state.actionCounters.triggered, actionsApplied: state.actionCounters.applied,
        actionsBlocked: state.actionCounters.blocked, actionsSkipped: state.actionCounters.skipped,
        actionsUnsupported: state.actionCounters.unsupported,
        triggerAttempts: state.triggerLog.length, duplicateTriggersSkipped: state.triggerLog.filter(t => t.duplicate).length,
        totalDamageDealt: state.totalDamageDealt
      },
      events, rngLog, triggerLog: state.triggerLog,
      actionCounters: state.actionCounters, initial: { allies: cloneStateUnits(scenario.allies || []), enemies: cloneStateUnits(scenario.enemies || []) },
      assumptions: [
        'EXPERIMENTAL_ONLY: simulator policy, not recovered gameplay',
        'identity: heroId=character definition, instanceId=unique battle participant, side=team ownership, rootId=shared lineage; explicit duplicate instanceId is rejected',
        'turn order policy: schedule order if supplied, else allies then enemies in array order',
        'durations are counted in end-of-round ticks; plan defaults: seal/silence/ninjutsuNegated=2 ticks, battle statuses=null',
        'processing order: resolve actor -> canonical skill -> eligibility -> phase -> actor state -> blocking statuses -> required targets -> conditions -> RNG -> commit -> immutable events',
        'unsupported skills never consume RNG, statuses, or battle state',
        'status gate: seal/silence/ninjutsuDisabled/ninjutsuNegated block during-battle activation; ninjutsuNegated is consumed once',
        'copiedNinjutsu is preserved when an activation is blocked or skipped and consumed only when the copied skill executes',
        'hostile effects are blocked by immuneNinjutsu/berserk and consumed by counter',
        'poison blocks revival and stacks count; poison damage-over-time is UNKNOWN',
        'nextTurnDebtPct is applied at the start of the following round to current power remainder',
        'on_death, on_victory, after_battle and reaction/passive triggers run once per source event; reaction triggers do not recursively trigger reactions'
      ],
      evidence: ['INFERRED: skill_desc text', 'EXPERIMENTAL_ONLY: offline simulator policy', 'UNKNOWN: original C 8.1 battle engine']
    };
  }

  _resolveActor(team, ref) {
    if (ref == null) return null;
    // Schedule references were validated before execution; resolve by unique instanceId only.
    const key = String(ref);
    const instanceMatches = team.filter(u => String(u.instanceId) === key);
    if (instanceMatches.length > 1) throw new Error(`ambiguous duplicate instanceId: ${key}`);
    return instanceMatches[0] || null;
  }

  _actionsForRound(state, round) {
    if (state.schedule) {
      return state.schedule.filter(a => Number(a.round) === round).map(a => ({ ...a }));
    }
    const out = [];
    for (const side of ['allies', 'enemies']) {
      const team = side === 'allies' ? state.allies : state.enemies;
      for (const unit of team) {
        if (!isAlive(unit)) continue;
        const during = this._skillIdsOf(unit).filter(id => {
          const s = this.engine.registry.skill(id);
          return s && this.engine.triggers.triggerOf(s.type) === 'during_battle';
        });
        if (during.length === 0) continue;
        const skillId = during[unit.autoSkillIndex % during.length];
        unit.autoSkillIndex++;
        out.push({ side, unitId: unit.instanceId, skillId, _auto: true });
      }
    }
    return out;
  }

  _ctxFor(state, actor, side, phase, event = null) {
    const own = side === 'allies' ? state.allies : state.enemies;
    const other = side === 'allies' ? state.enemies : state.allies;
    const enemy = other.find(isAlive) || other[0] || null;
    return {
      self: actor, enemy, allies: own, enemies: other,
      round: state.round, phase, event,
      gearPower: actor.gearPower ?? 0,
      damageDealt: actor.damageDealt ?? 0,
      sasukeDead: own.some(u => u.isCommemSusanooSasuke === true && u.alive === false)
    };
  }

  // Skill selection only. No state mutation happens here.
  _pickSkill(state, actor, act, isTrigger = false) {
    const copied = isTrigger ? null : (actor.statuses?.copiedNinjutsu?.skillId ?? actor.copiedNinjutsu ?? null);
    if (copied != null) return { skillId: Number(copied), copied: true };
    if (act.skillId != null) return { skillId: Number(act.skillId), copied: false };
    const ids = this._skillIdsOf(actor);
    return ids.length ? { skillId: ids[0], copied: false } : { skillId: null, copied: false };
  }

  _executeScheduledAction(state, actor, side, act, { depth = 0, isTrigger = false, trigger = null } = {}) {
    const engine = this.engine;
    const round = state.round;
    const phase = trigger ? trigger.phase : 'during_battle';
    const actorId = unitRef(actor);
    const pick = this._pickSkill(state, actor, act, isTrigger);
    const skillId = pick.skillId;
    state.actionCounters.attempted++;
    const attemptedEv = engine.log.record({ kind: 'skill.action.attempted', round, side, unitId: actorId, heroId: actor.heroId, skillId, phase, isTrigger, depth, copied: pick.copied, extraAction: Boolean(act.extraAction), extraActionReason: act.extraActionReason ?? null });
    const recordResult = (outcome, fields = {}) => {
      if (outcome === 'applied') state.actionCounters.applied++;
      else if (outcome === 'blocked') state.actionCounters.blocked++;
      else if (outcome === 'unsupported') state.actionCounters.unsupported++;
      else state.actionCounters.skipped++;
      if (fields.triggered) state.actionCounters.triggered++;
      return engine.log.record({
        kind: 'skill.action.result', round, side, unitId: actorId, heroId: actor.heroId, skillId, type: fields.type ?? null, phase, copied: Boolean(pick.copied),
        attempted: true, triggered: Boolean(fields.triggered), applied: Boolean(fields.applied), executed: Boolean(fields.executed), outcome,
        reason: fields.reason ?? null, roll: fields.roll ?? null, blockedBy: fields.blockedBy ?? null, isTrigger, depth
      });
    };
    if (skillId == null) {
      const ev = recordResult('skipped', { reason: 'no skill configured' });
      return { attemptedEv, resultEv: ev, outcome: 'skipped', triggered: false, applied: false };
    }
    // 2) Resolve canonical skill data from the registry (never from caller object).
    const skill = engine.registry.skill(skillId);
    if (!skill) {
      const ev = recordResult('unsupported', { reason: 'missing skill' });
      return { attemptedEv, resultEv: ev, outcome: 'unsupported', triggered: false, applied: false };
    }
    // 3) Validate skill eligibility BEFORE any status consumption or RNG.
    const eligible = engine.experimentalEligibility(skill);
    if (!eligible.ok) {
      const ev = recordResult('unsupported', { type: skill.type, reason: eligible.reason });
      return { attemptedEv, resultEv: ev, outcome: 'unsupported', triggered: false, applied: false };
    }
    // 4) Validate trigger phase.
    const expectedPhase = engine.triggers.triggerOf(skill.type);
    if (phase !== expectedPhase) {
      const ev = recordResult('skipped', { type: skill.type, reason: `phase is not ${expectedPhase}` });
      return { attemptedEv, resultEv: ev, outcome: 'skipped', triggered: false, applied: false };
    }
    // 5) Validate actor state.
    if (!isAlive(actor) && phase !== 'on_death' && phase !== 'on_victory') {
      const ev = recordResult('skipped', { type: skill.type, reason: 'actor is dead' });
      return { attemptedEv, resultEv: ev, outcome: 'skipped', triggered: false, applied: false };
    }
    // 6) Evaluate blocking statuses (during-battle activation only).
    if (phase === 'during_battle') {
      const blocking = BLOCKING.find(st => engine.buffs.has(actor, st));
      if (blocking) {
        if (blocking === 'ninjutsuNegated') engine.buffs.remove(actor, blocking, { sourceSkillId: skillId, reason: 'negated_skill_consumed' });
        const ev = recordResult('blocked', { type: skill.type, blockedBy: blocking, reason: `blocked by status ${blocking}` });
        return { attemptedEv, resultEv: ev, outcome: 'blocked', triggered: false, applied: false };
      }
    }
    const event = trigger?.event ?? act.event ?? (pick.copied ? { enemyActivatedNinjutsu: true, enemySkillId: skillId } : null);
    const ctx = this._ctxFor(state, actor, side, phase, event);
    const plan = engine._buildPlan(skill, ctx);
    // 7) Validate required targets (before conditions/RNG/commit).
    if (!isAlive(ctx.enemy) && this._planNeedsEnemy(plan)) {
      const ev = recordResult('skipped', { type: skill.type, reason: 'missing target' });
      return { attemptedEv, resultEv: ev, outcome: 'skipped', triggered: false, applied: false };
    }
    // 8-10) Conditions, RNG, state commit are handled inside executeSkill.
    const result = engine.executeSkill(skillId, ctx);
    const didApply = this._hasEffect(result);
    const hostileBlocked = (result.logEvents || []).some(e => e.kind === 'effect.blocked_immunity' || e.kind === 'effect.countered');
    let outcome;
    if (result.status === 'UNSUPPORTED' || result.outcome === 'unsupported') outcome = 'unsupported';
    else if (result.outcome === 'blocked' || result.blocked) outcome = 'blocked';
    else if (!result.executed || !result.triggered) outcome = 'skipped';
    else if (hostileBlocked && !didApply) outcome = 'blocked';
    else outcome = didApply ? 'applied' : 'skipped';
    const triggered = Boolean(result.triggered);
    // Consume copiedNinjutsu only when the copied skill actually executed.
    if (pick.copied && triggered && result.status === 'EXPERIMENTAL_ONLY') {
      const copySourceSkillId = actor.statuses?.copiedNinjutsu?.sourceSkillId ?? null;
      engine.buffs.remove(actor, 'copiedNinjutsu', { sourceSkillId: skillId, reason: 'copied_skill_used' });
      actor.copiedNinjutsu = null;
      engine.log.record({ kind: 'copied_skill.use', round, unitId: actorId, heroId: actor.heroId, skillId, sourceSkillId: copySourceSkillId });
    }
    const resultEv = recordResult(outcome, {
      type: skill.type, triggered, applied: didApply, executed: Boolean(result.executed),
      reason: outcome === 'applied' ? null : (result.reason ?? (result.condition && result.condition.ok === false ? result.condition.reason : null) ?? (hostileBlocked ? 'hostile effect blocked by immunity or counter' : null) ?? (outcome === 'blocked' ? 'blocked' : 'no effect applied')),
      roll: result.roll ?? null, blockedBy: result.blockedBy ?? null
    });
    const localEvents = [...(attemptedEv ? [attemptedEv] : []), ...(result.logEvents || []), resultEv];
    // Accumulate damage dealt by this actor for after-battle healing policies.
    for (const app of result.applied || []) {
      for (const entry of app.applied || []) {
        if (entry && entry.skipped !== true && typeof entry.delta === 'number' && entry.delta < 0) {
          actor.damageDealt += Math.abs(entry.delta);
          state.totalDamageDealt += Math.abs(entry.delta);
        }
      }
    }
    // Reaction/passive triggers only from direct (non-trigger) successful activations to prevent recursive loops.
    if (triggered && !isTrigger && depth === 0) {
      const otherSide = OPPOSITE[side];
      const otherTeam = otherSide === 'allies' ? state.allies : state.enemies;
      for (const unit of otherTeam) {
        for (const id of this._skillIdsOf(unit)) {
          const s = engine.registry.skill(id);
          if (!s) continue;
          const ph = engine.triggers.triggerOf(s.type);
          if (ph === 'reaction' || (s.type === 15 && ph === 'passive')) {
            this._enqueueTrigger(state, { phase: ph, owner: unit, side: otherSide, skillId: id, sourceSeq: resultEv.seq, depth: depth + 1, event: { enemyActivatedNinjutsu: true, enemySkillId: skillId }, reason: 'enemy_ninjutsu_triggered' });
          }
        }
      }
    }
    // Collect death events emitted by the engine for on_death triggers.
    for (const ev of result.logEvents || []) {
      if (ev.kind === 'unit.death') this._collectDeath(state, ev);
    }
    return { attemptedEv, resultEv, outcome, triggered, applied: didApply, result };
  }

  _collectDeath(state, ev) {
    if (state.deathEventsSeen.has(ev.seq)) return;
    state.deathEventsSeen.add(ev.seq);
    const ref = ev.targetInstanceId ?? ev.targetUnitId;
    const inAllies = state.allies.find(u => String(u.instanceId) === String(ref));
    const inEnemies = state.enemies.find(u => String(u.instanceId) === String(ref));
    const side = inAllies ? 'allies' : 'enemies';
    const unit = inAllies || inEnemies || null;
    state.pendingDeaths ||= [];
    state.pendingDeaths.push({ side, unit, seq: ev.seq, round: ev.round });
  }

  _drainDeaths(state, depth) {
    if (!state.pendingDeaths || state.pendingDeaths.length === 0) return;
    const deaths = state.pendingDeaths.splice(0);
    for (const death of deaths) {
      if (!death.unit) continue;
      const team = death.side === 'allies' ? state.allies : state.enemies;
      for (const owner of team) {
        for (const skillId of this._skillIdsOf(owner)) {
          const skill = this.engine.registry.skill(skillId);
          if (!skill) continue;
          const phase = this.engine.triggers.triggerOf(skill.type);
          if (phase === 'on_death' && owner === death.unit) {
            this._enqueueTrigger(state, { phase, owner, side: death.side, skillId, sourceSeq: death.seq, depth, event: null, reason: 'owner_died' });
          }
          // Type 42 passive: Naruto owner on same side when commemorative Sasuke dies before Naruto.
          if (skill.type === 42 && death.unit.isCommemSusanooSasuke === true) {
            this._enqueueTrigger(state, { phase: 'passive', owner, side: death.side, skillId, sourceSeq: death.seq, depth, event: null, reason: 'commem_sasuke_died' });
          }
        }
      }
    }
  }

  _enqueueTrigger(state, t) {
    const ownerId = unitRef(t.owner);
    const key = `${t.phase}|${t.side}|${ownerId}|${t.skillId}|${t.sourceSeq}`;
    if (state.processedTriggers.has(key)) {
      state.triggerLog.push({ ...t, duplicate: true, skipped: true, reason: 'duplicate trigger for same source event' });
      this.engine.log.record({ kind: 'trigger.duplicate_skipped', round: state.round, phase: t.phase, side: t.side, unitId: ownerId, skillId: t.skillId, sourceSeq: t.sourceSeq });
      return false;
    }
    if (t.depth > this.maxTriggerDepth) {
      state.triggerLog.push({ ...t, skipped: true, reason: 'max trigger depth exceeded' });
      this.engine.log.record({ kind: 'trigger.depth_skipped', round: state.round, phase: t.phase, side: t.side, unitId: ownerId, skillId: t.skillId, depth: t.depth });
      return false;
    }
    state.processedTriggers.add(key);
    state.triggerQueue.push(t);
    state.triggerLog.push({ ...t, duplicate: false, skipped: false });
    return true;
  }

  _drainTriggerQueue(state) {
    let guard = 0;
    while (state.triggerQueue.length > 0) {
      if (++guard > 256) {
        this.engine.log.record({ kind: 'trigger.queue_guard', round: state.round, remaining: state.triggerQueue.length });
        break;
      }
      const t = state.triggerQueue.shift();
      const ownerId = unitRef(t.owner);
      this.engine.log.record({ kind: 'trigger.start', round: state.round, phase: t.phase, side: t.side, unitId: ownerId, heroId: t.owner.heroId, skillId: t.skillId, sourceSeq: t.sourceSeq, reason: t.reason, depth: t.depth });
      this._executeScheduledAction(state, t.owner, t.side, { unitId: ownerId, skillId: t.skillId, event: t.event }, { depth: t.depth, isTrigger: true, trigger: t });
      this._drainDeaths(state, t.depth + 1);
    }
  }

  _updateOutcome(state) {
    const aAlive = state.allies.some(isAlive);
    const eAlive = state.enemies.some(isAlive);
    if (state.outcome) return state.outcome;
    if (aAlive && !eAlive) state.outcome = 'allies_win';
    else if (!aAlive && eAlive) state.outcome = 'enemies_win';
    else if (!aAlive && !eAlive) state.outcome = 'draw';
    else state.outcome = null;
    if (state.outcome) state.ended = true;
    return state.outcome;
  }

  _applyNextTurnDebt(state) {
    for (const unit of state.units) {
      if (unit.nextTurnDebtPct == null) continue;
      const pct = Number(unit.nextTurnDebtPct);
      const sourceSkillId = unit.nextTurnDebtSourceSkillId ?? null;
      const sourceRound = unit.nextTurnDebtSourceRound ?? null;
      unit.nextTurnDebtPct = null;
      unit.nextTurnDebtSourceSkillId = null;
      unit.nextTurnDebtSourceRound = null;
      const ref = unitRef(unit);
      if (!isAlive(unit)) {
        this.engine.log.record({ kind: 'unit.next_turn_debt', round: state.round, target: ref, instanceId: ref, pct, sourceSkillId, sourceRound, applied: false, reason: 'unit is dead' });
        continue;
      }
      const before = unit.power;
      const after = Math.max(0, before - before * pct / 100);
      unit.power = after;
      this.engine.log.record({ kind: 'unit.next_turn_debt', round: state.round, target: ref, instanceId: ref, pct, sourceSkillId, sourceRound, before, after, delta: after - before, applied: true });
      if (after <= 0) {
        unit.power = 0;
        unit.alive = false;
        const ev = this.engine.log.record({ kind: 'unit.death', round: state.round, target: ref, targetUnitId: ref, targetInstanceId: ref, cause: 'next_turn_debt', alive: false });
        this._collectDeath(state, ev);
      }
    }
  }

  _tickRoundEnd(state) {
    for (const unit of state.units) {
      const expired = this.engine.buffs.tick(unit);
      if (expired.length) this.engine.log.record({ kind: 'unit.status_expired', round: state.round, unitId: unitRef(unit), expired });
    }
  }
}
