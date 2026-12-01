import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Clock, Plus, XCircle } from 'lucide-react';
import { DIMENSION_META } from '../lib/rulesEngine';
import { formatShortDateTime } from '../lib/dateFormat';
import { ScoreBreakdown, type BreakdownFilter } from './ScoreBreakdown';
import type {
  BonusSubmission,
  DualEvaluationResult,
  EvaluationDimension,
  StudentProfile,
} from '../types/evaluation';

interface ScoreDashboardProps {
  profile: StudentProfile;
  submissions: BonusSubmission[];
  evaluation: DualEvaluationResult;
  userEmail: string;
  isCounselor: boolean;
  onEditProfile: () => void;
  onSignOut: () => void;
  onOpenSubmit: (dimension?: EvaluationDimension, ruleCode?: string) => void;
  onGoToSubmissions: () => void;
  onGoToCounselor: () => void;
}

export function ScoreDashboard({
  profile,
  submissions,
  evaluation,
  userEmail,
  isCounselor,
  onEditProfile,
  onSignOut,
  onOpenSubmit,
  onGoToSubmissions,
  onGoToCounselor,
}: ScoreDashboardProps) {
  const [activeBreakdown, setActiveBreakdown] = useState<BreakdownFilter>('all');

  const { official, projected, pendingDelta, pendingCount, approvedCount, rejectedCount } = evaluation;
  const scoreReady = official.isComplete;

  const dimensions: EvaluationDimension[] = [
    'moral',
    'intellectual',
    'physical',
    'ability',
  ];

  const handleCardSelect = (dim: EvaluationDimension) => {
    setActiveBreakdown(dim);
    const el = document.getElementById('dimension-breakdown-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8 sm:py-10 space-y-8">
      {/* Workspace Identity Strip (unboxed metadata + clean text actions) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
            {profile.name} 的综合素质测评
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#6E6E73] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono tabular-nums">学号 {profile.studentId}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.majorClass}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.dormitory}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.academicYear} 学年</span>
            {userEmail && (
              <>
                <span aria-hidden="true">·</span>
                <span>{userEmail}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          {isCounselor && (
            <button
              type="button"
              onClick={onGoToCounselor}
              className="text-[#0071E3] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              进入辅导员审核台
            </button>
          )}
          <button
            type="button"
            onClick={onEditProfile}
            className="text-[#1D1D1F] hover:text-[#0071E3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            编辑档案资料
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="text-[#6E6E73] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            退出登录
          </button>
        </div>
      </div>

      {/* Focal Anchor Hero Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Main Score Card */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-black/[0.06] p-7 sm:p-8 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div>
              <div className="text-xs font-medium text-[#6E6E73]">
                {scoreReady ? '已确认正式总成绩' : '正式总成绩'}
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span
                  className={`font-semibold tracking-tight tabular-nums text-[#1D1D1F] ${
                    scoreReady ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'
                  }`}
                >
                  {scoreReady ? official.totalScore.toFixed(2) : '待核算'}
                </span>
                <span className="text-sm text-[#6E6E73]">/ 100 分</span>
              </div>
              <p className="mt-2 text-xs text-[#6E6E73]">
                {scoreReady
                  ? profile.baseScoresVerified
                    ? '智育、体育基础分已由辅导员导入'
                    : '智育、体育基础分已导入'
                  : '智育学业平均成绩、体育体测成绩由辅导员导入后自动核算总分'}
              </p>
            </div>

            <div className="sm:text-right bg-[#F5F5F7] rounded-2xl px-5 py-4 shrink-0">
              <div className="text-xs text-[#6E6E73]">含待审材料实时预估</div>
              <div className="mt-1 flex sm:justify-end items-baseline gap-2">
                {scoreReady ? (
                  <>
                    <span className="text-2xl font-semibold tabular-nums text-[#0071E3]">
                      {projected.totalScore.toFixed(2)}
                    </span>
                    {pendingDelta !== 0 && (
                      <span className="text-xs font-mono font-medium tabular-nums text-[#16A34A]">
                        {pendingDelta > 0 ? `+${pendingDelta.toFixed(2)}` : pendingDelta.toFixed(2)}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-base font-semibold text-[#0071E3]">待核算</span>
                )}
              </div>
              <div className="mt-1 text-xs text-[#6E6E73]">
                {scoreReady
                  ? pendingCount > 0
                    ? `${pendingCount} 项材料待辅导员审核`
                    : '暂无待审核材料'
                  : pendingCount > 0
                  ? `${pendingCount} 项待审 · 等待基分导入`
                  : '等待基分导入'}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E6E73]">
            <span className="font-mono tabular-nums">
              总分 = 德育 {official.moral.cappedScore.toFixed(1)}×15% + 智育{' '}
              {official.intellectual.baseReady
                ? `${official.intellectual.cappedScore.toFixed(1)}×65%`
                : '待导入×65%'}{' '}
              + 体育{' '}
              {official.physical.baseReady
                ? `${official.physical.cappedScore.toFixed(1)}×5%`
                : '待导入×5%'}{' '}
              + 能力 {official.ability.cappedScore.toFixed(1)}×15%
            </span>
            <span>
              {scoreReady ? '单科上限 100 分 · 超出按 100 分计' : '基础分导入后自动核算'}
            </span>
          </div>
        </div>

        {/* Submission Status Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-black/[0.06] p-7 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#6E6E73]">材料申报与审核状态</div>
            <div className="mt-5 space-y-3.5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-[#1D1D1F]">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  <span>已通过生效</span>
                </span>
                <span className="font-mono font-medium tabular-nums text-[#1D1D1F]">
                  {approvedCount} 项
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-[#1D1D1F]">
                  <Clock className="w-4 h-4 text-[#D97706]" />
                  <span>待辅导员审核</span>
                </span>
                <span className="font-mono font-medium tabular-nums text-[#1D1D1F]">
                  {pendingCount} 项
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-[#1D1D1F]">
                  <XCircle className="w-4 h-4 text-[#DC2626]" />
                  <span>已驳回退回</span>
                </span>
                <span className="font-mono font-medium tabular-nums text-[#1D1D1F]">
                  {rejectedCount} 项
                </span>
              </div>
            </div>

            {submissions.length > 0 && (
              <div className="mt-5 pt-4 border-t border-black/[0.06] space-y-2.5">
                <div className="text-[11px] font-medium text-[#86868B]">近期动态</div>
                {submissions.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate text-[#1D1D1F]">{item.title}</span>
                    <span className="shrink-0 font-mono tabular-nums text-[#6E6E73]">
                      {formatShortDateTime(item.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-black/[0.06] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onGoToSubmissions}
              className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>完整时间线</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenSubmit('moral')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1D1F] text-white text-xs font-medium hover:bg-black/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>提交新材料</span>
            </button>
          </div>
        </div>
      </div>

      {/* Four Dimension Bento Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {dimensions.map((dim) => {
          const meta = DIMENSION_META[dim];
          const off = official[dim];
          const proj = projected[dim];
          const diff =
            off.baseReady && proj.baseReady
              ? Math.round((proj.cappedScore - off.cappedScore) * 100) / 100
              : 0;
          const isCapped = off.baseReady && proj.rawTotal > 100;

          return (
            <div
              key={dim}
              className="bg-white rounded-3xl border border-black/[0.06] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleCardSelect(dim)}
                    className="text-lg font-semibold tracking-tight text-[#1D1D1F] hover:text-[#0071E3] transition-colors cursor-pointer"
                  >
                    {meta.label}
                  </button>
                  <span className="text-xs text-[#6E6E73] font-mono tabular-nums shrink-0">
                    权重 {meta.weightLabel}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline gap-2">
                  {off.baseReady ? (
                    <span className="text-3xl font-semibold tabular-nums tracking-tight text-[#1D1D1F]">
                      {off.cappedScore.toFixed(1)}
                    </span>
                  ) : (
                    <span className="text-2xl font-semibold tracking-tight text-[#D97706]">
                      待导入
                    </span>
                  )}
                  {off.baseReady && diff !== 0 && (
                    <span className="text-xs font-mono font-medium tabular-nums text-[#0071E3]">
                      预估 {proj.cappedScore.toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="mt-2 text-xs text-[#6E6E73] space-y-1">
                  <div className="flex items-center justify-between">
                    <span>{dim === 'moral' ? '基本分' : '基础分'}</span>
                    <span className="font-mono tabular-nums text-[#1D1D1F]">
                      {off.baseReady ? off.baseScore.toFixed(1) : '待导入'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>已通过加减</span>
                    <span className="font-mono tabular-nums text-[#1D1D1F]">
                      {off.bonusRaw >= 0 ? `+${off.bonusRaw.toFixed(1)}` : off.bonusRaw.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>折算贡献分</span>
                    <span className="font-mono tabular-nums text-[#1D1D1F]">
                      {off.baseReady ? off.weightedScore.toFixed(2) : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-black/[0.06] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCardSelect(dim)}
                  className="text-[11px] text-[#86868B] hover:text-[#1D1D1F] transition-colors cursor-pointer"
                >
                  {!off.baseReady
                    ? '基础分待辅导员导入'
                    : isCapped
                    ? '已达 100 分上限'
                    : `共 ${proj.itemCount} 条申报 · 看明细`}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSubmit(dim)}
                  className="text-xs font-medium text-[#0071E3] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  申报加分
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ScoreBreakdown
        profile={profile}
        submissions={submissions}
        evaluation={evaluation}
        filter={activeBreakdown}
        onFilterChange={setActiveBreakdown}
        onDeclare={onOpenSubmit}
        onManage={onGoToSubmissions}
      />
    </div>
  );
}
