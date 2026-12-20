// SEQUENTIAL_BP_V1 / SEQUENTIAL_BP_V2 — experimental sequential confrontation model.
// EXPERIMENTAL_ONLY. Not a recovered original battle formula and not verified against C 8.1.
// Evidence for the collision rule is APK A (Ninja Coming 1.0.6) sample 14/14 and
// cross-version video observations 84/84 (see COMBAT_EVIDENCE_PROVENANCE.md).
// Rules versions: version 1 = SEQUENTIAL_BP_V1 (historical fixed allies-first pre-contact
// order); version 2 = SEQUENTIAL_BP_V2 (seeded pre-contact side order, G19 fix).
import {
  BattleSimulator,
  MAX_POWER,
  MAX_UNITS_PER_SIDE,
  isPlainObject,
  validateNumberField,
  reserveExplicitIds,
  prepareUnits,
  isAlive,
  unitRef,
  cloneStateUnits,
} from './battle_sim.mjs';

export const COMBAT_MODELS = Object.freeze({
  LEGACY_SKILL_SIM: 'LEGACY_SKILL_SIM',
  SEQUENTIAL_BP_V1: 'SEQUENTIAL_BP_V1',
  SEQUENTIAL_BP_V2: 'SEQUENTIAL_BP_V2',
});
export const SEQUENTIAL_MODEL_VERSIONS = Object.freeze({
  SEQUENTIAL_BP_V1: '1',
  SEQUENTIAL_BP_V2: '2',
});
// Current rules version for new sequential battles.
export const COMBAT_MODEL_VERSION = '2';
export const DEFAULT_MAX_CONFRONTATIONS = 100;
export const MAX_CONFRONTATIONS = 10000;
export const DEFAULT_MAX_REVIVES_PER_UNIT = 1;
export const MAX_REVIVES_PER_UNIT = 10;
const REVIVAL_SKILL_TYPES = new Set([19, 20]);

export class SequentialBattleSimulator extends BattleSimulator {
  constructor(engine, { maxRounds = 10, maxTriggerDepth = 4, maxConfrontations = DEFAULT_MAX_CONFRONTATIONS, maxRevivesPerUnit = DEFAULT_MAX_REVIVES_PER_UNIT, combatModel = COMBAT_MODELS.SEQUENTIAL_BP_V2, combatModelVersion = null } = {}) {
    super(engine, { maxRounds, maxTriggerDepth });
    this.maxConfrontations = validateNumberField(maxConfrontations, 'maxConfrontations', { min: 1, max: MAX_CONFRONTATIONS, integer: true });
    this.maxRevivesPerUnit = validateNumberField(maxRevivesPerUnit, 'maxRevivesPerUnit', { min: 0, max: MAX_REVIVES_PER_UNIT, integer: true });
    const requestedVersion = combatModelVersion != null && String(combatModelVersion) !== '' ? String(combatModelVersion) : null;
    const version = requestedVersion ?? (combatModel === COMBAT_MODELS.SEQUENTIAL_BP_V1 ? '1' : COMBAT_MODEL_VERSION);
    if (version !== '1' && version !== '2') throw new Error('unknown combatModelVersion: ' + String(version));
    this.combatModelVersion = version;
    this.combatModel = version === '1' ? COMBAT_MODELS.SEQUENTIAL_BP_V1 : COMBAT_MODELS.SEQUENTIAL_BP_V2;
  }

  _activeUnit(state, side) {
    const team = side === 'allies' ? state.allies : state.enemies;
    return team.find(isAlive) || null;
  }

  _anyAlive(team) { return team.some(isAlive); }

  _reviveLimitMap(state) {
    const out = {};
    for (const u of state.units) {
      if ((state.reviveCounts[String(unitRef(u))] || 0) >= state.maxRevivesPerUnit) out[String(unitRef(u))] = true;
    }
    return out;
  }

  // Sequential contexts: the opposing target is the active (first living) enemy,
  // while team-wide skills still see and affect the full ordered roster including reserves.
  _ctxFor(state, actor, side, phase, event = null) {
    const own = side === 'allies' ? state.allies : state.enemies;
    const other = side === 'allies' ? state.enemies : state.allies;
    const enemy = other.find(isAlive) || other[0] || null;
    return {
      self: actor, enemy, allies: own, enemies: other,
      round: state.round, phase, event,
      gearPower: actor.gearPower ?? 0,
      damageDealt: actor.damageDealt ?? 0,
      sasukeDead: own.some(u => u.isCommemSusanooSasuke === true && u.alive === false),
      reviveLimitReached: this._reviveLimitMap(state),
    };
  }

