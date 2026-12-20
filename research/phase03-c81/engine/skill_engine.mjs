import { loadDatabase, SkillRegistry } from './database.mjs';
import { DescriptionResolver } from './description.mjs';
import { BondResolver } from './bonds.mjs';
import { DeterministicRNG } from './rng.mjs';
import { TriggerSystem } from './triggers.mjs';
import { BuffManager } from './buffs.mjs';
import { resolveTargets, enemyHasDuplicate } from './targeting.mjs';

export class BattleEventLog {
  constructor(events = []) { this.events = [...events]; }
  record(event) {
    const e = { ...structuredClone(event), seq: this.events.length + 1 };
    this.events.push(e);
    return e;
  }
  toJSON() { return this.events; }
}

// Description-derived experimental rules. None of these are verified battle formulas in the C 8.1 APK client.
const EXPERIMENTAL_TYPES = new Set([0, 1, 2, 3, 4, 5, 7, 10, 13, 14, 15, 16, 19, 20, 21, 22, 30, 31, 32, 33, 34, 35, 37, 38, 41, 42]);
const NO_CHANCE_ROLL = new Set([4, 30, 32, 37]);
// EXPERIMENTAL_ONLY lifecycle policy. Original durations/stacking are UNKNOWN in examined client code.
// Duration is counted in end-of-round ticks; 2 means the status survives the application round and the next round.
const DEFAULT_STATUS_DURATION = { seal: 2, silence: 2, ninjutsuNegated: 2, ninjutsuDisabled: null, berserk: null, immuneNinjutsu: null, copiedNinjutsu: null, poison: null };
const BLOCKING_STATUSES = ['seal', 'silence', 'ninjutsuDisabled', 'ninjutsuNegated'];
const HOSTILE_FLAG_STATUSES = new Set(['poison', 'seal', 'silence', 'ninjutsuDisabled', 'ninjutsuNegated']);
const POWER_OPS = new Set(['addPct', 'subPct', 'set']);
const TARGETS_NEEDING_ENEMY = new Set(['current_enemy', 'enemy', 'all_enemy', 'all_enemies', 'enemy_team', 'allies+enemies', 'ally_naruto']);
function unitRef(unit) { return unit?.instanceId ?? unit?.id ?? null; }
function isAliveUnit(u) { return Boolean(u) && u.alive !== false && Number(u.power) > 0; }

export class SkillEngine {
  constructor({ db, paramMap, mode = 'STRICT', rng = null, log = null, type13Model = 'B' } = {}) {
    if (!db || !paramMap) ({ db, paramMap } = loadDatabase());
    if (mode !== 'STRICT' && mode !== 'EXPERIMENTAL') throw new Error('mode must be STRICT or EXPERIMENTAL');
    if (type13Model !== 'A' && type13Model !== 'B') throw new Error('type13Model must be A or B');
    this.mode = mode;
    this.type13Model = type13Model;
    this.db = db;
    this.registry = new SkillRegistry(db, paramMap);
    this.description = new DescriptionResolver(db, paramMap);
    this.bonds = new BondResolver(db);
    this.rng = rng || new DeterministicRNG(1);
    this.log = log || new BattleEventLog();
    this.buffs = new BuffManager(this.log);
    this.triggers = new TriggerSystem();
  }

  setMode(mode) {
    if (mode !== 'STRICT' && mode !== 'EXPERIMENTAL') throw new Error('bad mode');
    this.mode = mode;
  }

  experimentalEligibility(skill) {
    if (this.mode === 'STRICT') return { ok: false, reason: `STRICT mode: no verified client battle execution for skill type ${skill.type}` };
    if (skill.inDirectCollection !== true) return { ok: false, reason: 'outside direct collection' };
    if (!EXPERIMENTAL_TYPES.has(skill.type)) return { ok: false, reason: `no experimental rule for skill type ${skill.type}` };
    return { ok: true, reason: null };
  }

