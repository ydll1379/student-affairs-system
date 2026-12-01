import type {
  BonusSubmission,
  DimensionResult,
  DualEvaluationResult,
  EvaluationDimension,
  EvaluationSnapshot,
  MoralClauseBreakdown,
  RuleDefinition,
  StudentProfile,
} from '../types/evaluation';

/** 德育素质基本分固定 60 分（细则第八条） */
export const MORAL_BASE_SCORE = 60;
/** 能力素质基础分固定 60 分（细则第九条） */
export const ABILITY_BASE_SCORE = 60;

export const DIMENSION_META: Record<
  EvaluationDimension,
  { label: string; weight: number; weightLabel: string; description: string }
> = {
  moral: {
    label: '德育素质',
    weight: 0.15,
    weightLabel: '15%',
    description: '基本分 60 分，按文明寝室、通报表扬、社会实践与志愿服务等细则加减分',
  },
  intellectual: {
    label: '智育素质',
    weight: 0.65,
    weightLabel: '65%',
    description: '课程学业成绩基础分与学科竞赛、科研成果、专业证书等智育拓展加分',
  },
  physical: {
    label: '体育素质',
    weight: 0.05,
    weightLabel: '5%',
    description: '体育课程与体测基础分，结合校级以上体育赛事及阳光体育达标加分',
  },
  ability: {
    label: '能力素质',
    weight: 0.15,
    weightLabel: '15%',
    description: '社会工作、学生干部履职、创新创业及文体特长等综合能力表现',
  },
};

