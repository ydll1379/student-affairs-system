import { DIMENSION_META, RULE_DEFINITIONS } from '../lib/rulesEngine';
import type {
  BonusSubmission,
  DimensionResult,
  DualEvaluationResult,
  EvaluationDimension,
  StudentProfile,
} from '../types/evaluation';

export type BreakdownFilter = 'all' | EvaluationDimension;

interface ScoreBreakdownProps {
  profile: StudentProfile;
  submissions: BonusSubmission[];
  evaluation: DualEvaluationResult;
  filter: BreakdownFilter;
  onFilterChange: (filter: BreakdownFilter) => void;
  readOnly?: boolean;
  hideTitle?: boolean;
  onDeclare?: (dimension: EvaluationDimension, ruleCode?: string) => void;
  onManage?: () => void;
  onEditBase?: () => void;
  className?: string;
}

export function ScoreBreakdown({
  submissions,
  evaluation,
  filter,
  onFilterChange,
  readOnly = false,
  hideTitle = false,
  onDeclare,
  onManage,
  onEditBase,
  className = '',
}: ScoreBreakdownProps) {
  const { official, projected } = evaluation;
  const mb = projected.moralBreakdown;
  const officialMb = official.moralBreakdown;

  const showMoral = filter === 'all' || filter === 'moral';
  const showIntellectual = filter === 'all' || filter === 'intellectual';
  const showPhysical = filter === 'all' || filter === 'physical';
  const showAbility = filter === 'all' || filter === 'ability';

  const sumRulePoints = (codes: string[], statuses: Array<'approved' | 'pending'>): number =>
    submissions
      .filter((s) => codes.includes(s.ruleCode) && statuses.includes(s.status as 'approved' | 'pending'))
      .reduce((acc, s) => acc + s.points, 0);

  const countRuleItems = (codes: string[]): number =>
    submissions.filter((s) => codes.includes(s.ruleCode) && s.status !== 'rejected').length;

  const declareButton = (dimension: EvaluationDimension, ruleCode: string) => {
    if (readOnly || !onDeclare) return null;
    return (
      <button
        type="button"
        onClick={() => onDeclare(dimension, ruleCode)}
        className="text-xs font-medium text-[#0071E3] hover:underline whitespace-nowrap cursor-pointer"
      >
        去申报
      </button>
    );
  };

  const signed = (n: number) => (n >= 0 ? `+${n.toFixed(1)}` : n.toFixed(1));

  const renderSummary = (
    off: DimensionResult,
    proj: DimensionResult,
    weightLabel: string,
    dimSubs: BonusSubmission[]
  ) => {
    const approved = dimSubs.filter((x) => x.status === 'approved').length;
    const pending = dimSubs.filter((x) => x.status === 'pending').length;
    const rejected = dimSubs.filter((x) => x.status === 'rejected').length;
    const baseText = (off: DimensionResult) =>
      off.baseReady ? off.baseScore.toFixed(1) : '待导入';
    const scoreText = (off: DimensionResult) =>
      off.baseReady ? off.cappedScore.toFixed(1) : '待导入';
    const weightedText = (off: DimensionResult) =>
      off.baseReady ? off.weightedScore.toFixed(2) : '—';

    return (
      <div className="px-7 py-4 bg-[#F5F5F7]/40 border-b border-black/[0.04]">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-[11px] text-[#6E6E73]">基础分</div>
            <div
              className={`mt-1 text-lg font-semibold tabular-nums ${
                off.baseReady ? 'text-[#1D1D1F]' : 'text-[#D97706]'
              }`}
            >
              {baseText(off)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#6E6E73]">已通过加减</div>
            <div
              className={`mt-1 text-lg font-semibold tabular-nums ${
                off.bonusRaw > 0
                  ? 'text-[#16A34A]'
                  : off.bonusRaw < 0
                  ? 'text-[#DC2626]'
                  : 'text-[#1D1D1F]'
              }`}
            >
              {signed(off.bonusRaw)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#6E6E73]">本维度得分</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1D1D1F]">
              {scoreText(off)}
              {off.baseReady && (
                <span className="text-[11px] font-normal text-[#86868B]"> /100</span>
              )}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#6E6E73]">折算贡献（{weightLabel}）</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#0071E3]">
              {weightedText(off)}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
          <span>
            申报记录：已通过 {approved} · 待审核 {pending} · 已驳回 {rejected}
          </span>
          {!readOnly && onManage && dimSubs.length > 0 && (
            <button
              type="button"
              onClick={onManage}
              className="text-[#0071E3] font-medium hover:underline cursor-pointer"
            >
              管理明细记录
            </button>
          )}
        </div>
        {off.baseReady && proj.baseReady && proj.cappedScore !== off.cappedScore && (
          <div className="mt-1 text-[11px] text-[#0071E3]">
            含待审预估：本维度 {proj.cappedScore.toFixed(1)} 分 · 折算贡献{' '}
            {proj.weightedScore.toFixed(2)} 分
          </div>
        )}
      </div>
    );
  };

  const renderStandardRules = (dim: 'intellectual' | 'physical' | 'ability') => {
    const meta = DIMENSION_META[dim];
    const off = official[dim];
    const proj = projected[dim];
    const rules = RULE_DEFINITIONS.filter((r) => r.dimension === dim);
    const dimSubs = submissions.filter((s) => s.dimension === dim);

    return (
      <div className="divide-y divide-black/[0.06]">
        <div className="px-7 py-4 bg-[#F5F5F7]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#1D1D1F]">{meta.label}明细</span>
            <span className="text-xs text-[#6E6E73]">· 权重 {meta.weightLabel}</span>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#6E6E73]">
            正式 {off.baseReady ? `${off.cappedScore.toFixed(1)} 分` : '待导入'} · 预估{' '}
            {proj.baseReady ? `${proj.cappedScore.toFixed(1)} 分` : '待导入'}
          </div>
        </div>

        {renderSummary(off, proj, `${meta.weightLabel}`, dimSubs)}

        <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[#1D1D1F]">
              {meta.label}基础成绩（
              {dim === 'ability'
                ? '固定 60 分'
                : off.baseReady
                ? '辅导员已导入'
                : dim === 'intellectual'
                ? '待导入学年学业平均成绩'
                : '待导入体质健康测试成绩'}
              ）
            </div>
            <div className="text-xs text-[#6E6E73]">{meta.description}</div>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <span
              className={`text-sm font-mono font-medium tabular-nums ${
                off.baseReady ? 'text-[#1D1D1F]' : 'text-[#D97706]'
              }`}
            >
              {off.baseReady ? off.baseScore.toFixed(1) : '待导入'}
            </span>
            {dim !== 'ability' && onEditBase && (
              <button
                type="button"
                onClick={onEditBase}
                className="text-xs font-medium text-[#0071E3] hover:underline whitespace-nowrap cursor-pointer"
              >
                核定基分
              </button>
            )}
          </div>
        </div>

        {rules.map((rule, idx) => {
          const officialPts = sumRulePoints([rule.code], ['approved']);
          const projectedPts = sumRulePoints([rule.code], ['approved', 'pending']);
          const itemCount = countRuleItems([rule.code]);

          return (
            <div
              key={rule.code}
              className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F7]/40 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#1D1D1F]">
                  {idx + 1}. {rule.label}
                </div>
                <div className="mt-0.5 text-xs text-[#6E6E73]">
                  {rule.ruleHint}
                  {itemCount > 0 ? (
                    <span className="text-[#1D1D1F]"> · 已申报 {itemCount} 项</span>
                  ) : (
                    ' · 暂未申报。'
                  )}
                </div>
              </div>
              <div className="flex items-center gap-5 shrink-0">
                <div className="text-right">
                  <div className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F]">
                    +{officialPts.toFixed(1)}
                  </div>
                  {projectedPts !== officialPts && (
                    <div className="text-[11px] font-mono tabular-nums text-[#0071E3]">
                      预估 +{projectedPts.toFixed(1)}
                    </div>
                  )}
                </div>
                {declareButton(dim, rule.code)}
              </div>
            </div>
          );
        })}

      </div>
    );
  };

  return (
    <section
      id="dimension-breakdown-section"
      className={`bg-white rounded-3xl border border-black/[0.06] overflow-hidden ${className}`}
    >
      <div className="px-7 py-6 border-b border-black/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {!hideTitle && (
          <div>
            <h2 className="text-lg font-semibold text-[#1D1D1F]">综测得分明细</h2>
          </div>
        )}

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F5F5F7] rounded-xl self-start lg:self-auto">
          {(
            [
              { id: 'all', label: '全部维度' },
              { id: 'moral', label: '德育 (15%)' },
              { id: 'intellectual', label: '智育 (65%)' },
              { id: 'physical', label: '体育 (5%)' },
              { id: 'ability', label: '能力 (15%)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {showMoral && (
        <div className="divide-y divide-black/[0.06]">
          <div className="px-7 py-4 bg-[#F5F5F7]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#1D1D1F]">德育素质明细</span>
              <span className="text-xs text-[#6E6E73]">· 权重 15%</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-[#6E6E73]">
              正式 {officialMb.cappedTotal.toFixed(1)} 分 · 预估 {mb.cappedTotal.toFixed(1)} 分
            </div>
          </div>

          {renderSummary(official.moral, projected.moral, '15%', submissions.filter((x) => x.dimension === 'moral'))}

          <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-[#1D1D1F]">基本分（全体学生基准）</div>
              <div className="text-xs text-[#6E6E73]">
                每位学生基本分 60 分，在此基础上按第 1–4 款及加减分标准累计
              </div>
            </div>
            <span className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F] shrink-0">
              60.0
            </span>
          </div>

          <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F7]/40 transition-colors">
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#1D1D1F]">
                1. 文明寝室评比（不累计，取最高项）
              </div>
              <div className="mt-0.5 text-xs text-[#6E6E73]">
                二级学院成员 +2 / 寝室长 +3；校级成员 +3 / 寝室长 +5。
                {mb.dormActiveTitle ? (
                  <span className="text-[#1D1D1F]"> 当前最高生效：{mb.dormActiveTitle}</span>
                ) : (
                  ' 暂未申报。'
                )}
                {mb.dormDeduplicatedCount > 0 && (
                  <span className="text-[#0071E3]">
                    {' '}
                    · 已自动过滤 {mb.dormDeduplicatedCount} 项较低重复申报
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right">
                <div className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F]">
                  +{officialMb.dormEffective.toFixed(1)}
                </div>
                {mb.dormEffective !== officialMb.dormEffective && (
                  <div className="text-[11px] font-mono tabular-nums text-[#0071E3]">
                    预估 +{mb.dormEffective.toFixed(1)}
                  </div>
                )}
              </div>
              {declareButton('moral', 'moral_dorm_uni_leader')}
            </div>
          </div>

          <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F7]/40 transition-colors">
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#1D1D1F]">
                2. 通报表扬奖励（不累计，取最高项）
              </div>
              <div className="mt-0.5 text-xs text-[#6E6E73]">
                二级学院通报表扬 +3；学校通报表扬 +5。
                {mb.commendActiveTitle ? (
                  <span className="text-[#1D1D1F]"> 当前最高生效：{mb.commendActiveTitle}</span>
                ) : (
                  ' 暂未申报。'
                )}
                {mb.commendDeduplicatedCount > 0 && (
                  <span className="text-[#0071E3]">
                    {' '}
                    · 已自动过滤 {mb.commendDeduplicatedCount} 项较低重复申报
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right">
                <div className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F]">
                  +{officialMb.commendEffective.toFixed(1)}
                </div>
                {mb.commendEffective !== officialMb.commendEffective && (
                  <div className="text-[11px] font-mono tabular-nums text-[#0071E3]">
                    预估 +{mb.commendEffective.toFixed(1)}
                  </div>
                )}
              </div>
              {declareButton('moral', 'moral_commend_uni')}
            </div>
          </div>

          <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F7]/40 transition-colors">
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#1D1D1F]">
                3. “三下乡”、“四进社区”等社会实践活动
              </div>
              <div className="mt-0.5 text-xs text-[#6E6E73]">
                团组织确认 +5；省级一二三等奖另加 10 / 7 / 4，校级另加 3 / 2 / 1（同一学年同一奖项取最高）。
                {mb.practiceDeduplicatedCount > 0 && (
                  <span className="text-[#0071E3]"> · 同学年已自动合并取最高奖项</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right">
                <div className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F]">
                  +{(officialMb.practiceBaseEffective + officialMb.practiceAwardEffective).toFixed(1)}
                </div>
                {mb.practiceBaseEffective + mb.practiceAwardEffective !==
                  officialMb.practiceBaseEffective + officialMb.practiceAwardEffective && (
                  <div className="text-[11px] font-mono tabular-nums text-[#0071E3]">
                    预估 +{(mb.practiceBaseEffective + mb.practiceAwardEffective).toFixed(1)}
                  </div>
                )}
              </div>
              {declareButton('moral', 'moral_practice_base')}
            </div>
          </div>

          <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F7]/40 transition-colors">
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#1D1D1F]">
                4. 校外青年志愿者（义工）活动
              </div>
              <div className="mt-0.5 text-xs text-[#6E6E73]">
                团组织确认每次 +2（常规上限 6 分），突出表彰额外 +10，本款合计上限 20 分。
                <span className="text-[#1D1D1F] font-mono tabular-nums">
                  {' '}
                  预估进度：常规 {mb.volunteerRegularEffective}/6 分 · 合计{' '}
                  {mb.volunteerTotalEffective}/20 分
                </span>
              </div>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right">
                <div className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F]">
                  +{officialMb.volunteerTotalEffective.toFixed(1)}
                </div>
                {mb.volunteerTotalEffective !== officialMb.volunteerTotalEffective && (
                  <div className="text-[11px] font-mono tabular-nums text-[#0071E3]">
                    预估 +{mb.volunteerTotalEffective.toFixed(1)}
                  </div>
                )}
              </div>
              {declareButton('moral', 'moral_volunteer_activity')}
            </div>
          </div>

          <div className="px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F7]/40 transition-colors">
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#1D1D1F]">
                5. 其他德育加减分项（思想表现、劳育、违纪扣分等）
              </div>
              <div className="mt-0.5 text-xs text-[#6E6E73]">
                对应思想政治、劳育与遵纪守法表现，支持其他认定加分或违纪扣分。
              </div>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right">
                <div className="text-sm font-mono font-medium tabular-nums text-[#1D1D1F]">
                  {officialMb.otherAdjustmentEffective >= 0
                    ? `+${officialMb.otherAdjustmentEffective.toFixed(1)}`
                    : officialMb.otherAdjustmentEffective.toFixed(1)}
                </div>
                {mb.otherAdjustmentEffective !== officialMb.otherAdjustmentEffective && (
                  <div className="text-[11px] font-mono tabular-nums text-[#0071E3]">
                    预估{' '}
                    {mb.otherAdjustmentEffective >= 0
                      ? `+${mb.otherAdjustmentEffective.toFixed(1)}`
                      : mb.otherAdjustmentEffective.toFixed(1)}
                  </div>
                )}
              </div>
              {declareButton('moral', 'moral_other_bonus')}
            </div>
          </div>
        </div>
      )}

      {showIntellectual && (
        <div className={showMoral ? 'border-t border-black/[0.06]' : ''}>
          {renderStandardRules('intellectual')}
        </div>
      )}

      {showPhysical && (
        <div className={showMoral || showIntellectual ? 'border-t border-black/[0.06]' : ''}>
          {renderStandardRules('physical')}
        </div>
      )}

      {showAbility && (
        <div
          className={
            showMoral || showIntellectual || showPhysical ? 'border-t border-black/[0.06]' : ''
          }
        >
          {renderStandardRules('ability')}
        </div>
      )}
    </section>
  );
}