  _unsupported(skill, reason) {
    const ev = this.log.record({
      kind: 'skill.unsupported', mode: this.mode, skillId: Number(skill.id ?? 0), type: skill.type,
      reason, params: { x: skill.x, y: skill.y, z: skill.z, cycle: skill.cycle, passive: skill.passive, position: skill.position, effect: skill.effect }
    });
    const desc = this.description.resolve(skill.id, { lang: 'vi' });
    return {
      status: 'UNSUPPORTED', skillId: Number(skill.id), type: skill.type, mode: this.mode, attempted: true, triggered: false, applied: false, outcome: 'unsupported',
      reason, description: desc, logEvent: ev,
      evidence: ['VERIFIED_DATA: skill.enc', 'UNKNOWN: battle execution formula not present in examined APK C 8.1 client code']
    };
  }

  executeSkill(inputId, ctx = {}) {
    // Never accept caller-provided membership, type or parameters.
    const key = typeof inputId === 'object' ? inputId?.id : inputId;
    const skill = this.registry.skill(key);
    if (!skill) {
      const skillId = key == null ? null : String(key);
      const logEvent = this.log.record({ kind: 'skill.missing', mode: this.mode, skillId });
      return { status: 'MISSING_SKILL', skillId: skillId !== null && Number.isFinite(Number(skillId)) ? Number(skillId) : skillId, attempted: true, triggered: false, applied: false, outcome: 'skipped', reason: 'missing skill', logEvent };
    }
    const eligible = this.experimentalEligibility(skill);
    if (!eligible.ok) return this._unsupported(skill, eligible.reason);
    if (!ctx.self) return { status: 'INVALID_CONTEXT', skillId: Number(skill.id), attempted: true, triggered: false, applied: false, outcome: 'skipped', reason: 'ctx.self is required', logEvent: null };
    const plan = this._buildPlan(skill, ctx);
    const trigger = this.triggers.triggerOf(skill.type);
    const round = ctx.round ?? 0;
    // Validate phase and actor state before blocking statuses (no status/RNG mutation on invalid phase).
    if (ctx.phase != null && ctx.phase !== plan.trigger) {
      const ev = this.log.record({ kind: 'skill.experimental.skip', skillId: Number(skill.id), round, reason: `phase is not ${plan.trigger}` });
      return { status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, attempted: true, triggered: false, applied: false, outcome: 'skipped', executed: false,
        plan, condition: { ok: false, reason: `phase is not ${plan.trigger}` }, roll: null, applied: [], assumptions: plan.assumptions, ambiguity: plan.ambiguity,
        description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: [ev],
        evidence: ['INFERRED: skill_desc text', 'RNG policy: deterministic remake', 'UNKNOWN: original battle formula'] };
    }
    if (ctx.self.alive === false && plan.trigger === 'during_battle') {
      const ev = this.log.record({ kind: 'skill.experimental.skip', skillId: Number(skill.id), round, reason: 'actor is dead' });
      return { status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, attempted: true, triggered: false, applied: false, outcome: 'skipped', executed: false,
        plan, condition: { ok: false, reason: 'actor is dead' }, roll: null, applied: [], assumptions: plan.assumptions, ambiguity: plan.ambiguity,
        description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: [ev],
        evidence: ['INFERRED: skill_desc text', 'RNG policy: deterministic remake', 'UNKNOWN: original battle formula'] };
    }
    // EXPERIMENTAL_ONLY status gate: only active during-battle skills are blocked by these statuses.
    // Death/victory/after-battle triggers still run so their lifecycle can complete.
    if (trigger === 'during_battle' && ctx.self.statuses) {
      const blocking = BLOCKING_STATUSES.find(st => this.buffs.has(ctx.self, st));
      if (blocking) {
        if (blocking === 'ninjutsuNegated') this.buffs.remove(ctx.self, blocking, { sourceSkillId: Number(skill.id), reason: 'negated_skill_consumed' });
        const ev = this.log.record({ kind: 'skill.experimental.blocked', skillId: Number(skill.id), type: skill.type, round, status: blocking, reason: `blocked by status ${blocking}` });
        return { status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, mode: this.mode,
          attempted: true, triggered: false, applied: false, outcome: 'blocked', blocked: true, blockedBy: blocking,
          executed: false, plan, condition: { ok: false, reason: `blocked by status ${blocking}` }, roll: null, applied: [],
          assumptions: ['EXPERIMENTAL: seal/silence/ninjutsuDisabled/ninjutsuNegated block during-battle activation'], ambiguity: [],
          description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: [ev],
          evidence: ['INFERRED: skill_desc text', 'UNKNOWN: original duration and blocking rules'] };
      }
    }
    // Validate required targets before activation conditions and RNG.
    const missingTarget = this._missingRequiredTarget(plan, ctx);
    if (missingTarget) {
      const ev = this.log.record({ kind: 'skill.experimental.skip', skillId: Number(skill.id), round, reason: missingTarget });
      return { status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, attempted: true, triggered: false, applied: false, outcome: 'skipped', executed: false,
        plan, condition: { ok: false, reason: missingTarget }, roll: null, applied: [], assumptions: plan.assumptions, ambiguity: plan.ambiguity,
        description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: [ev],
        evidence: ['INFERRED: skill_desc text', 'RNG policy: deterministic remake', 'UNKNOWN: original battle formula'] };
    }
    const startEv = this.log.record({
      kind: 'skill.experimental.start', skillId: Number(skill.id), type: skill.type, trigger: plan.trigger,
      params: { x: skill.x, y: skill.y, z: skill.z }, assumptions: plan.assumptions, ambiguity: plan.ambiguity
    });
    const cond = this._checkCondition(plan.condition, ctx);
    let rolled = null;
    if (!cond.ok) {
      const ev = this.log.record({ kind: 'skill.experimental.skip', skillId: Number(skill.id), round, reason: cond.reason });
      return { status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, attempted: true, triggered: false, applied: false, outcome: 'skipped', executed: false,
        plan, condition: cond, roll: null, applied: [], assumptions: plan.assumptions, ambiguity: plan.ambiguity,
        description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: [startEv, ev],
        evidence: ['INFERRED: skill_desc text', 'RNG policy: deterministic remake', 'UNKNOWN: original battle formula'] };
    }
    if (plan.chancePct !== null) {
      rolled = { chancePct: plan.chancePct, success: this.rng.chance(plan.chancePct) };
      if (!rolled.success) {
        const ev = this.log.record({ kind: 'skill.experimental.roll_fail', skillId: Number(skill.id), round, ...rolled });
        return { status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, attempted: true, triggered: false, applied: false, outcome: 'skipped', executed: false,
          plan, condition: cond, roll: rolled, applied: [], assumptions: plan.assumptions, ambiguity: plan.ambiguity,
          description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: [startEv, ev],
          evidence: ['INFERRED: skill_desc text', 'RNG policy: deterministic remake', 'UNKNOWN: original battle formula'] };
      }
    }
    const events = [startEv];
    if (rolled) events.push(this.log.record({ kind: 'skill.experimental.roll', skillId: Number(skill.id), round, ...rolled }));
    const applied = [];
    for (const action of plan.actions) applied.push(this._applyAction(skill, action, ctx, round, events));
    const didApply = applied.some(a => (a.applied || []).some(e => e && e.skipped !== true));
    const outcome = didApply ? 'applied' : 'skipped';
    return {
      status: 'EXPERIMENTAL_ONLY', skillId: Number(skill.id), type: skill.type, attempted: true, triggered: true, didApply, applied, outcome, executed: true, plan,
      condition: cond, roll: rolled, applied, assumptions: plan.assumptions, ambiguity: plan.ambiguity,
      description: this.description.resolve(skill.id, { lang: 'vi' }), logEvents: events,
      evidence: ['INFERRED: skill_desc text', 'RNG policy: deterministic remake', 'UNKNOWN: original battle formula']
    };
  }