export const RULE_DEFINITIONS: RuleDefinition[] = [
  // 第八条 德育素质 - 1. 文明寝室（不累计）
  {
    code: 'moral_dorm_college_member',
    dimension: 'moral',
    clauseIndex: '第1款',
    label: '二级学院文明寝室（成员 +2分）',
    shortLabel: '院级文明寝室成员',
    defaultPoints: 2,
    allowCustomPoints: false,
    minPoints: 2,
    maxPoints: 2,
    ruleHint: '所在寝室被评为二级学院文明寝室，成员每人加 2 分（不累计，取最高项）',
    requiresProof: true,
  },
  {
    code: 'moral_dorm_college_leader',
    dimension: 'moral',
    clauseIndex: '第1款',
    label: '二级学院文明寝室（寝室长 +3分）',
    shortLabel: '院级文明寝室长',
    defaultPoints: 3,
    allowCustomPoints: false,
    minPoints: 3,
    maxPoints: 3,
    ruleHint: '所在寝室被评为二级学院文明寝室，寝室长加 3 分（不累计，取最高项）',
    requiresProof: true,
  },
  {
    code: 'moral_dorm_uni_member',
    dimension: 'moral',
    clauseIndex: '第1款',
    label: '校级文明寝室（成员 +3分）',
    shortLabel: '校级文明寝室成员',
    defaultPoints: 3,
    allowCustomPoints: false,
    minPoints: 3,
    maxPoints: 3,
    ruleHint: '所在寝室被评为校级文明寝室，成员每人加 3 分（不累计，取最高项）',
    requiresProof: true,
  },
  {
    code: 'moral_dorm_uni_leader',
    dimension: 'moral',
    clauseIndex: '第1款',
    label: '校级文明寝室（寝室长 +5分）',
    shortLabel: '校级文明寝室长',
    defaultPoints: 5,
    allowCustomPoints: false,
    minPoints: 5,
    maxPoints: 5,
    ruleHint: '所在寝室被评为校级文明寝室，寝室长加 5 分（不累计，取最高项）',
    requiresProof: true,
  },

  // 第八条 德育素质 - 2. 通报表扬（不累计）
  {
    code: 'moral_commend_college',
    dimension: 'moral',
    clauseIndex: '第2款',
    label: '受二级学院通报表扬（+3分）',
    shortLabel: '二级学院通报表扬',
    defaultPoints: 3,
    allowCustomPoints: false,
    minPoints: 3,
    maxPoints: 3,
    ruleHint: '受二级学院通报表扬加 3 分（与校级通报表扬不累计，取最高项）',
    requiresProof: true,
  },
  {
    code: 'moral_commend_uni',
    dimension: 'moral',
    clauseIndex: '第2款',
    label: '受学校通报表扬（+5分）',
    shortLabel: '学校通报表扬',
    defaultPoints: 5,
    allowCustomPoints: false,
    minPoints: 5,
    maxPoints: 5,
    ruleHint: '受学校通报表扬加 5 分（不累计，取最高项）',
    requiresProof: true,
  },

  // 第八条 德育素质 - 3. 社会实践活动
  {
    code: 'moral_practice_base',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '参加“三下乡”、“四进社区”等社会实践活动（团组织确认 +5分）',
    shortLabel: '社会实践参与确认',
    defaultPoints: 5,
    allowCustomPoints: false,
    minPoints: 5,
    maxPoints: 5,
    ruleHint: '参加“三下乡”、“四进社区”等社会实践活动并得到团组织确认加 5 分',
    requiresProof: true,
  },
  {
    code: 'moral_practice_prov_1',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '社会实践获省级一等奖（另加 +10分）',
    shortLabel: '社会实践省级一等奖',
    defaultPoints: 10,
    allowCustomPoints: false,
    minPoints: 10,
    maxPoints: 10,
    ruleHint: '同一学年同一奖项加分以最高分计，不累计',
    requiresProof: true,
  },
  {
    code: 'moral_practice_prov_2',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '社会实践获省级二等奖（另加 +7分）',
    shortLabel: '社会实践省级二等奖',
    defaultPoints: 7,
    allowCustomPoints: false,
    minPoints: 7,
    maxPoints: 7,
    ruleHint: '同一学年同一奖项加分以最高分计，不累计',
    requiresProof: true,
  },
  {
    code: 'moral_practice_prov_3',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '社会实践获省级三等奖（另加 +4分）',
    shortLabel: '社会实践省级三等奖',
    defaultPoints: 4,
    allowCustomPoints: false,
    minPoints: 4,
    maxPoints: 4,
    ruleHint: '同一学年同一奖项加分以最高分计，不累计',
    requiresProof: true,
  },
  {
    code: 'moral_practice_uni_1',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '社会实践获校级一等奖（另加 +3分）',
    shortLabel: '社会实践校级一等奖',
    defaultPoints: 3,
    allowCustomPoints: false,
    minPoints: 3,
    maxPoints: 3,
    ruleHint: '同一学年同一奖项加分以最高分计，不累计',
    requiresProof: true,
  },
  {
    code: 'moral_practice_uni_2',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '社会实践获校级二等奖（另加 +2分）',
    shortLabel: '社会实践校级二等奖',
    defaultPoints: 2,
    allowCustomPoints: false,
    minPoints: 2,
    maxPoints: 2,
    ruleHint: '同一学年同一奖项加分以最高分计，不累计',
    requiresProof: true,
  },
  {
    code: 'moral_practice_uni_3',
    dimension: 'moral',
    clauseIndex: '第3款',
    label: '社会实践获校级三等奖（另加 +1分）',
    shortLabel: '社会实践校级三等奖',
    defaultPoints: 1,
    allowCustomPoints: false,
    minPoints: 1,
    maxPoints: 1,
    ruleHint: '同一学年同一奖项加分以最高分计，不累计',
    requiresProof: true,
  },

  // 第八条 德育素质 - 4. 校外青年志愿者（义工）活动
  {
    code: 'moral_volunteer_activity',
    dimension: 'moral',
    clauseIndex: '第4款',
    label: '参加校外青年志愿者（义工）活动（团组织确认，每次 +2分）',
    shortLabel: '校外志愿服务（每次+2）',
    defaultPoints: 2,
    allowCustomPoints: false,
    minPoints: 2,
    maxPoints: 2,
    ruleHint: '每次加 2 分，常规志愿活动累计不超过 6 分；第 4 款总累计不超过 20 分',
    requiresProof: true,
  },
  {
    code: 'moral_volunteer_outstanding',
    dimension: 'moral',
    clauseIndex: '第4款',
    label: '志愿服务表现特别突出受学院/团委/学工部表彰（额外 +10分）',
    shortLabel: '志愿服务突出表彰',
    defaultPoints: 10,
    allowCustomPoints: false,
    minPoints: 10,
    maxPoints: 10,
    ruleHint: '经二级学院、团委或学生工作部表彰额外加 10 分，第 4 款总累计不超过 20 分',
    requiresProof: true,
  },

  // 德育其他增减项
  {
    code: 'moral_other_bonus',
    dimension: 'moral',
    clauseIndex: '补充加分',
    label: '其他德育表现加分（自定义分值）',
    shortLabel: '其他德育加分',
    defaultPoints: 2,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 15,
    ruleHint: '经学院团委/学工部认定的其他思想品德与劳育加分项目',
    requiresProof: true,
  },
  {
    code: 'moral_deduction',
    dimension: 'moral',
    clauseIndex: '扣分项',
    label: '德育违纪或通报批评扣分（负分）',
    shortLabel: '德育扣分项',
    defaultPoints: -2,
    allowCustomPoints: true,
    minPoints: -40,
    maxPoints: -0.5,
    ruleHint: '依据德育细则进行德育扣分申报或记录',
    requiresProof: false,
  },

  // 智育素质加分项
  {
    code: 'intellectual_competition',
    dimension: 'intellectual',
    clauseIndex: '智育素质 · 竞赛创新',
    label: '学科专业竞赛获奖加分',
    shortLabel: '学科竞赛获奖',
    defaultPoints: 3,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 20,
    ruleHint: '省部级、国家级或校级学科竞赛获奖加分（需附获奖证书）',
    requiresProof: true,
  },
  {
    code: 'intellectual_research',
    dimension: 'intellectual',
    clauseIndex: '智育素质 · 科研论文',
    label: '学术论文、专利或科研项目立项结题',
    shortLabel: '科研论文专利',
    defaultPoints: 4,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 20,
    ruleHint: '公开发表学术论文、授权发明/实用新型专利或大创结题证明',
    requiresProof: true,
  },
  {
    code: 'intellectual_certificate',
    dimension: 'intellectual',
    clauseIndex: '智育素质 · 技能认证',
    label: '外语等级、计算机或职业资格证书加分',
    shortLabel: '专业资格认证',
    defaultPoints: 1.5,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 10,
    ruleHint: '如英语四六级高分、软考等专业技能证书',
    requiresProof: true,
  },

  // 体育素质加分项
  {
    code: 'physical_games',
    dimension: 'physical',
    clauseIndex: '体育素质 · 体育竞赛',
    label: '校运会及省级以上体育竞赛获奖加分',
    shortLabel: '体育赛事获奖',
    defaultPoints: 5,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 20,
    ruleHint: '参加校运动会或各级体育比赛获得名次的奖励加分',
    requiresProof: true,
  },
  {
    code: 'physical_fitness',
    dimension: 'physical',
    clauseIndex: '体育素质 · 体质达标',
    label: '国家学生体质健康测试优秀或阳光长跑加分',
    shortLabel: '体测优秀与跑操',
    defaultPoints: 3,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 15,
    ruleHint: '体测成绩达优秀等级或阳光长跑活动全勤证明',
    requiresProof: true,
  },

  // 能力素质加分项
  {
    code: 'ability_cadre',
    dimension: 'ability',
    clauseIndex: '能力素质 · 社会工作',
    label: '学生干部、班委或社团骨干任职考核加分',
    shortLabel: '学生干部履职',
    defaultPoints: 5,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 20,
    ruleHint: '担任校院学生会、班委、团支书或社团负责人且考核合格/优秀',
    requiresProof: true,
  },
  {
    code: 'ability_innovation',
    dimension: 'ability',
    clauseIndex: '能力素质 · 综合素养',
    label: '创新创业训练、文艺美育及技能竞赛加分',
    shortLabel: '创新创业与文体',
    defaultPoints: 4,
    allowCustomPoints: true,
    minPoints: 0.5,
    maxPoints: 20,
    ruleHint: '创新创业项目、校园文化艺术节及综合能力类赛事证明',
    requiresProof: true,
  },
];