  // Reserve units do not react/act unless an explicit passive/death effect applies.
  _enqueueTrigger(state, t) {
    if (t && t.reason === 'enemy_ninjutsu_triggered') {
      const active = this._activeUnit(state, t.side);
      if (!active || String(unitRef(active)) !== String(unitRef(t.owner))) {
        this.engine.log.record({
          kind: 'trigger.reserve_skipped', round: state.round, phase: t.phase, side: t.side,
          unitId: unitRef(t.owner), skillId: t.skillId, reason: 'reserve unit does not take ordinary reactions',
        });
        return false;
      }
    }
    return super._enqueueTrigger(state, t);
  }

  _settleDeathsAndTriggers(state) {
    let guard = 0;
    for (;;) {
      this._drainDeaths(state, 0);
      this._drainTriggerQueue(state);
      const pending = state.pendingDeaths ? state.pendingDeaths.length : 0;
      if (pending === 0 && state.triggerQueue.length === 0) break;
      if (++guard > 256) {
        this.engine.log.record({ kind: 'settle.guard', round: state.round, pendingDeaths: pending, triggers: state.triggerQueue.length });
        break;
      }
    }
  }

  _noteRevivesFromResult(state, r) {
    if (!r || !r.result) return;
    for (const ev of r.result.logEvents || []) {
      if (!ev || ev.kind !== 'unit.revive') continue;
      const id = String(ev.targetInstanceId ?? ev.targetUnitId ?? ev.target ?? '');
      if (!id) continue;
      state.reviveCounts[id] = (state.reviveCounts[id] || 0) + 1;
      state.reviveCount++;
      state.revives.push({ round: state.round, target: id, power: ev.power ?? null });
    }
  }

  _revivalSkillsOf(unit) {
    return this._skillIdsOf(unit).filter((id) => {
      const s = this.engine.registry.skill(id);
      return s && REVIVAL_SKILL_TYPES.has(s.type);
    });
  }

  // Eligible revival effects run after death processing and before final winner/outcome.
  // Policy: a living unit that did not already act in the pre-contact phase may use one
  // revival skill once per confrontation. Poison and the finite revive cap are enforced
  // by the skill engine. This ordering is EXPERIMENTAL and configurable through limits.
  _processRevivals(state, phase) {
    for (const side of ['allies', 'enemies']) {
      const team = side === 'allies' ? state.allies : state.enemies;
      const dead = team.filter((u) => !isAlive(u));
      if (dead.length === 0) continue;
      const eligibleDead = dead.filter((u) => (state.reviveCounts[String(unitRef(u))] || 0) < state.maxRevivesPerUnit);
      if (eligibleDead.length === 0) continue;
      for (const candidate of team) {
        if (!isAlive(candidate)) continue;
        if (state.preContactActors.has(String(unitRef(candidate)))) continue;
        const skills = this._revivalSkillsOf(candidate);
        if (skills.length === 0) continue;
        for (const skillId of skills) {
          const key = `${state.round}|${unitRef(candidate)}|${skillId}`;
          if (state.actionKeys.has(key)) continue;
          state.actionKeys.add(key);
          const r = this._executeScheduledAction(state, candidate, side, { unitId: unitRef(candidate), skillId }, { depth: 0, isTrigger: false });
          this._noteRevivesFromResult(state, r);
          this._settleDeathsAndTriggers(state);
          break;
        }
      }
    }
  }