  _checkCondition(condition, ctx) {
    if (!condition) return { ok: true, reason: null };
    switch (condition.type) {
      case 'duplicate_enemy': return { ok: enemyHasDuplicate(ctx.enemies || (ctx.enemy ? [ctx.enemy] : [])), reason: 'no duplicate Ninja in enemy team' };
      case 'enemy_higher': return { ok: Number(ctx.enemy?.power || 0) > Number(ctx.self.power), reason: 'enemy BP not higher' };
      case 'self_higher': return { ok: Number(ctx.self.power) > Number(ctx.enemy?.power || 0), reason: 'own BP not higher' };
      case 'enemy_lower': return { ok: Number(ctx.enemy?.power || 0) < Number(ctx.self.power), reason: 'enemy BP not lower' };
      case 'enemy_male': return { ok: ctx.enemy?.gender === 'male' || ctx.enemy?.gender === 'M' || ctx.enemy?.gender === 1 || ctx.enemy?.isMale === true, reason: 'current enemy is not male' };
      case 'ally_lower': return { ok: this._sumAlive(ctx.allies || [ctx.self]) < this._sumAlive(ctx.enemies || (ctx.enemy ? [ctx.enemy] : [])), reason: 'ally BP is not lower' };
      case 'ally_higher': return { ok: this._sumAlive(ctx.allies || [ctx.self]) >= this._sumAlive(ctx.enemies || (ctx.enemy ? [ctx.enemy] : [])), reason: 'ally BP is higher' };
      case 'naruto_sasuke_dead': {
        const naruto = resolveTargets('ally_naruto', ctx).length > 0;
        const sasukeDead = ctx.sasukeDead === true || (ctx.allies || []).some(u => u.isCommemSusanooSasuke && u.alive === false);
        return { ok: naruto && sasukeDead, reason: 'Naruto alive and commemorative Susanoo Sasuke dead before Naruto not satisfied' };
      }
      case 'enemy_activated_ninjutsu': return { ok: Boolean(ctx.event?.enemyActivatedNinjutsu), reason: 'enemy did not activate Ninjutsu' };
      case 'phase_on_death': return { ok: ctx.phase === 'on_death', reason: 'phase is not on_death' };
      case 'phase_on_victory': return { ok: ctx.phase === 'on_victory', reason: 'phase is not on_victory' };
      case 'phase_after_battle': return { ok: ctx.phase === 'after_battle', reason: 'phase is not after_battle' };
      default: return { ok: false, reason: 'unknown condition ' + condition.type };
    }
  }
  _sumAlive(list) { return list.filter(u => u && u.alive !== false && Number(u.power) > 0).reduce((s, u) => s + Number(u.power), 0); }

