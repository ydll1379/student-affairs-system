import { ArrowRight } from 'lucide-react';
import { RULE_DEFINITIONS } from '../lib/rulesEngine';
import type { EvaluationDimension } from '../types/evaluation';

interface RulesReferenceViewProps {
  onQuickDeclare?: (dimension: EvaluationDimension, ruleCode?: string) => void;
}

function DeclareAction({
  onDeclare,
  dimension,
  ruleCode,
  children,
}: {
  onDeclare?: (dimension: EvaluationDimension, ruleCode?: string) => void;
  dimension: EvaluationDimension;
  ruleCode: string;
  children: string;
}) {
  if (!onDeclare) return null;
  return (
    <button
      type="button"
      onClick={() => onDeclare(dimension, ruleCode)}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071E3] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
    >
      <span>{children}</span>
      <ArrowRight className="w-3.5 h-3.5" />
    </button>
  );
}

const EXTRA_SECTIONS: {
  dimension: EvaluationDimension;
  eyebrow: string;
  intro1: string;
  intro2: string;
}[] = [
  {
    dimension: 'intellectual',
    eyebrow: '智育素质（65%）',
    intro1: '（一）主要从课程学业成绩、学科竞赛、科研成果与专业证书等方面进行测评。',
    intro2:
      '（二）智育基础分取学年学业平均成绩，由辅导员统一导入；拓展加分按下列标准累计，本维度单项上限 100 分，按 65% 折算计入总分。',
  },
  {
    dimension: 'physical',
    eyebrow: '体育素质（5%）',
    intro1: '（一）主要从体育课程成绩、体质健康测试与体育竞赛表现等方面进行测评。',
    intro2:
      '（二）体育基础分取《国家学生体质健康标准》测试成绩，由辅导员统一导入；加分按下列标准累计，本维度单项上限 100 分，按 5% 折算计入总分。',
  },
  {
    dimension: 'ability',
    eyebrow: '能力素质（15%）',
    intro1: '（一）主要从社会工作、学生干部履职、创新创业与文体特长等方面进行测评。',
    intro2:
      '（二）能力基础分固定 60 分，加分按下列标准累计；本维度单项上限 100 分，按 15% 折算计入总分。',
  },
];