  _processReplacements(state, reason) {
    for (const side of ['allies', 'enemies']) {
      const team = side === 'allies' ? state.allies : state.enemies;
      const firstAliveIdx = team.findIndex(isAlive);
      const limit = firstAliveIdx === -1 ? team.length : firstAliveIdx;
      const replacementUnit = firstAliveIdx === -1 ? null : team[firstAliveIdx];
      const replacementId = replacementUnit ? String(unitRef(replacementUnit)) : null;
      for (let i = 0; i < limit; i++) {
        const deadUnit = team[i];
        const id = String(unitRef(deadUnit));
        if (state.replacedDead.has(id)) continue;
        state.replacedDead.add(id);
        this.engine.log.record({
          kind: 'unit.replaced', round: state.round, confrontation: state.round, side,
          eliminated: id, eliminatedInstanceId: id,
          replacement: replacementId, replacementInstanceId: replacementId,
          replacementHeroId: replacementUnit ? replacementUnit.heroId : null,
          reason, alive: false,
        });
        state.replacements.push({ round: state.round, side, eliminated: id, replacement: replacementId, reason });
        state.replacementCount++;
      }
    }
  }

  _duringSkillsOf(unit) {
    return this._skillIdsOf(unit).filter((id) => {
      const s = this.engine.registry.skill(id);
      return s && this.engine.triggers.triggerOf(s.type) === 'during_battle';
    });
  }