  _missingRequiredTarget(plan, ctx) {
    if (!plan || !Array.isArray(plan.actions)) return null;
    const enemies = ctx.enemies || (ctx.enemy ? [ctx.enemy] : []);
    const allies = ctx.allies || (ctx.self ? [ctx.self] : []);
    const enemyAlive = isAliveUnit(ctx.enemy) || enemies.some(isAliveUnit);
    const deadAlly = allies.some(u => u && !isAliveUnit(u));
    const narutoAlly = allies.some(u => isAliveUnit(u) && u.isNaruto === true);
    for (const action of plan.actions) {
      if (TARGETS_NEEDING_ENEMY.has(action.target) && !enemyAlive) return 'missing target';
      if ((action.target === 'one_dead_ally' || action.target === 'all_dead_allies') && !deadAlly) return 'missing target';
      if (action.target === 'ally_naruto' && !narutoAlly) return 'missing target';
    }
    return null;
  }

  _buildPlan(skill, ctx) {
    const t = skill.type;
    const x = Number(skill.x), y = Number(skill.y), z = Number(skill.z);
    const a = (target, op, pct, basis, extra = {}) => ({ target, op, pct, basis, ...extra });
    let condition = null, actions = [], assumptions = [], ambiguity = [];
    const chancePct = NO_CHANCE_ROLL.has(t) ? null : x;
    switch (t) {
      case 0: actions = [a('self', 'addPct', y, 'own_current')]; break;
      case 1: actions = [a('self', 'addPct', y, 'enemy_current')]; break;
      case 2: actions = [a('self', 'addPct', y, 'gear_power')]; assumptions.push('gear_power = sum of equipped Weapon+Armor stat'); break;
      case 3: actions = [a('self', 'addPct', y, 'dead_ally_power')]; assumptions.push('uses highest-BP dead ally; which ally is UNKNOWN'); break;
      case 4: condition = { type: 'duplicate_enemy' }; actions = [a('self', 'addPct', y, 'own_current')]; break;
      case 5: actions = [a('self', 'addPct', y, 'own_current'), a('self', 'flag', z, null, { status: 'nextTurnDebtPct' })]; assumptions.push('next-turn reduction applies to BP remainder after current increase'); break;
      case 7: actions = [a('current_enemy', 'subPct', y, 'target_current')]; break;
      case 10: condition = { type: 'phase_on_death' }; actions = [a('current_enemy', 'subPct', y, 'target_initial')]; assumptions.push('"huge DMG capped at y% of initial BP" modeled as loss capped at y% of enemy initial BP; target of cap is ambiguous'); ambiguity.push('type10 cap owner (self or enemy initial BP)'); break;
      case 13:
        actions = [a('self', 'addPct', y, 'own_current'), a('current_enemy', 'subPct', this.type13Model === 'A' ? y : z, 'target_current')];
        assumptions.push(this.type13Model === 'A' ? 'MODEL A: enemy reduction uses y although client display also shows y twice' : 'MODEL B (default): enemy reduction uses raw z although client display shows y twice');
        ambiguity.push('type 13: display x,y,y vs MODEL A(y)/MODEL B(z); original battle rule unknown');
        break;
      case 14: condition = { type: 'enemy_higher' }; actions = [a('self', 'addPct', y, 'difference_self_enemy')]; break;
      case 15: condition = { type: 'enemy_activated_ninjutsu' }; actions = [a('self', 'flag', null, null, { status: 'copiedNinjutsu', value: ctx.event?.enemySkillId ?? null, duration: null })]; assumptions.push('copy target = last enemy activated Ninjutsu; copy persists until used or overwritten'); break;
      case 16: condition = { type: 'enemy_activated_ninjutsu' }; actions = [a('current_enemy', 'flag', null, null, { status: 'ninjutsuNegated', duration: 2 })]; assumptions.push('negation expires after two end-of-round ticks if not consumed'); break;
      case 19: actions = [a('all_dead_allies', 'revivePct', y, 'target_initial')]; assumptions.push('chance decrease per revived ally is not modeled; uses base x'); ambiguity.push('type19 chance decrease formula'); break;
      case 20: actions = [a('one_dead_ally', 'revivePct', y, 'target_initial')]; assumptions.push('first dead ally is selected; selection order UNKNOWN'); break;
      case 21: condition = { type: 'phase_on_victory' }; actions = [a('self', 'flag', 1, null, { status: 'revivedAfterVictory' }), a('self', 'addPct', y, 'own_initial')]; break;
      case 22: actions = [a('current_enemy', 'subPct', y, 'gear_power')]; assumptions.push('gear_power = sum of equipped Weapon+Armor stat'); break;
      case 30: condition = { type: 'phase_on_death' }; actions = [a('enemy_team', 'flag', null, null, { status: 'ninjutsuDisabled', duration: null })]; assumptions.push('ninjutsuDisabled lasts for the rest of the battle'); break;
      case 31: actions = [a('current_enemy', 'flag', null, null, { status: 'poison', duration: null })]; assumptions.push('poison blocks revival and stacks count; per-turn poison damage is UNKNOWN and not modeled'); break;
      case 32: condition = { type: 'phase_after_battle' }; actions = [a('self', 'addPct', y, 'damage_dealt')]; break;
      case 33: condition = { type: 'enemy_lower' }; actions = [a('current_enemy', 'set', 1, 'absolute')]; assumptions.push('"to 1 or to y% initial" modeled as set 1; alternative branch UNKNOWN'); ambiguity.push('type33 branch rule'); break;
      case 34: actions = [a('current_enemy', 'flag', null, null, { status: 'silence', duration: 2 })]; assumptions.push('silence blocks during-battle activation for the application round and next round'); break;
      case 35: actions = [a('current_enemy', 'set', 1, 'absolute')]; break;
      case 37: condition = { type: 'enemy_male' }; actions = [a('self', 'addPct', y, 'own_current')]; break;
      case 38: actions = [a('current_enemy', 'flag', null, null, { status: 'seal', duration: 2 }), a('current_enemy', 'subPct', z, 'difference_self_enemy_for_enemy', { when: 'self_higher' })]; assumptions.push('seal occurs on activation and blocks during-battle activation for two end-of-round ticks; BP difference inflicted only when own BP higher'); break;
      case 41: actions = [a('allies', 'addPct', y, 'target_initial', { when: 'ally_lower' }), a('enemy_team', 'flag', null, null, { status: 'seal', duration: 2 })]; assumptions.push('ally BP increase applies when ally total lower; seal applies in both branches for two end-of-round ticks'); ambiguity.push('type41 ally target scope (all allies vs current)'); break;
      case 42: condition = { type: 'naruto_sasuke_dead' }; actions = [a('ally_naruto', 'flag', null, null, { status: 'berserk', immunity: 'ninjutsu', duration: null }), a('current_enemy', 'set', 1, 'absolute')]; assumptions.push('berserk and immunity to Ninjutsu last for the rest of the battle'); break;
      default: break;
    }
    return { type: t, trigger: this.triggers.triggerOf(t), condition, chancePct, actions, type13Model: t === 13 ? this.type13Model : null,
      assumptions: ['EXPERIMENTAL: rule derived from skill_desc template text only', ...assumptions], ambiguity };
  }

