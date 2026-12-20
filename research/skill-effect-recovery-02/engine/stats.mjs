// Stat formulas verified from APK C 8.1 libgame.so ARM64:
// getHeroStaticAttackAndDefenseByLevel 0x52a7b0; tough formula at 0x52accc;
// rebirth multiplier read from config.rebirth.rebirthBasisCoefficient via 0x52a7b0.
export function computeStats(form, level, rebirth = 0, config = null) {
  if (!form) throw new Error('form not found');
  if (!Number.isInteger(level) || level < 1) throw new Error('bad level');
  if (!Number.isInteger(rebirth) || rebirth < 0) throw new Error('bad rebirth');
  const atk = Math.floor(form.level1.atk + form.growth.atk * (level - 1));
  const def = Math.floor(form.level1.def + form.growth.def * (level - 1));
  const tough = Math.floor(form.level1.tough + form.growth.tough * (level - 1));
  let out = { atk, def, tough, level, rebirth, multiplier: 1 };
  if (rebirth > 0) {
    const coefs = config?.rebirth?.rebirthBasisCoefficient;
    if (!Array.isArray(coefs) || rebirth > coefs.length) throw new Error('rebirth out of config range');
    const m = coefs[rebirth - 1];
    out = { atk: Math.floor(atk * m), def: Math.floor(def * m), tough, level, rebirth, multiplier: m };
  }
  out.evidence = ['VERIFIED_CODE: NJStatic::getHeroStaticAttackAndDefenseByLevel 0x52a7b0',
                  'VERIFIED_CODE: NJStatic::getBodySkillByLevel 0x52accc (tough)'];
  return out;
}