export const RULE_MAP = new Map<string, RuleDefinition>(
  RULE_DEFINITIONS.map((rule) => [rule.code, rule])
);

const DORM_CODES = new Set([
  'moral_dorm_college_member',
  'moral_dorm_college_leader',
  'moral_dorm_uni_member',
  'moral_dorm_uni_leader',
]);

const COMMEND_CODES = new Set(['moral_commend_college', 'moral_commend_uni']);

const PRACTICE_AWARD_CODES = new Set([
  'moral_practice_prov_1',
  'moral_practice_prov_2',
  'moral_practice_prov_3',
  'moral_practice_uni_1',
  'moral_practice_uni_2',
  'moral_practice_uni_3',
]);

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp100(n: number): number {
  return Math.min(100, Math.max(0, round2(n)));
}

function computeMoralBreakdown(submissions: BonusSubmission[]): MoralClauseBreakdown {
  const baseScore = MORAL_BASE_SCORE;
  const moralItems = submissions.filter((s) => s.dimension === 'moral');

  // 1. 文明寝室（不累计，取最高分）
  const dormItems = moralItems.filter((s) => DORM_CODES.has(s.ruleCode));
  const dormRaw = dormItems.reduce((acc, s) => acc + s.points, 0);
  let dormBest: BonusSubmission | null = null;
  for (const item of dormItems) {
    if (!dormBest || item.points > dormBest.points) {
      dormBest = item;
    }
  }
  const dormEffective = dormBest ? dormBest.points : 0;

  // 2. 通报表扬（不累计，取最高分）
  const commendItems = moralItems.filter((s) => COMMEND_CODES.has(s.ruleCode));
  const commendRaw = commendItems.reduce((acc, s) => acc + s.points, 0);
  let commendBest: BonusSubmission | null = null;
  for (const item of commendItems) {
    if (!commendBest || item.points > commendBest.points) {
      commendBest = item;
    }
  }
  const commendEffective = commendBest ? commendBest.points : 0;

  // 3. 社会实践：团组织确认 (+5) + 同学年奖项取最高（不累计）
  const practiceBaseItems = moralItems.filter((s) => s.ruleCode === 'moral_practice_base');
  const practiceBaseEffective = practiceBaseItems.reduce((acc, s) => acc + s.points, 0);

  const practiceAwardItems = moralItems.filter((s) => PRACTICE_AWARD_CODES.has(s.ruleCode));
  const practiceAwardRaw = practiceAwardItems.reduce((acc, s) => acc + s.points, 0);
  const bestByYear = new Map<string, number>();
  for (const item of practiceAwardItems) {
    const yearKey = item.academicYear || 'default';
    const currentMax = bestByYear.get(yearKey) ?? 0;
    if (item.points > currentMax) {
      bestByYear.set(yearKey, item.points);
    }
  }
  let practiceAwardEffective = 0;
  for (const val of bestByYear.values()) {
    practiceAwardEffective += val;
  }
  const practiceDeduplicatedCount = Math.max(0, practiceAwardItems.length - bestByYear.size);

  // 4. 校外青年志愿者（义工）活动：常规每次 +2 上限 6 分，突出表彰额外 +10，第 4 条总计不超过 20 分
  const volunteerRegularItems = moralItems.filter(
    (s) => s.ruleCode === 'moral_volunteer_activity'
  );
  const volunteerRegularRaw = volunteerRegularItems.reduce((acc, s) => acc + s.points, 0);
  const volunteerRegularEffective = Math.min(6, volunteerRegularRaw);

  const volunteerOutstandingItems = moralItems.filter(
    (s) => s.ruleCode === 'moral_volunteer_outstanding'
  );
  const volunteerOutstandingRaw = volunteerOutstandingItems.reduce((acc, s) => acc + s.points, 0);
  const volunteerTotalEffective = Math.min(
    20,
    volunteerRegularEffective + volunteerOutstandingRaw
  );

  // 补充加减分项
  const otherItems = moralItems.filter(
    (s) => s.ruleCode === 'moral_other_bonus' || s.ruleCode === 'moral_deduction'
  );
  const otherAdjustmentEffective = otherItems.reduce((acc, s) => acc + s.points, 0);

  const rawTotal = round2(
    baseScore +
      dormEffective +
      commendEffective +
      practiceBaseEffective +
      practiceAwardEffective +
      volunteerTotalEffective +
      otherAdjustmentEffective
  );

  return {
    baseScore,
    dormRaw: round2(dormRaw),
    dormEffective: round2(dormEffective),
    dormActiveTitle: dormBest ? `${dormBest.ruleLabel}（${dormBest.title}）` : null,
    dormDeduplicatedCount: Math.max(0, dormItems.length - (dormBest ? 1 : 0)),
    commendRaw: round2(commendRaw),
    commendEffective: round2(commendEffective),
    commendActiveTitle: commendBest ? `${commendBest.ruleLabel}（${commendBest.title}）` : null,
    commendDeduplicatedCount: Math.max(0, commendItems.length - (commendBest ? 1 : 0)),
    practiceBaseEffective: round2(practiceBaseEffective),
    practiceAwardRaw: round2(practiceAwardRaw),
    practiceAwardEffective: round2(practiceAwardEffective),
    practiceDeduplicatedCount,
    volunteerRegularRaw: round2(volunteerRegularRaw),
    volunteerRegularEffective: round2(volunteerRegularEffective),
    volunteerOutstandingRaw: round2(volunteerOutstandingRaw),
    volunteerTotalEffective: round2(volunteerTotalEffective),
    otherAdjustmentEffective: round2(otherAdjustmentEffective),
    rawTotal,
    cappedTotal: clamp100(rawTotal),
  };
}