  _basisValue(basis, target, ctx) {
    const num = v => Number(v || 0);
    switch (basis) {
      case 'own_current': return num(target.power);
      case 'enemy_current': return num(ctx.enemy?.power);
      case 'target_current': return num(target.power);
      case 'target_initial': return num(target.initialPower ?? target.power);
      case 'own_initial': return num(ctx.self.initialPower ?? ctx.self.power);
      case 'gear_power': return num(ctx.gearPower ?? target.gearPower);
      case 'dead_ally_power': { const dead = (ctx.allies || []).filter(u => u.alive === false); return dead.length ? Math.max(...dead.map(u => num(u.power))) : 0; }
      case 'difference_self_enemy': return Math.max(0, num(ctx.enemy?.power) - num(ctx.self.power));
      case 'difference_self_enemy_for_enemy': return Math.max(0, num(ctx.self.power) - num(ctx.enemy?.power));
      case 'damage_dealt': return num(ctx.damageDealt);
      default: return 0;
    }
  }

  _applyAction(skill, action, ctx, round, events) {
    if (action.when) {
      const c = this._checkCondition({ type: action.when }, ctx);
      if (!c.ok) {
        const skipEv = this.log.record({ kind: 'skill.experimental.action_skip', skillId: Number(skill.id), round, when: action.when, reason: c.reason });
        events.push(skipEv);
        return { targetKey: action.target, op: action.op, skipped: true, reason: c.reason, applied: [] };
      }
    }
    let targets;
    if (action.target === 'allies') targets = (ctx.allies || [ctx.self]).filter(u => u && u.alive !== false && Number(u.power) > 0);
    else targets = resolveTargets(action.target, ctx);
    if (action.op === 'flag' && action.target === 'allies') targets = (ctx.allies || [ctx.self]);
    if (action.op === 'flag' && action.target === 'allies+enemies') targets = [...(ctx.allies || []), ...(ctx.enemies || [])];
    const out = [];
    for (const unit of targets) {
      const targetId = unitRef(unit);
      if (action.op === 'revivePct' && this.buffs.has(unit, 'poison')) {
        const skipEv = this.log.record({ kind: 'skill.experimental.action_skip', skillId: Number(skill.id), round, target: targetId, reason: 'poisoned unit cannot be revived' });
        events.push(skipEv);
        out.push({ target: targetId, op: action.op, skipped: true, reason: 'poisoned unit cannot be revived' });
        continue;
      }
      // Sequential model safety guard (EXPERIMENTAL_ONLY): finite revive cap per unit.
      // Legacy contexts never set reviveLimitReached, so legacy behavior is unchanged.
      if (action.op === 'revivePct' && ctx.reviveLimitReached && ctx.reviveLimitReached[String(targetId)] === true) {
        const skipEv = this.log.record({ kind: 'skill.experimental.action_skip', skillId: Number(skill.id), round, target: targetId, reason: 'revive limit reached' });
        events.push(skipEv);
        out.push({ target: targetId, op: action.op, skipped: true, reason: 'revive limit reached' });
        continue;
      }
      const hostile = action.op === 'subPct'
        || (action.op === 'set' && Number(action.pct) < Number(unit.power))
        || (action.op === 'flag' && HOSTILE_FLAG_STATUSES.has(action.status));
      if (hostile && this.buffs.has(unit, 'counter')) {
        this.buffs.remove(unit, 'counter', { sourceSkillId: Number(skill.id), reason: 'counter_consumed' });
        const ev = this.log.record({ kind: 'effect.countered', skillId: Number(skill.id), round, target: targetId, action: action.op, status: action.status ?? null });
        events.push(ev);
        out.push({ target: targetId, op: action.op, skipped: true, reason: 'counter consumed' });
        continue;
      }
      if (hostile && (this.buffs.has(unit, 'immuneNinjutsu') || this.buffs.get(unit, 'berserk')?.immunity === 'ninjutsu')) {
        const ev = this.log.record({ kind: 'effect.blocked_immunity', skillId: Number(skill.id), round, target: targetId, action: action.op, status: action.status ?? null });
        events.push(ev);
        out.push({ target: targetId, op: action.op, skipped: true, reason: 'immune to ninjutsu' });
        continue;
      }
      if (POWER_OPS.has(action.op) && unit.alive === false) {
        const ev = this.log.record({ kind: 'skill.experimental.action_skip', skillId: Number(skill.id), round, target: targetId, reason: 'target is dead' });
        events.push(ev);
        out.push({ target: targetId, op: action.op, skipped: true, reason: 'target is dead' });
        continue;
      }
      if (action.op === 'revivePct' && !(unit.alive === false || Number(unit.power) <= 0)) {
        const ev = this.log.record({ kind: 'skill.experimental.action_skip', skillId: Number(skill.id), round, target: targetId, reason: 'target is not dead' });
        events.push(ev);
        out.push({ target: targetId, op: action.op, skipped: true, reason: 'target is not dead' });
        continue;
      }
      const before = unit.power;
      const beforeAlive = unit.alive;
      const beforeStatuses = structuredClone(unit.statuses || {});
      let delta = 0, after = before;
      if (action.op === 'addPct') {
        delta = this._basisValue(action.basis, unit, ctx) * Number(action.pct) / 100;
        after = Number(before) + delta;
        unit.power = Math.max(0, after);
        after = unit.power;
      } else if (action.op === 'subPct') {
        delta = this._basisValue(action.basis, unit, ctx) * Number(action.pct) / 100;
        after = Math.max(0, Number(before) - delta);
        unit.power = after;
        delta = after - Number(before);
      } else if (action.op === 'set') {
        after = Math.max(0, Number(action.pct)); unit.power = after; delta = after - Number(before);
      } else if (action.op === 'revivePct') {
        unit.alive = true;
        after = this._basisValue(action.basis, unit, ctx) * Number(action.pct) / 100;
        unit.power = Math.max(0, after); after = unit.power;
        delta = after - Number(before);
      } else if (action.op === 'flag') {
        const duration = action.duration !== undefined ? action.duration : (DEFAULT_STATUS_DURATION[action.status] ?? null);
        if (action.status === 'poison') this.buffs.apply(unit, 'poison', { sourceSkillId: Number(skill.id) });
        else if (action.status === 'nextTurnDebtPct') {
          unit.nextTurnDebtPct = Number(action.pct);
          unit.nextTurnDebtSourceSkillId = Number(skill.id);
          unit.nextTurnDebtSourceRound = round;
        }
        else if (action.status === 'berserk') {
          this.buffs.apply(unit, 'berserk', { sourceSkillId: Number(skill.id), duration: null, meta: { immunity: action.immunity || null } });
          this.buffs.apply(unit, 'immuneNinjutsu', { sourceSkillId: Number(skill.id), duration: null });
        } else if (action.status === 'copiedNinjutsu') {
          unit.copiedNinjutsu = action.value ?? null;
          this.buffs.apply(unit, 'copiedNinjutsu', { sourceSkillId: Number(skill.id), duration: null, meta: { skillId: action.value ?? null } });
        } else if (action.status === 'revivedAfterVictory') unit.alive = true;
        else this.buffs.apply(unit, action.status, { sourceSkillId: Number(skill.id), duration });
      }
      const actionEv = this.log.record({
        kind: 'skill.experimental.action', skillId: Number(skill.id), round, target: targetId, targetInstanceId: targetId,
        op: action.op, basis: action.basis, pct: action.pct, status: action.status ?? null,
        before, after, aliveBefore: beforeAlive, aliveAfter: unit.alive, delta,
        statusesBefore: beforeStatuses, statusesAfter: structuredClone(unit.statuses || {})
      });
      events.push(actionEv);
      if (action.op === 'revivePct' && unit.alive === true && Number(unit.power) > 0) {
        const ev = this.log.record({ kind: 'unit.revive', round, target: targetId, targetUnitId: targetId, targetInstanceId: targetId, skillId: Number(skill.id), power: unit.power, alive: true });
        events.push(ev);
      }
      if (POWER_OPS.has(action.op) && Number(unit.power) <= 0) {
        unit.power = 0;
        if (unit.alive !== false) {
          unit.alive = false;
          const deathEv = this.log.record({ kind: 'unit.death', round, target: targetId, targetUnitId: targetId, targetInstanceId: targetId, skillId: Number(skill.id), cause: 'power_zero', alive: false });
          events.push(deathEv);
        }
      }
      if (action.op === 'revivePct' && Number(unit.power) <= 0) {
        unit.alive = false;
        const deathEv = this.log.record({ kind: 'unit.death', round, target: targetId, targetUnitId: targetId, targetInstanceId: targetId, skillId: Number(skill.id), cause: 'revive_zero_power', alive: false });
        events.push(deathEv);
      }
      out.push({ target: targetId, op: action.op, before, after, delta, status: action.status ?? null });
    }
    return { targetKey: action.target, op: action.op, applied: out };
  }

  // Server replay records are opaque data in the client: returnWarsProcessDataSuccess 0x780114 parses fields
  // and NinjaWarsProcessLayer replays them. No client combat formula is applied here.
  ingestReplayRecord(record) {
    const required = ['process', 'heros_skill_Times', 'attacker_status', 'defender_status'];
    // Minimal offline input check. The internal replay schema remains unknown.
    const value = record && typeof record === 'object' && !Array.isArray(record) ? record : {};
    const missing = required.filter(k => !Object.hasOwn(value, k) || value[k] == null);
    const hasProcess = Array.isArray(value.process);
    const invalid = !missing.includes('process') && !hasProcess ? ['process'] : [];
    const ev = this.log.record({ kind: 'server.replay.record', hasProcess, keys: Object.keys(value), missing, invalid });
    return { status: missing.length || invalid.length ? 'INCOMPLETE_SERVER_REPLAY' : 'SERVER_REPLAY_DATA_ONLY', missing, invalid, logEvent: ev,
      evidence: ['VERIFIED_CODE: returnWarsProcessDataSuccess 0x780114', 'VERIFIED_CODE: getWarsProcessData 0x76d0b4'] };
  }
}
