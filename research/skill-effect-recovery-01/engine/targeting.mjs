// Target resolver. Target semantics are description-derived (INFERRED), not recovered from client combat code.
export function resolveTargets(key, ctx) {
  const alive = u => u && u.alive !== false && Number(u.power) > 0;
  const dead = u => u && !alive(u);
  const enemies = ctx.enemies || (ctx.enemy ? [ctx.enemy] : []);
  const allies = ctx.allies || (ctx.self ? [ctx.self] : []);
  switch (key) {
    case 'self': return ctx.self ? [ctx.self] : [];
    case 'current_enemy': return ctx.enemy ? [ctx.enemy] : [];
    case 'all_enemies': case 'enemy_team': return enemies.filter(alive);
    case 'enemy': return enemies.filter(alive);
    case 'all_dead_allies': return allies.filter(dead);
    case 'one_dead_ally': { const d = allies.find(dead); return d ? [d] : []; }
    case 'allies+enemies': return [...allies.filter(alive), ...enemies.filter(alive)];
    case 'ally_naruto': return allies.filter(u => alive(u) && (u.isNaruto || u.id === 10106 || u.id === 15106));
    default: return [];
  }
}
export function enemyHasDuplicate(enemies) {
  const ids = (enemies || []).map(u => String(u.rootId ?? u.id));
  return new Set(ids).size < ids.length;
}
