import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  formatDayMonth,
  formatMonthHeading,
  formatShortDateTime,
  formatTimeOnly,
} from '../lib/dateFormat';
import { api } from '../lib/api';
import { DIMENSION_META } from '../lib/rulesEngine';
import type {
  BonusSubmission,
  EvaluationDimension,
  SubmissionStatus,
} from '../types/evaluation';
import { ProofLightbox } from './ProofLightbox';

interface SubmissionsListProps {
  submissions: BonusSubmission[];
  loading: boolean;
  onOpenNew: () => void;
  onEditSubmission: (submission: BonusSubmission) => void;
  onNotify: (msg: string) => void;
  onChanged: () => void;
}

type ViewMode = 'timeline' | 'list';

export function SubmissionsList({
  submissions,
  loading,
  onOpenNew,
  onEditSubmission,
  onNotify,
  onChanged,
}: SubmissionsListProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>('all');
  const [dimFilter, setDimFilter] = useState<'all' | EvaluationDimension>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<{
    url: string;
    fileName: string;
    title: string;
  } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (dimFilter !== 'all' && item.dimension !== dimFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.ruleLabel.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dimFilter, searchQuery, statusFilter, submissions]);

  const monthGroups = useMemo(() => {
    const groups: { month: string; items: BonusSubmission[] }[] = [];
    const indexByMonth = new Map<string, number>();

    for (const item of filtered) {
      const month = formatMonthHeading(item.createdAt);
      const existingIdx = indexByMonth.get(month);
      if (existingIdx === undefined) {
        indexByMonth.set(month, groups.length);
        groups.push({ month, items: [item] });
      } else {
        groups[existingIdx].items.push(item);
      }
    }
    return groups;
  }, [filtered]);

  const stats = useMemo(() => {
    const approved = submissions.filter((s) => s.status === 'approved').length;
    const pending = submissions.filter((s) => s.status === 'pending').length;
    const rejected = submissions.filter((s) => s.status === 'rejected').length;
    return { total: submissions.length, approved, pending, rejected };
  }, [submissions]);

  const openProof = async (item: BonusSubmission) => {
    try {
      if (item.proofImageData) {
        setPreviewItem({
          url: item.proofImageData,
          fileName: item.proofFileName,
          title: item.title,
        });
        return;
      }
      const res = await api.getProof(item.id);
      setPreviewItem({ url: res.url, fileName: res.fileName, title: item.title });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '凭证加载失败');
    }
  };

  const handleWithdraw = async (item: BonusSubmission) => {
    setDeletingId(item.id);
    try {
      await api.deleteSubmission(item.id);
      onNotify(`已撤回申报「${item.title}」`);
      onChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '撤回失败，请重试。');
    } finally {
      setDeletingId(null);
    }
  };

  const renderStatus = (status: SubmissionStatus) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>已通过生效</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5" />
          <span>已驳回</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D97706] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5" />
        <span>待审核</span>
      </span>
    );
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
            材料申报与审核时间线
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#6E6E73] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="tabular-nums">共 {stats.total} 份材料</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">已通过 {stats.approved}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">待审核 {stats.pending}</span>
            {stats.rejected > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">已驳回 {stats.rejected}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>待审核状态可随时修改凭证或撤回</span>
          </p>
        </div>

        {submissions.length > 0 && (
          <button
            type="button"
            onClick={onOpenNew}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>提交新材料</span>
          </button>
        )}
      </div>

      {/* Unified Filter & View Mode Toolbar */}
      <div className="bg-white rounded-2xl border border-black/[0.06] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F5F5F7] rounded-xl">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'pending', label: '待审核' },
                { id: 'approved', label: '已通过' },
                { id: 'rejected', label: '已驳回' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#1D1D1F] shadow-xs'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={dimFilter}
            onChange={(e) => setDimFilter(e.target.value as 'all' | EvaluationDimension)}
            aria-label="按维度筛选"
            className="select-clean cursor-pointer pl-3.5 py-1.5 rounded-xl bg-[#F5F5F7] border border-transparent text-xs font-medium text-[#1D1D1F] outline-none focus:border-[#0071E3] transition-colors"
          >
            <option value="all">全部维度</option>
            <option value="moral">德育素质 (15%)</option>
            <option value="intellectual">智育素质 (65%)</option>
            <option value="physical">体育素质 (5%)</option>
            <option value="ability">能力素质 (15%)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-60">
            <Search className="w-3.5 h-3.5 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索项目名称或条款..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs text-[#1D1D1F] placeholder:text-[#86868B] outline-none focus:ring-1 focus:ring-[#0071E3]"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-[#F5F5F7] rounded-xl shrink-0"
            role="group"
            aria-label="视图切换"
          >
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'timeline'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>时间线</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>列表</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white rounded-3xl border border-black/[0.06]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-black/[0.06] px-6 py-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F5F7] mx-auto flex items-center justify-center text-[#6E6E73]">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="mt-4 text-base font-medium text-[#1D1D1F]">
            {submissions.length === 0 ? '尚未提交任何加分材料' : '没有符合筛选条件的记录'}
          </h3>
          <p className="mt-1.5 text-xs text-[#6E6E73]">
            {submissions.length === 0
              ? '上传文明寝室、社会实践或志愿服务证明，即可实时预估得分。'
              : '请尝试切换状态筛选或清空搜索关键词。'}
          </p>
          {submissions.length === 0 && (
            <button
              type="button"
              onClick={onOpenNew}
              className="mt-5 inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>提交第一条加分材料</span>
            </button>
          )}
        </div>
      ) : viewMode === 'timeline' ? (
        <div className="space-y-10">
          {monthGroups.map((group) => (
            <section key={group.month} className="space-y-4">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="text-sm font-semibold text-[#1D1D1F] tracking-tight">
                  {group.month}
                </h2>
                <span className="text-xs text-[#6E6E73] tabular-nums">
                  {group.items.length} 项记录
                </span>
              </div>

              <div className="space-y-4">
                {group.items.map((item, idx) => {
                  const isLast = idx === group.items.length - 1;
                  const nodeColor =
                    item.status === 'approved'
                      ? 'bg-[#16A34A]'
                      : item.status === 'rejected'
                      ? 'bg-[#DC2626]'
                      : 'bg-[#D97706]';

                  return (
                    <div key={item.id} className="flex items-stretch gap-4 sm:gap-6">
                      <div className="w-16 sm:w-24 shrink-0 flex flex-col items-end pt-6">
                        <div className="text-xs font-medium text-[#1D1D1F] tabular-nums">
                          {formatDayMonth(item.createdAt)}
                        </div>
                        <div className="text-[11px] font-mono text-[#86868B] tabular-nums">
                          {formatTimeOnly(item.createdAt)}
                        </div>
                      </div>

                      <div className="flex flex-col items-center shrink-0">
                        <div className="pt-7">
                          <div
                            className={`w-2.5 h-2.5 rounded-full ring-4 ring-[#F5F5F7] ${nodeColor}`}
                          />
                        </div>
                        {!isLast && <div className="w-px flex-1 bg-black/[0.08] mt-1.5" />}
                      </div>

                      <div className="flex-1 min-w-0 bg-white rounded-3xl border border-black/[0.06] p-5 sm:p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-[#6E6E73] flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                            <span className="font-medium text-[#1D1D1F]">
                              {DIMENSION_META[item.dimension].label}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.ruleLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.academicYear} 学年</span>
                          </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <span className="text-sm font-mono font-semibold tabular-nums text-[#1D1D1F]">
                              {item.points > 0 ? `+${item.points}` : item.points} 分
                            </span>
                            {renderStatus(item.status)}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <h3 className="text-base font-semibold text-[#1D1D1F] leading-snug">
                              {item.title}
                            </h3>
                            {item.description && (
                              <p className="text-xs text-[#6E6E73] leading-relaxed">
                                {item.description}
                              </p>
                            )}
                            {item.reviewComment && (
                              <p className="text-xs text-[#1D1D1F] bg-[#F5F5F7] rounded-xl px-3 py-2 mt-2">
                                <span className="text-[#6E6E73]">辅导员批注：</span>
                                {item.reviewComment}
                              </p>
                            )}
                          </div>

                          {item.proofImageData ? (
                            <button
                              type="button"
                              onClick={() => void openProof(item)}
                              className="group relative w-full sm:w-32 h-24 rounded-2xl overflow-hidden bg-[#F5F5F7] shrink-0 cursor-pointer"
                              title="点击放大预览凭证"
                            >
                              <img
                                src={item.proofImageData}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 apple-ease"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-[11px] font-medium text-[#1D1D1F]">
                                  <Eye className="w-3 h-3" />
                                  <span>预览</span>
                                </span>
                              </div>
                            </button>
                          ) : item.hasProof ? (
                            <button
                              type="button"
                              onClick={() => void openProof(item)}
                              className="w-full sm:w-32 h-24 rounded-2xl bg-[#F5F5F7] flex flex-col items-center justify-center gap-1 text-[11px] text-[#6E6E73] shrink-0 hover:bg-black/[0.04] transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4 text-[#0071E3]" />
                              <span>查看凭证</span>
                            </button>
                          ) : (
                            <div className="w-full sm:w-32 h-20 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[11px] text-[#86868B] shrink-0">
                              无图片凭证
                            </div>
                          )}
                        </div>

                        <div className="pt-3.5 border-t border-black/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-[#6E6E73]">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[#1D1D1F] font-medium">
                              已提交{' '}
                              <span className="font-mono tabular-nums text-[#6E6E73] font-normal">
                                ({formatShortDateTime(item.createdAt)})
                              </span>
                            </span>
                            <span aria-hidden="true">→</span>
                            <span
                              className={
                                item.status === 'pending'
                                  ? 'text-[#D97706] font-medium'
                                  : 'text-[#1D1D1F]'
                              }
                            >
                              {item.status === 'pending' ? '辅导员审核中' : '辅导员已审阅'}
                            </span>
                            <span aria-hidden="true">→</span>
                            {item.status === 'approved' && (
                              <span className="text-[#16A34A] font-medium">
                                已计入正式得分{' '}
                                <span className="font-mono tabular-nums font-normal">
                                  ({formatShortDateTime(item.updatedAt)})
                                </span>
                              </span>
                            )}
                            {item.status === 'rejected' && (
                              <span className="text-[#DC2626] font-medium">
                                已驳回退回{' '}
                                <span className="font-mono tabular-nums font-normal">
                                  ({formatShortDateTime(item.updatedAt)})
                                </span>
                              </span>
                            )}
                            {item.status === 'pending' && <span>待确认生效</span>}
                          </div>

                          {item.status === 'pending' && (
                            <div className="flex items-center gap-3 shrink-0">
                              <button
                                type="button"
                                onClick={() => onEditSubmission(item)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>编辑</span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => void handleWithdraw(item)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>撤回</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-black/[0.06] overflow-hidden divide-y divide-black/[0.06]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="px-6 sm:px-7 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F5F5F7]/40 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                {item.proofImageData ? (
                  <button
                    type="button"
                    onClick={() => void openProof(item)}
                    className="w-11 h-11 rounded-xl overflow-hidden bg-[#F5F5F7] shrink-0 cursor-zoom-in"
                    title="预览凭证"
                  >
                    <img
                      src={item.proofImageData}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[#F5F5F7] flex items-center justify-center text-[#86868B] shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[#6E6E73] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>{DIMENSION_META[item.dimension].label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.ruleLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatShortDateTime(item.createdAt)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-[#1D1D1F] truncate">
                    {item.title}
                  </div>
                  {item.reviewComment && (
                    <div className="mt-1 text-xs text-[#6E6E73] truncate">
                      审核批注：<span className="text-[#1D1D1F]">{item.reviewComment}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 shrink-0">
                <span className="text-sm font-mono font-semibold tabular-nums text-[#1D1D1F]">
                  {item.points > 0 ? `+${item.points}` : item.points} 分
                </span>

                {renderStatus(item.status)}

                <div className="flex items-center gap-2">
                  {(item.hasProof || item.proofImageData) && (
                    <button
                      type="button"
                      onClick={() => void openProof(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F5F7] text-xs font-medium text-[#1D1D1F] hover:bg-black/[0.08] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>查看凭证</span>
                    </button>
                  )}

                  {item.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditSubmission(item)}
                        className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
                        title="编辑材料"
                        aria-label="编辑材料"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleWithdraw(item)}
                        className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors cursor-pointer disabled:opacity-50"
                        title="撤回申报"
                        aria-label="撤回申报"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewItem && (
        <ProofLightbox
          imageData={previewItem.url}
          fileName={previewItem.fileName}
          title={previewItem.title}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </div>
  );
}