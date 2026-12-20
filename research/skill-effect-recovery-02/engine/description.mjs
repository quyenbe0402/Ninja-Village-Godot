// Description resolver. The display argument mapping is verified from ScreenSkillIntroduce::getSkill
// (VA 0x858804, jump table 0xd97c88). Battle formulas are not verified here.
export class DescriptionResolver {
  constructor(db, paramMap) {
    this.db = db;
    this.paramMap = paramMap;
  }
  resolve(skillId, { lang = 'vi', truncate = true } = {}) {
    const id = String(skillId);
    const skill = this.db.skills[id];
    if (!skill) return { skillId: Number(skillId), status: 'MISSING_SKILL', text: null, missing: ['skill'] };
    const key = lang === 'vi' ? 'vn' : lang;
    const template = (this.db.skill_desc[key] || this.db.skill_desc.en)[skill.type];
    if (typeof template !== 'string') return { skillId: Number(skillId), type: skill.type, status: 'MISSING_TEMPLATE', text: null, missing: ['template'] };
    const mapping = this.paramMap.types[String(skill.type)];
    const args = mapping ? mapping.display_args : [];
    const rawValues = args.map(a => skill[a]);
    // Client display path getCardJsonByInt 0x5299dc casts JSON real to int (trunc toward zero).
    const shown = rawValues.map(v => (truncate && typeof v === 'number' ? Math.trunc(v) : v));
    const missing = [];
    // Display-only correction for the damaged VN template. Preserve raw template.
    const repair = key === 'vn' && skill.type === 38 && template.includes('ORA％NGE');
    const renderTemplate = repair ? template.replace(/\{@[12]\|ORA％NGE[^}]*\}(?![％%])/g, '$&％') : template;
    const text = renderTemplate.replace(/\{@(\d+)[^}]*\}/g, (token, n) => {
      const idx = Number(n) - 1;
      if (idx < 0 || idx >= shown.length) { missing.push(Number(n)); return token; }
      return String(shown[idx]);
    });
    const truncated = rawValues.some((v, i) => typeof v === 'number' && v !== shown[i]);
    return {
      skillId: Number(skillId), type: skill.type, name: skill.name, lang, status: 'RESOLVED',
      text, template, displayCorrection: repair ? 'VN38_PERCENT' : null, args, rawValues, shownValues: shown, truncated, missing,
      evidence: ['VERIFIED_CODE: getSkill 0x858804 / jump table 0xd97c88', 'VERIFIED_DATA: skill_desc.enc']
    };
  }
}