  run(scenario = {}) {
    const engine = this.engine;
    if (!isPlainObject(scenario)) return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: 'invalid scenario: must be an object' };
    if (scenario.allies != null && !Array.isArray(scenario.allies)) return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: 'invalid scenario: allies must be an array' };
    if (scenario.enemies != null && !Array.isArray(scenario.enemies)) return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: 'invalid scenario: enemies must be an array' };
    let maxConfrontations = this.maxConfrontations;
    if (scenario.maxConfrontations != null) {
      try { maxConfrontations = validateNumberField(scenario.maxConfrontations, 'maxConfrontations', { min: 1, max: MAX_CONFRONTATIONS, integer: true }); }
      catch (e) { return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: e.message }; }
    }
    let maxRevivesPerUnit = this.maxRevivesPerUnit;
    if (scenario.maxRevivesPerUnit != null) {
      try { maxRevivesPerUnit = validateNumberField(scenario.maxRevivesPerUnit, 'maxRevivesPerUnit', { min: 0, max: MAX_REVIVES_PER_UNIT, integer: true }); }
      catch (e) { return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: e.message }; }
    }
    if (scenario.maxRounds != null) {
      try { validateNumberField(scenario.maxRounds, 'maxRounds', { min: 1, max: 100, integer: true }); }
      catch (e) { return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: e.message }; }
    }
    if (scenario.schedule != null) {
      return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: `${this.combatModel} does not use an action schedule` };
    }
    const rawAllies = scenario.allies || [];
    const rawEnemies = scenario.enemies || [];
    if (rawAllies.length > MAX_UNITS_PER_SIDE) return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: `invalid scenario: more than ${MAX_UNITS_PER_SIDE} allies` };
    if (rawEnemies.length > MAX_UNITS_PER_SIDE) return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: `invalid scenario: more than ${MAX_UNITS_PER_SIDE} enemies` };
    const explicitIds = new Set();
    const usedIds = new Set();
    try {
      reserveExplicitIds(rawAllies, 'allies', explicitIds, usedIds);
      reserveExplicitIds(rawEnemies, 'enemies', explicitIds, usedIds);
    } catch (e) {
      return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: e.message };
    }
    const allies = prepareUnits(rawAllies, 'allies', explicitIds, usedIds);
    const enemies = prepareUnits(rawEnemies, 'enemies', explicitIds, usedIds);
    if (allies.length === 0 || enemies.length === 0) return { status: 'INVALID_SCENARIO', combatModel: this.combatModel, reason: 'both sides need at least one unit' };
    const units = [...allies, ...enemies];
    const startLog = engine.log.events.length;
    const startRng = engine.rng.log.length;
    if (engine.mode === 'STRICT') {
      const ev = engine.log.record({ kind: 'battle.sim.unsupported', mode: 'STRICT', combatModel: this.combatModel, reason: `${this.combatModel} simulation is EXPERIMENTAL_ONLY` });
      return {
        status: 'UNSUPPORTED', mode: 'STRICT', combatModel: this.combatModel, combatModelVersion: this.combatModelVersion,
        outcome: 'unsupported', reason: 'STRICT forbids experimental battle simulation', events: [ev], rngLog: [], rounds: [],
        finalState: { allies: structuredClone(scenario.allies || []), enemies: structuredClone(scenario.enemies || []) }, mutated: false,
      };
    }
    const state = {
      scenario, allies, enemies, units, maxConfrontations, maxRevivesPerUnit,
      round: 0, rounds: [], outcome: null, ended: false, victoryEvent: null,
      triggerQueue: [], processedTriggers: new Set(), triggerLog: [], deathEventsSeen: new Set(),
      pendingDeaths: [], totalDamageDealt: 0,
      actionCounters: { attempted: 0, triggered: 0, applied: 0, blocked: 0, skipped: 0, unsupported: 0 },
      reviveCounts: {}, reviveCount: 0, revives: [], replacements: [], replacementCount: 0,
      replacedDead: new Set(), actionKeys: new Set(), preContactActors: new Set(),
      collisionCount: 0, deathCount: 0, lastCollision: null, safetyLimitReached: false,
    };
    engine.log.record({
      kind: 'battle.init', round: 0, combatModel: this.combatModel, combatModelVersion: this.combatModelVersion,
      allies: allies.map(unitRef), enemies: enemies.map(unitRef), maxConfrontations, maxRevivesPerUnit,
    });

    for (let round = 1; round <= maxConfrontations && !state.ended; round++) {
      state.round = round;
      state.lastCollision = null;
      const startSeq = engine.log.events.length + 1;
      engine.log.record({ kind: 'round.start', round, confrontation: round, combatModel: this.combatModel });

      // 1) Active pair selection (before deferred effects) and 2) pending deferred effects.
      let pairA = this._activeUnit(state, 'allies');
      let pairB = this._activeUnit(state, 'enemies');
      engine.log.record({ kind: 'active_pair', round, confrontation: round, phase: 'start', allies: pairA ? unitRef(pairA) : null, enemies: pairB ? unitRef(pairB) : null });
      this._applyNextTurnDebt(state);
      this._settleDeathsAndTriggers(state);
      this._updateOutcome(state);
      if (state.ended) {
        this._processReplacements(state, 'deferred_effect');
        this._tickRoundEnd(state);
        const endSeq = engine.log.events.length;
        const roundEv = engine.log.record({ kind: 'round.end', round, confrontation: round, startSeq, endSeq, outcome: state.outcome, collision: null });
        state.rounds.push({ round, confrontation: round, startSeq, endSeq: roundEv.seq, outcomeAfterRound: state.outcome, collision: null });
        continue;
      }

      // 3) Pre-contact skill activation: only the active pair selected at start acts.
      pairA = this._activeUnit(state, 'allies');
      pairB = this._activeUnit(state, 'enemies');
      engine.log.record({ kind: 'active_pair', round, confrontation: round, phase: 'pre_contact', allies: pairA ? unitRef(pairA) : null, enemies: pairB ? unitRef(pairB) : null });
      const duringA = pairA && isAlive(pairA) ? this._duringSkillsOf(pairA) : [];
      const duringB = pairB && isAlive(pairB) ? this._duringSkillsOf(pairB) : [];
      // EXPERIMENTAL policy (G19): when both active units can act before contact,
      // draw which side acts first from the seeded RNG so neither side has a fixed
      // first-mover advantage. When only one side can act, no extra RNG draw is made.
      const bothAct = duringA.length > 0 && duringB.length > 0;
      // Rules version 1 (SEQUENTIAL_BP_V1) keeps its historical fixed allies-first
      // order so saved battles replay unchanged. Version 2 (SEQUENTIAL_BP_V2)
      // draws the side order from the seeded RNG; combine two 1-bit draws because
      // the deterministic LCG first draw is biased toward the low half for common
      // seed ranges. One-sided battles never draw an order value.
      const randomizeSideOrder = this.combatModelVersion === '2';
      const sideDraw = bothAct && randomizeSideOrder ? (engine.rng.draw(2) ^ engine.rng.draw(2)) : 0;
      const firstSide = sideDraw === 0 ? 'allies' : 'enemies';
      const sideOrder = firstSide === 'allies' ? ['allies', 'enemies'] : ['enemies', 'allies'];
      for (const side of sideOrder) {
        const actor = side === 'allies' ? pairA : pairB;
        if (!actor || !isAlive(actor)) continue;
        const during = side === 'allies' ? duringA : duringB;
        if (during.length === 0) continue;
        const idx = Number(actor.autoSkillIndex || 0) % during.length;
        const skillId = during[idx];
        actor.autoSkillIndex = Number(actor.autoSkillIndex || 0) + 1;
        state.preContactActors.add(String(unitRef(actor)));
        state.actionKeys.add(`${round}|${unitRef(actor)}|${skillId}`);
        const r = this._executeScheduledAction(state, actor, side, { unitId: unitRef(actor), skillId }, { depth: 0, isTrigger: false });
        this._noteRevivesFromResult(state, r);
        this._settleDeathsAndTriggers(state);
        if (!this._anyAlive(allies) || !this._anyAlive(enemies)) break;
      }

      // 4) Pre-contact revivals and outcome check (no winner before revival processing).
      this._processRevivals(state, 'pre_contact');
      this._settleDeathsAndTriggers(state);
      this._updateOutcome(state);
      if (state.ended) {
        this._processReplacements(state, 'pre_contact');
        this._tickRoundEnd(state);
        const endSeq = engine.log.events.length;
        const roundEv = engine.log.record({ kind: 'round.end', round, confrontation: round, startSeq, endSeq, outcome: state.outcome, collision: null });
        state.rounds.push({ round, confrontation: round, startSeq, endSeq: roundEv.seq, outcomeAfterRound: state.outcome, collision: null });
        continue;
      }
      this._processReplacements(state, 'pre_contact');

      // 5) BP collision between the current first living units (never a dead target).
      const actA = this._activeUnit(state, 'allies');
      const actB = this._activeUnit(state, 'enemies');
      if (actA && actB) {
        engine.log.record({ kind: 'active_pair', round, confrontation: round, phase: 'collision', allies: unitRef(actA), enemies: unitRef(actB) });
        const beforeA = Number(actA.power);
        const beforeB = Number(actB.power);
        const damage = Math.min(beforeA, beforeB);
        const afterA = Math.max(0, beforeA - damage);
        const afterB = Math.max(0, beforeB - damage);
        // Simultaneous state update from the same pre-collision state.
        actA.power = afterA;
        actB.power = afterB;
        const deadA = afterA <= 0;
        const deadB = afterB <= 0;
        if (deadA) actA.alive = false;
        if (deadB) actB.alive = false;
        const collision = {
          round, confrontation: round, attacker: unitRef(actA), defender: unitRef(actB),
          attackerInstanceId: unitRef(actA), defenderInstanceId: unitRef(actB),
          attackerBefore: beforeA, defenderBefore: beforeB, damage,
          attackerAfter: afterA, defenderAfter: afterB,
          simultaneous: true, equalBp: beforeA === beforeB, bothEliminated: deadA && deadB,
        };
        engine.log.record({ kind: 'bp.collision', ...collision });
        state.collisionCount++;
        state.lastCollision = collision;
        for (const deadUnit of [deadA ? actA : null, deadB ? actB : null]) {
          if (!deadUnit) continue;
          const ref = unitRef(deadUnit);
          const ev = engine.log.record({
            kind: 'unit.death', round, confrontation: round, target: ref, targetUnitId: ref, targetInstanceId: ref,
            cause: 'bp_collision', skillId: null, alive: false, power: 0, simultaneous: deadA && deadB,
          });
          state.deathCount++;
          this._collectDeath(state, ev);
        }
        // 6) Death processing (on_death, passive type 42, death skills that eliminate the survivor).
        this._settleDeathsAndTriggers(state);
        // 7) Revival processing before final winner determination.
        this._processRevivals(state, 'post_collision');
        this._settleDeathsAndTriggers(state);
        // 8) Victory determination after revivals.
        this._updateOutcome(state);
        // 9) Replacement of eliminated units (not revived).
        this._processReplacements(state, 'bp_collision');
      }
      // 10) Status expiration at confrontation end.
      this._tickRoundEnd(state);
      this._updateOutcome(state);
      const endSeq = engine.log.events.length;
      const roundEv = engine.log.record({
        kind: 'round.end', round, confrontation: round, startSeq, endSeq,
        outcome: state.outcome, collision: state.lastCollision,
      });
      state.rounds.push({
        round, confrontation: round, startSeq, endSeq: roundEv.seq,
        outcomeAfterRound: state.outcome, collision: state.lastCollision,
      });
    }

    if (!state.ended) {
      // Configurable safety limit: report explicitly without forcing a winner.
      state.safetyLimitReached = true;
      state.outcome = 'safety_limit';
      state.ended = true;
      engine.log.record({ kind: 'battle.safety_limit', round: state.round, maxConfrontations, reason: 'confrontation safety limit reached', winnerSide: null });
    }

    // Victory-related effects once after battle termination (same policy as legacy).
    if (state.outcome === 'allies_win' || state.outcome === 'enemies_win') {
      const winnerSide = state.outcome === 'allies_win' ? 'allies' : 'enemies';
      const winEv = engine.log.record({ kind: 'battle.end', round: state.round, outcome: state.outcome, winnerSide, combatModel: this.combatModel });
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
      engine.log.record({ kind: 'battle.end', round: state.round, outcome: 'draw', winnerSide: null, combatModel: this.combatModel });
    } else if (state.outcome === 'safety_limit') {
      engine.log.record({ kind: 'battle.end', round: state.round, outcome: 'safety_limit', winnerSide: null, safetyLimitReached: true, combatModel: this.combatModel });
    }

    const events = engine.log.events.slice(startLog);
    const rngLog = engine.rng.log.slice(startRng);
    return {
      status: 'EXPERIMENTAL_ONLY', mode: engine.mode, combatModel: this.combatModel,
      combatModelVersion: this.combatModelVersion, seed: engine.rng.seed,
      outcome: state.outcome || 'ended', maxConfrontations, maxRevivesPerUnit,
      rounds: state.rounds, confrontations: state.rounds,
      finalState: { allies: cloneStateUnits(allies), enemies: cloneStateUnits(enemies) },
      summary: {
        roundsPlayed: state.round, confrontationsPlayed: state.round,
        collisions: state.collisionCount, deathEvents: state.deathCount,
        revivalEvents: state.reviveCount, replacements: state.replacementCount,
        safetyLimitReached: state.safetyLimitReached,
        actionsAttempted: state.actionCounters.attempted, actionsTriggered: state.actionCounters.triggered,
        actionsApplied: state.actionCounters.applied, actionsBlocked: state.actionCounters.blocked,
        actionsSkipped: state.actionCounters.skipped, actionsUnsupported: state.actionCounters.unsupported,
        triggerAttempts: state.triggerLog.length,
        duplicateTriggersSkipped: state.triggerLog.filter(t => t.duplicate).length,
        totalDamageDealt: state.totalDamageDealt,
      },
      events, rngLog, triggerLog: state.triggerLog, actionCounters: state.actionCounters,
      initial: { allies: cloneStateUnits(scenario.allies || []), enemies: cloneStateUnits(scenario.enemies || []) },
      assumptions: [
        'EXPERIMENTAL_ONLY: sequential confrontation policy, not recovered original gameplay',
        'collision arithmetic: damage=min(attackerBP,defenderBP); both results from the same pre-collision state; atomic update; no rounding rule beyond exact numeric min/subtraction',
        'only the active (first living) unit of each ordered roster collides; reserves keep state unless an explicit skill affects them',
        `pre-contact during-battle skills act for the selected active pair only; ${this.combatModelVersion === '2' ? 'when both active units have a during-battle skill the side order is drawn from the seeded RNG (SEQUENTIAL_BP_V2 G19 experimental policy)' : 'SEQUENTIAL_BP_V1 keeps the historical fixed allies-first order (allies then enemies)'}; original order UNKNOWN`,
        'death processing (on_death, type 42 passive) runs before revival processing; post-collision revival is allowed once per living non-acting unit per confrontation and capped by maxRevivesPerUnit',
        'equal-BP simultaneous elimination is an experimental tie policy; revival effects run before the final winner is determined',
        'replacement picks the next first living unit in roster order; stable instanceIds are preserved',
        'safety limit maxConfrontations ends the battle with outcome safety_limit and no forced winner; it is not an original game mechanic',
        'evidence: APK A 1.0.6 sample 14/14 contacts and cross-version video 84/84 support min subtraction; no direct C 8.1 battle evidence',
      ],
      evidence: ['INFERRED_VALIDATED: APK A 1.0.6 sample collision min rule', 'OBSERVED: cross-version videos', 'EXPERIMENTAL_ONLY: sequential lifecycle policy', 'UNKNOWN: original C 8.1 battle engine'],
    };
  }
}