export function RulesReferenceView({ onQuickDeclare }: RulesReferenceViewProps) {
  return (
    <div className="max-w-[1000px] mx-auto px-6 py-8 sm:py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
          综测细则
        </h1>
      </div>

      {/* Score formula */}
      <section className="bg-white rounded-3xl border border-black/[0.06] p-7 sm:p-8 space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">
            综合素质测评总成绩计算公式
          </h2>
          <p className="mt-2 text-sm text-[#1D1D1F] leading-relaxed">
            综合素质测评总成绩 = 德育素质成绩 × 15% + 智育素质成绩 × 65% + 体育素质成绩 × 5% + 能力素质成绩 × 15%。每部分成绩上限为 100 分，超过 100 分按 100 分计算。
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-black/[0.06]">
          <div className="bg-[#F5F5F7] rounded-2xl p-4">
            <div className="text-xs text-[#6E6E73]">德育素质</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#1D1D1F]">15%</div>
            <div className="mt-1 text-[11px] text-[#6E6E73]">基本分 60 · 上限 100</div>
          </div>
          <div className="bg-[#F5F5F7] rounded-2xl p-4">
            <div className="text-xs text-[#6E6E73]">智育素质</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#1D1D1F]">65%</div>
            <div className="mt-1 text-[11px] text-[#6E6E73]">学业平均分 + 竞赛科研</div>
          </div>
          <div className="bg-[#F5F5F7] rounded-2xl p-4">
            <div className="text-xs text-[#6E6E73]">体育素质</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#1D1D1F]">5%</div>
            <div className="mt-1 text-[11px] text-[#6E6E73]">体测成绩 + 赛事达标</div>
          </div>
          <div className="bg-[#F5F5F7] rounded-2xl p-4">
            <div className="text-xs text-[#6E6E73]">能力素质</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[#1D1D1F]">15%</div>
            <div className="mt-1 text-[11px] text-[#6E6E73]">固定 60 + 创新特长</div>
          </div>
        </div>
      </section>

      {/* Article 8 */}
      <section className="bg-white rounded-3xl border border-black/[0.06] overflow-hidden">
        <div className="p-7 sm:p-8 border-b border-black/[0.06]">
          <div className="text-xs font-medium text-[#0071E3]">德育素质（15%）</div>
          <h2 className="mt-1 text-xl font-semibold text-[#1D1D1F]">
            测评内容与加减分标准
          </h2>
          <p className="mt-2 text-sm text-[#1D1D1F] leading-relaxed">
            （一）主要从思想政治表现、社会公德意识、集体观念意识、社会实践与劳育情况、遵纪守法情况、诚实守信情况等方面进行测评。
          </p>
          <p className="mt-2 text-sm text-[#1D1D1F] leading-relaxed">
            （二）每位学生基本分 60 分，按照下列标准加分或减分，以累计结果作为学生德育素质测评成绩。
          </p>
        </div>

        <div className="divide-y divide-black/[0.06]">
          <div className="p-7 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-sm font-semibold text-[#1D1D1F]">
                1. 文明寝室加分（不累计）
              </div>
              <p className="text-sm text-[#6E6E73] leading-relaxed">
                所在寝室被评为二级学院文明寝室，成员每人加 2 分，寝室长加 3 分；被评为校级文明寝室，成员每人加 3 分，寝室长加 5 分，不累计。
              </p>
            </div>
            <DeclareAction onDeclare={onQuickDeclare} dimension="moral" ruleCode="moral_dorm_uni_leader">去申报此项</DeclareAction>
          </div>

          <div className="p-7 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-sm font-semibold text-[#1D1D1F]">
                2. 通报表扬加分（不累计）
              </div>
              <p className="text-sm text-[#6E6E73] leading-relaxed">
                受二级学院通报表扬加 3 分，受学校通报表扬加 5 分，不累计。
              </p>
            </div>
            <DeclareAction onDeclare={onQuickDeclare} dimension="moral" ruleCode="moral_commend_uni">去申报此项</DeclareAction>
          </div>

          <div className="p-7 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-sm font-semibold text-[#1D1D1F]">
                3. 社会实践活动与获奖加分
              </div>
              <p className="text-sm text-[#6E6E73] leading-relaxed">
                参加“三下乡”、“四进社区”等社会实践活动并得到团组织确认加 5 分。获省级一、二、三等奖者分别另加 10 分、7 分、4 分，获校级一、二、三等奖者分别另加 3 分、2 分、1 分，同一学年同一奖项加分以最高分计，不累计。
              </p>
            </div>
            <DeclareAction onDeclare={onQuickDeclare} dimension="moral" ruleCode="moral_practice_base">去申报此项</DeclareAction>
          </div>

          <div className="p-7 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-sm font-semibold text-[#1D1D1F]">
                4. 校外青年志愿者（义工）活动
              </div>
              <p className="text-sm text-[#6E6E73] leading-relaxed">
                参加校外青年志愿者（义工）活动并得到团组织确认，每次加 2 分，累计不超过 6 分；表现特别突出经二级学院、团委或学生工作部表彰的额外加 10 分，累计不超过 20 分。
              </p>
            </div>
            <DeclareAction onDeclare={onQuickDeclare} dimension="moral" ruleCode="moral_volunteer_activity">去申报此项</DeclareAction>
          </div>

          <div className="p-7 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-sm font-semibold text-[#1D1D1F]">
                5. 其他德育加减分项
              </div>
              <p className="text-sm text-[#6E6E73] leading-relaxed">
                依据思想政治、劳育与遵纪守法要求，支持其他经认定加分或违纪扣分记录。
              </p>
            </div>
            <DeclareAction onDeclare={onQuickDeclare} dimension="moral" ruleCode="moral_other_bonus">去申报此项</DeclareAction>
          </div>
        </div>
      </section>

      {EXTRA_SECTIONS.map((sec) => (
        <section
          key={sec.dimension}
          className="bg-white rounded-3xl border border-black/[0.06] overflow-hidden"
        >
          <div className="p-7 sm:p-8 border-b border-black/[0.06]">
            <div className="text-xs font-medium text-[#0071E3]">{sec.eyebrow}</div>
            <h2 className="mt-1 text-xl font-semibold text-[#1D1D1F]">
              测评内容与加减分标准
            </h2>
            <p className="mt-2 text-sm text-[#1D1D1F] leading-relaxed">{sec.intro1}</p>
            <p className="mt-2 text-sm text-[#1D1D1F] leading-relaxed">{sec.intro2}</p>
          </div>

          <div className="divide-y divide-black/[0.06]">
            {RULE_DEFINITIONS.filter((rule) => rule.dimension === sec.dimension).map(
              (rule, idx) => (
                <div
                  key={rule.code}
                  className="p-7 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-sm font-semibold text-[#1D1D1F]">
                      {idx + 1}. {rule.label}
                    </div>
                    <p className="text-sm text-[#6E6E73] leading-relaxed">
                      {rule.ruleHint}（可加 {rule.minPoints}–{rule.maxPoints} 分）
                    </p>
                  </div>
                  <DeclareAction
                    onDeclare={onQuickDeclare}
                    dimension={sec.dimension}
                    ruleCode={rule.code}
                  >
                    去申报此项
                  </DeclareAction>
                </div>
              )
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