function computeSnapshot(
  profile: Pick<StudentProfile, 'intellectualBase' | 'physicalBase'>,
  submissions: BonusSubmission[]
): EvaluationSnapshot {
  const moralBreakdown = computeMoralBreakdown(submissions);
  const moralBonusEffective = round2(moralBreakdown.rawTotal - moralBreakdown.baseScore);
  const moralCapped = moralBreakdown.cappedTotal;

  const moral: DimensionResult = {
    dimension: 'moral',
    label: DIMENSION_META.moral.label,
    weight: DIMENSION_META.moral.weight,
    baseScore: moralBreakdown.baseScore,
    baseReady: true,
    bonusRaw: moralBonusEffective,
    rawTotal: moralBreakdown.rawTotal,
    cappedScore: moralCapped,
    weightedScore: round2(moralCapped * DIMENSION_META.moral.weight),
    itemCount: submissions.filter((s) => s.dimension === 'moral').length,
  };

  const buildStandardDimension = (
    dimension: 'intellectual' | 'physical' | 'ability',
    baseScore: number | null
  ): DimensionResult => {
    const items = submissions.filter((s) => s.dimension === dimension);
    const bonusRaw = round2(items.reduce((acc, item) => acc + item.points, 0));
    const baseReady = typeof baseScore === 'number' && Number.isFinite(baseScore);
    const safeBase = baseReady ? round2(baseScore) : 0;
    const rawTotal = round2(safeBase + bonusRaw);
    const cappedScore = baseReady ? clamp100(rawTotal) : 0;
    const meta = DIMENSION_META[dimension];
    return {
      dimension,
      label: meta.label,
      weight: meta.weight,
      baseScore: safeBase,
      baseReady,
      bonusRaw,
      rawTotal,
      cappedScore,
      weightedScore: baseReady ? round2(cappedScore * meta.weight) : 0,
      itemCount: items.length,
    };
  };

  // 能力素质基础分固定 60 分，不随档案或导入变化
  const intellectual = buildStandardDimension('intellectual', profile.intellectualBase);
  const physical = buildStandardDimension('physical', profile.physicalBase);
  const ability = buildStandardDimension('ability', ABILITY_BASE_SCORE);

  const isComplete = intellectual.baseReady && physical.baseReady;
  const totalScore = round2(
    moral.cappedScore * 0.15 +
      intellectual.cappedScore * 0.65 +
      physical.cappedScore * 0.05 +
      ability.cappedScore * 0.15
  );

  return {
    totalScore,
    isComplete,
    moral,
    intellectual,
    physical,
    ability,
    moralBreakdown,
  };
}

export function calculateEvaluation(
  profile: Pick<StudentProfile, 'intellectualBase' | 'physicalBase'>,
  submissions: BonusSubmission[]
): DualEvaluationResult {
  const approved = submissions.filter((s) => s.status === 'approved');
  const pending = submissions.filter((s) => s.status === 'pending');
  const rejected = submissions.filter((s) => s.status === 'rejected');

  const official = computeSnapshot(profile, approved);
  const projected = computeSnapshot(profile, [...approved, ...pending]);

  return {
    official,
    projected,
    pendingDelta: official.isComplete
      ? round2(projected.totalScore - official.totalScore)
      : 0,
    pendingCount: pending.length,
    approvedCount: approved.length,
    rejectedCount: rejected.length,
  };
}
