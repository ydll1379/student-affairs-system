import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  Pencil,
  Search,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { findColumn, parseCsv, toCsv } from '../lib/csv';
import { calculateEvaluation, DIMENSION_META } from '../lib/rulesEngine';
import type {
  BonusSubmission,
  CounselorAdmin,
  StudentProfile,
  SubmissionStatus,
} from '../types/evaluation';
import { ProofLightbox } from './ProofLightbox';
import { ScoreBreakdown, type BreakdownFilter } from './ScoreBreakdown';

interface CounselorWorkbenchProps {
  reviewer: { username: string; name: string; role: 'admin' | 'counselor' };
  students: StudentProfile[];
  allSubmissions: BonusSubmission[];
  counselors: CounselorAdmin[];
  allClasses: string[];
  onNotify: (msg: string) => void;
  onRefresh: () => void;
}

type WorkbenchTab = 'queue' | 'roster' | 'admins';

const PAGE_SIZE = 50;

function ClassPicker({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const toggle = (name: string) =>
    onChange(value.includes(name) ? value.filter((x) => x !== name) : [...value, name]);
  return (
    <div>
      <label className="block text-xs font-medium text-[#1D1D1F] mb-1">
        负责班级（可多选）
      </label>
      <div className="max-h-44 overflow-y-auto rounded-xl bg-[#F5F5F7] p-2 flex flex-wrap gap-1.5">
        {options.map((name) => {
          const on = value.includes(name);
          return (
            <button
              key={name}
              type="button"
              onClick={() => toggle(name)}
              className={`px-2 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                on
                  ? 'bg-[#0071E3] text-white'
                  : 'bg-white text-[#6E6E73] border border-black/[0.06] hover:text-[#1D1D1F]'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-[11px] text-[#86868B]">
        已选 {value.length} 个班级
        {value.length ? `：${value.join('、')}` : ''}
      </p>
    </div>
  );
}

export function CounselorWorkbench({
  reviewer,
  students,
  allSubmissions,
  counselors,
  allClasses,
  onNotify,
  onRefresh,
}: CounselorWorkbenchProps) {
  const isAdmin = reviewer.role === 'admin';
  const [subTab, setSubTab] = useState<WorkbenchTab>('queue');
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [overridePoints, setOverridePoints] = useState<string>('');
  const [reviewComment, setReviewComment] = useState<string>('');
  const [processingReview, setProcessingReview] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; fileName: string; title: string } | null>(
    null
  );
  const [activeProofUrl, setActiveProofUrl] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [page, setPage] = useState(1);

  // Student base-score editor state
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [editInt, setEditInt] = useState('');
  const [editPhy, setEditPhy] = useState('');
  const [savingBaseScores, setSavingBaseScores] = useState(false);
  const [importingBases, setImportingBases] = useState(false);
  const baseCsvInputRef = useRef<HTMLInputElement>(null);

  // Counselor account form
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newClasses, setNewClasses] = useState<string[]>([]);
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CounselorAdmin | null>(null);
  const [editClasses, setEditClasses] = useState<string[]>([]);
  const [savingClasses, setSavingClasses] = useState(false);
  const [detailStudent, setDetailStudent] = useState<StudentProfile | null>(null);
  const [detailFilter, setDetailFilter] = useState<BreakdownFilter>('all');

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSubmissions.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.studentName.toLowerCase().includes(q) &&
        !item.studentId.toLowerCase().includes(q) &&
        !item.title.toLowerCase().includes(q) &&
        !item.majorClass.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allSubmissions, searchQuery, statusFilter]);

  const activeSubmission = useMemo(() => {
    if (selectedSubmissionId) {
      const found = filteredSubmissions.find((s) => s.id === selectedSubmissionId);
      if (found) return found;
    }
    return filteredSubmissions[0] || null;
  }, [filteredSubmissions, selectedSubmissionId]);

  useEffect(() => {
    let alive = true;
    setActiveProofUrl(null);
    setProofLoading(false);
    const item = activeSubmission;
    if (!item || !item.hasProof) return;
    setProofLoading(true);
    api
      .getProof(item.id)
      .then((res) => {
        if (alive) setActiveProofUrl(res.url);
      })
      .catch(() => {
        // fall back to click-to-load
      })
      .finally(() => {
        if (alive) setProofLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeSubmission]);

  const openLightbox = () => {
    if (!activeSubmission) return;
    if (activeProofUrl) {
      setLightbox({
        url: activeProofUrl,
        fileName: activeSubmission.proofFileName,
        title: `${activeSubmission.studentName} · ${activeSubmission.title}`,
      });
      return;
    }
    void handleOpenProof(activeSubmission);
  };

  const handleSelectSubmission = (item: BonusSubmission) => {
    setSelectedSubmissionId(item.id);
    setOverridePoints(String(item.points));
    setReviewComment(item.reviewComment || '');
  };

  const handleReviewAction = async (targetStatus: 'approved' | 'rejected') => {
    if (!activeSubmission) return;
    const finalPoints =
      overridePoints !== '' ? Number(overridePoints) : activeSubmission.points;
    if (Number.isNaN(finalPoints) || finalPoints < -40 || finalPoints > 50) {
      onNotify('核定分值须在 -40 到 50 分之间');
      return;
    }
    if (targetStatus === 'rejected' && !reviewComment.trim()) {
      onNotify('驳回申请时请填写审核说明，以便学生修改后重提');
      return;
    }

    setProcessingReview(true);
    try {
      await api.reviewSubmission(
        activeSubmission.id,
        targetStatus,
        finalPoints,
        reviewComment.trim() || (targetStatus === 'approved' ? '凭证核验无误，同意加分' : '')
      );
      onNotify(
        targetStatus === 'approved'
          ? `已核准「${activeSubmission.studentName} · ${activeSubmission.title}」`
          : `已驳回「${activeSubmission.studentName} · ${activeSubmission.title}」`
      );
      setOverridePoints('');
      setReviewComment('');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '审核失败，请重试');
    } finally {
      setProcessingReview(false);
    }
  };

  const studentSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .map((student) => {
        const subs = allSubmissions.filter((s) => s.studentUid === student.uid);
        const evalResult = calculateEvaluation(student, subs);
        return { student, evalResult };
      })
      .filter(({ student }) => {
        if (!q) return true;
        return (
          student.name.toLowerCase().includes(q) ||
          student.studentId.toLowerCase().includes(q) ||
          student.majorClass.toLowerCase().includes(q)
        );
      });
  }, [allSubmissions, searchQuery, students]);

  const detailSubs = useMemo(
    () => (detailStudent ? allSubmissions.filter((s) => s.studentUid === detailStudent.uid) : []),
    [detailStudent, allSubmissions]
  );
  const detailEvaluation = useMemo(
    () => (detailStudent ? calculateEvaluation(detailStudent, detailSubs) : null),
    [detailStudent, detailSubs]
  );

  const totalPages = Math.max(1, Math.ceil(studentSummaries.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedSummaries = studentSummaries.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const openBaseScoreEditor = (student: StudentProfile) => {
    setEditingStudent(student);
    setEditInt(student.intellectualBase == null ? '' : String(student.intellectualBase));
    setEditPhy(student.physicalBase == null ? '' : String(student.physicalBase));
  };

  const handleSaveBaseScores = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    const iVal = Number(editInt);
    const pVal = Number(editPhy);
    if (
      editInt.trim() === '' ||
      editPhy.trim() === '' ||
      [iVal, pVal].some((v) => Number.isNaN(v) || v < 0 || v > 100)
    ) {
      onNotify('请填写 0 到 100 之间的智育、体育基础分');
      return;
    }
    setSavingBaseScores(true);
    try {
      await api.setBaseScores(editingStudent.studentId, iVal, pVal);
      onNotify(`已导入 ${editingStudent.name} 的智育、体育基础分`);
      setEditingStudent(null);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSavingBaseScores(false);
    }
  };

  const handleDownloadBaseTemplate = () => {
    const headers = ['学号', '姓名', '智育基础分', '体育基础分'];
    const rows = students
      .slice(0, 5)
      .map((student) => [student.studentId, student.name, '', '']);
    const blob = new Blob([toCsv([headers, ...rows])], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '综测基础分导入模板.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBaseCsvFile = async (file: File) => {
    if (importingBases) return;
    setImportingBases(true);
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) throw new Error('CSV 内容为空或缺少数据行');
      const headers = rows[0];
      const idCol = findColumn(headers, ['学号', '学生学号', 'studentId', 'studentNo', 'id']);
      const intCol = findColumn(headers, [
        '智育基础分',
        '智育成绩',
        '智育',
        'intellectualBase',
        'intellectual',
      ]);
      const phyCol = findColumn(headers, [
        '体育基础分',
        '体育成绩',
        '体育',
        'physicalBase',
        'physical',
      ]);
      if (idCol < 0 || (intCol < 0 && phyCol < 0)) {
        throw new Error('CSV 需包含「学号」，以及「智育基础分」「体育基础分」至少一列');
      }

      const byId = new Map(students.map((student) => [student.studentId, student]));
      const payload: { studentId: string; intellectualBase?: number; physicalBase?: number }[] = [];
      const clientErrors: string[] = [];
      const seen = new Set<string>();

      for (const row of rows.slice(1)) {
        const studentId = (row[idCol] || '').trim();
        if (!studentId) continue;
        if (seen.has(studentId)) {
          clientErrors.push(`${studentId}：学号重复`);
          continue;
        }
        seen.add(studentId);
        if (!byId.has(studentId)) {
          clientErrors.push(`${studentId}：不在负责班级或名单中`);
          continue;
        }

        const record: { studentId: string; intellectualBase?: number; physicalBase?: number } = {
          studentId,
        };
        let filled = 0;
        for (const [col, key] of [
          [intCol, 'intellectualBase'],
          [phyCol, 'physicalBase'],
        ] as const) {
          if (col < 0) continue;
          const raw = (row[col] || '').trim();
          if (!raw) continue;
          const value = Number(raw);
          if (!Number.isFinite(value) || value < 0 || value > 100) {
            clientErrors.push(`${studentId}：${key === 'intellectualBase' ? '智育' : '体育'}成绩不是 0–100 的数字`);
            continue;
          }
          record[key] = Math.round(value * 100) / 100;
          filled++;
        }
        if (!filled) {
          clientErrors.push(`${studentId}：智育、体育成绩均为空`);
          continue;
        }
        payload.push(record);
      }

      if (!payload.length) {
        onNotify(clientErrors[0] || '没有可导入的成绩');
        return;
      }

      let updated = 0;
      const serverErrors: string[] = [];
      for (let i = 0; i < payload.length; i += 50) {
        const res = await api.importBaseScores(payload.slice(i, i + 50));
        updated += res.updated;
        for (const item of res.errors || []) {
          serverErrors.push(`${item.studentId}：${item.message}`);
        }
      }

      const allErrors = [...clientErrors, ...serverErrors];
      onNotify(
        `已导入 ${updated} 位学生的智育/体育基础分${
          allErrors.length ? `，${allErrors.length} 条未导入（${allErrors[0]}）` : ''
        }`
      );
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导入失败，请检查 CSV 文件');
    } finally {
      setImportingBases(false);
      if (baseCsvInputRef.current) baseCsvInputRef.current.value = '';
    }
  };
    const handleExportCsv = () => {
    const headers = [
      '学号',
      '姓名',
      '专业班级',
      '寝室号',
      '学年',
      '德育正式分',
      '智育正式分',
      '体育正式分',
      '能力正式分',
      '正式总分',
      '含待审预估总分',
      '智育基础分',
      '体育基础分',
      '基分状态',
    ];
    const rows = studentSummaries.map(({ student, evalResult }) => [
      student.studentId,
      student.name,
      student.majorClass,
      student.dormitory,
      student.academicYear,
      evalResult.official.moral.cappedScore.toFixed(2),
      evalResult.official.intellectual.baseReady
        ? evalResult.official.intellectual.cappedScore.toFixed(2)
        : '待导入',
      evalResult.official.physical.baseReady
        ? evalResult.official.physical.cappedScore.toFixed(2)
        : '待导入',
      evalResult.official.ability.cappedScore.toFixed(2),
      evalResult.official.isComplete ? evalResult.official.totalScore.toFixed(2) : '待核算',
      evalResult.projected.isComplete ? evalResult.projected.totalScore.toFixed(2) : '待核算',
      student.intellectualBase == null ? '' : student.intellectualBase.toFixed(2),
      student.physicalBase == null ? '' : student.physicalBase.toFixed(2),
      student.baseScoresVerified ? '已导入' : '待导入',
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `综合素质测评汇总_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword) {
      onNotify('请填写账号和初始密码');
      return;
    }
    if (!newClasses.length) {
      onNotify('请至少勾选一个负责班级');
      return;
    }
    setAddingAdmin(true);
    try {
      await api.addCounselor(newUsername.trim(), newName.trim(), newPassword, newClasses);
      setNewUsername('');
      setNewName('');
      setNewPassword('');
      setNewClasses([]);
      onNotify('已添加辅导员账号并分配班级');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '添加失败');
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleSaveClasses = async () => {
    if (!editingAccount) return;
    if (!editClasses.length) {
      onNotify('请至少勾选一个负责班级');
      return;
    }
    setSavingClasses(true);
    try {
      await api.setCounselorClasses(editingAccount.username, editClasses);
      onNotify(`已更新 ${editingAccount.name} 的负责班级`);
      setEditingAccount(null);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSavingClasses(false);
    }
  };

  const handleRemoveAdmin = async (username: string) => {
    try {
      await api.removeCounselor(username);
      onNotify(`已移除账号 ${username}`);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '移除失败');
    }
  };

  const handleOpenProof = async (item: BonusSubmission) => {
    try {
      const res = await api.getProof(item.id);
      setLightbox({
        url: res.url,
        fileName: res.fileName,
        title: `${item.studentName} · ${item.title}`,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '凭证加载失败');
    }
  };

  const pendingCount = allSubmissions.filter((s) => s.status === 'pending').length;

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8 sm:py-10 space-y-6">
      {/* Header & Sub-tab Segmented Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-black/[0.06] rounded-xl">
            <button
              type="button"
              onClick={() => setSubTab('queue')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'queue'
                  ? 'bg-[#1D1D1F] text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              材料审核队列 ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('roster')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'roster'
                  ? 'bg-[#1D1D1F] text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              学生成绩总表
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setSubTab('admins')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  subTab === 'admins'
                    ? 'bg-[#1D1D1F] text-white'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                账号管理
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SubTab 1: Audit Queue */}
      {subTab === 'queue' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-black/[0.06] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#F5F5F7] rounded-xl self-start">
              {(
                [
                  { id: 'pending', label: '待审核' },
                  { id: 'approved', label: '已通过' },
                  { id: 'rejected', label: '已驳回' },
                  { id: 'all', label: '全部' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜姓名、学号或申报名称..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs text-[#1D1D1F] placeholder:text-[#86868B] outline-none focus:ring-1 focus:ring-[#0071E3]"
              />
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="bg-white rounded-3xl border border-black/[0.06] p-16 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F5F7] mx-auto flex items-center justify-center text-[#16A34A]">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <h3 className="mt-4 text-base font-medium text-[#1D1D1F]">
                当前队列暂无待处理材料
              </h3>
              <p className="mt-1 text-xs text-[#6E6E73]">
                可切换上方状态筛选查看历史已审核记录。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Queue List */}
              <div className="lg:col-span-5 bg-white rounded-3xl border border-black/[0.06] divide-y divide-black/[0.06] overflow-hidden max-h-[680px] overflow-y-auto">
                {filteredSubmissions.map((item) => {
                  const active = activeSubmission?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSubmission(item)}
                      className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                        active ? 'bg-[#0071E3]/[0.06]' : 'hover:bg-[#F5F5F7]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6E6E73]">
                        <span className="truncate">
                          {item.studentName} · <span className="font-mono">{item.studentId}</span>
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#1D1D1F] shrink-0">
                          {item.points > 0 ? `+${item.points}` : item.points}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-[#1D1D1F] truncate">
                        {item.title}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
                        <span className="truncate">
                          {DIMENSION_META[item.dimension].label} · {item.ruleLabel}
                        </span>
                        {item.status === 'approved' && (
                          <span className="text-[#16A34A] shrink-0">已通过</span>
                        )}
                        {item.status === 'pending' && (
                          <span className="text-[#D97706] shrink-0">待审核</span>
                        )}
                        {item.status === 'rejected' && (
                          <span className="text-[#DC2626] shrink-0">已驳回</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Inspection Panel */}
              {activeSubmission && (
                <div className="lg:col-span-7 bg-white rounded-3xl border border-black/[0.06] p-7 space-y-6">
                  <div className="flex items-start justify-between gap-4 pb-5 border-b border-black/[0.06]">
                    <div>
                      <div className="text-xs text-[#6E6E73]">
                        {activeSubmission.studentName} · 学号 {activeSubmission.studentId} ·{' '}
                        {activeSubmission.majorClass} · {activeSubmission.academicYear} 学年
                      </div>
                      <h2 className="mt-1.5 text-xl font-semibold text-[#1D1D1F]">
                        {activeSubmission.title}
                      </h2>
                      <div className="mt-1 text-xs text-[#0071E3] font-medium">
                        {DIMENSION_META[activeSubmission.dimension].label} ·{' '}
                        {activeSubmission.ruleLabel}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs text-[#6E6E73]">申报分值</div>
                      <div className="mt-0.5 text-2xl font-mono font-semibold tabular-nums text-[#1D1D1F]">
                        {activeSubmission.points > 0
                          ? `+${activeSubmission.points}`
                          : activeSubmission.points}
                      </div>
                    </div>
                  </div>

                  {activeSubmission.description && (
                    <div className="text-sm text-[#1D1D1F] bg-[#F5F5F7] rounded-2xl px-4 py-3">
                      <span className="text-xs text-[#6E6E73] block mb-0.5">学生备注说明</span>
                      {activeSubmission.description}
                    </div>
                  )}

                  {/* Proof Image Preview */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-[#1D1D1F]">证明材料凭证</span>
                      {activeSubmission.hasProof && (
                        <button
                          type="button"
                          onClick={openLightbox}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>放大查看原图</span>
                        </button>
                      )}
                    </div>

                    {activeSubmission.hasProof ? (
                      proofLoading ? (
                        <div className="w-full rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-10 text-center text-xs text-[#6E6E73] animate-pulse">
                          正在加载凭证原图...
                        </div>
                      ) : activeProofUrl ? (
                        <button
                          type="button"
                          onClick={openLightbox}
                          className="w-full rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-3 flex items-center justify-center cursor-zoom-in hover:bg-black/[0.04] transition-colors"
                          title="点击放大查看"
                        >
                          <img
                            src={activeProofUrl}
                            alt={activeSubmission.proofFileName || activeSubmission.title}
                            referrerPolicy="no-referrer"
                            className="max-h-72 w-auto object-contain rounded-xl"
                          />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={openLightbox}
                          className="w-full rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-10 flex flex-col items-center justify-center gap-2 text-xs text-[#6E6E73] hover:bg-black/[0.04] transition-colors cursor-zoom-in"
                        >
                          <Eye className="w-5 h-5 text-[#0071E3]" />
                          <span>点击加载凭证原图（{activeSubmission.proofFileName || '图片凭证'}）</span>
                        </button>
                      )
                    ) : (
                      <div className="rounded-2xl bg-[#F5F5F7] p-6 text-center text-xs text-[#6E6E73]">
                        该条申报未附带图片凭证
                      </div>
                    )}
                  </div>

                  {/* Audit Controls */}
                  <div className="pt-5 border-t border-black/[0.06] space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                          核定分值（可微调）
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min={-40}
                          max={50}
                          value={
                            overridePoints !== ''
                              ? overridePoints
                              : String(activeSubmission.points)
                          }
                          onChange={(e) => setOverridePoints(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm font-mono tabular-nums text-[#1D1D1F] outline-none focus:ring-1 focus:ring-[#0071E3]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                          审核意见（驳回时必填）
                        </label>
                        <input
                          type="text"
                          maxLength={300}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="例如：凭证清晰，同意加分 / 缺团组织公章，请补传"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm text-[#1D1D1F] outline-none focus:ring-1 focus:ring-[#0071E3]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-[#6E6E73] flex items-center gap-1.5">
                        {activeSubmission.status === 'pending' && (
                          <>
                            <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                            <span>当前待审核</span>
                          </>
                        )}
                        {activeSubmission.status === 'approved' && (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                            <span>已通过 · 可重新核定</span>
                          </>
                        )}
                        {activeSubmission.status === 'rejected' && (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
                            <span>已驳回 · 可重新核定</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={processingReview}
                          onClick={() => void handleReviewAction('rejected')}
                          className="px-4 py-2.5 rounded-full bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium hover:bg-[#DC2626]/15 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          驳回申请
                        </button>
                        <button
                          type="button"
                          disabled={processingReview}
                          onClick={() => void handleReviewAction('approved')}
                          className="px-6 py-2.5 rounded-full bg-[#16A34A] text-white text-xs font-medium hover:bg-[#15803D] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {processingReview ? '处理中...' : '核准通过并计分'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SubTab 2: Student Roster & Base Score Verification */}
      {subTab === 'roster' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-black/[0.06] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="按学号、姓名或班级筛选..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs text-[#1D1D1F] placeholder:text-[#86868B] outline-none focus:ring-1 focus:ring-[#0071E3]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadBaseTemplate}
                className="px-3 py-2 rounded-full text-xs font-medium text-[#0071E3] hover:bg-[#0071E3]/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                下载基分模板
              </button>
              <button
                type="button"
                onClick={() => baseCsvInputRef.current?.click()}
                disabled={importingBases}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1D1F] text-white text-xs font-medium hover:bg-black/80 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{importingBases ? '正在导入...' : '导入基础分 (CSV)'}</span>
              </button>
              <input
                ref={baseCsvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files && e.target.files[0];
                  if (file) void handleBaseCsvFile(file);
                }}
              />
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5F5F7] text-xs font-medium text-[#1D1D1F] hover:bg-black/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出汇总 (CSV)</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F5F7] px-4 py-3 text-[11px] leading-relaxed text-[#6E6E73]">
            德育、能力基础分固定 60 分；智育取学年学业平均成绩，体育取体质健康测试成绩，由辅导员统一导入。
            未导入前学生端与总表显示「待核算」。
          </div>

          <div className="bg-white rounded-3xl border border-black/[0.06] overflow-x-auto">
            <table className="w-full min-w-[820px] text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.06] text-xs text-[#6E6E73]">
                  <th className="py-3.5 px-5 font-medium">学生信息</th>
                  <th className="py-3.5 px-3 font-medium text-right">德育 (15%)</th>
                  <th className="py-3.5 px-3 font-medium text-right">智育 (65%)</th>
                  <th className="py-3.5 px-3 font-medium text-right">体育 (5%)</th>
                  <th className="py-3.5 px-3 font-medium text-right">能力 (15%)</th>
                  <th className="py-3.5 px-3 font-medium text-right">正式总分</th>
                  <th className="py-3.5 px-3 font-medium text-right">预估总分</th>
                  <th className="py-3.5 px-5 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] text-sm">
                {pagedSummaries.map(({ student, evalResult }) => (
                  <tr key={student.uid} className="hover:bg-[#F5F5F7]/50 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-[#1D1D1F]">{student.name}</div>
                      <div className="text-xs text-[#6E6E73] font-mono tabular-nums">
                        {student.studentId} · {student.majorClass}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                      {evalResult.official.moral.cappedScore.toFixed(1)}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono tabular-nums ${
                        evalResult.official.intellectual.baseReady ? '' : 'text-[#D97706]'
                      }`}
                    >
                      {evalResult.official.intellectual.baseReady
                        ? evalResult.official.intellectual.cappedScore.toFixed(1)
                        : '待导入'}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono tabular-nums ${
                        evalResult.official.physical.baseReady ? '' : 'text-[#D97706]'
                      }`}
                    >
                      {evalResult.official.physical.baseReady
                        ? evalResult.official.physical.cappedScore.toFixed(1)
                        : '待导入'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                      {evalResult.official.ability.cappedScore.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-semibold tabular-nums text-[#1D1D1F]">
                      {evalResult.official.isComplete
                        ? evalResult.official.totalScore.toFixed(2)
                        : '待核算'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0071E3]">
                      {evalResult.projected.isComplete
                        ? evalResult.projected.totalScore.toFixed(2)
                        : '待核算'}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex flex-col items-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailStudent(student);
                            setDetailFilter('all');
                          }}
                          className="text-xs font-medium text-[#0071E3] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          查看明细
                        </button>
                        <button
                          type="button"
                          onClick={() => openBaseScoreEditor(student)}
                          className={`text-[11px] font-medium hover:underline whitespace-nowrap cursor-pointer ${
                            student.baseScoresVerified ? 'text-[#16A34A]' : 'text-[#D97706]'
                          }`}
                        >
                          {student.baseScoresVerified ? '已导入 · 调整' : '导入基础分'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6E6E73]">
            <span>
              共 {studentSummaries.length} 位学生 · 第 {currentPage}/{totalPages} 页
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                className="px-3 py-1.5 rounded-lg bg-white border border-black/[0.06] text-[#1D1D1F] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                上一页
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="px-3 py-1.5 rounded-lg bg-white border border-black/[0.06] text-[#1D1D1F] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                下一页
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SubTab 3: Counselor accounts (admin only) */}
      {subTab === 'admins' && isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-black/[0.06] p-7">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
              <UserPlus className="w-4 h-4 text-[#0071E3]" />
              <span>添加辅导员账号</span>
            </div>
            <p className="mt-1.5 text-xs text-[#6E6E73] leading-relaxed">
              新账号首次登录需修改密码；辅导员只能查看、审核所负责班级的学生，主管理员可见全部。
            </p>
            <form onSubmit={handleAddAdmin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1D1D1F] mb-1">
                  登录账号（工号）
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="例如：T002"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F5F7] text-xs font-mono outline-none focus:ring-1 focus:ring-[#0071E3]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D1D1F] mb-1">
                  备注姓名 / 负责年级
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="例如：张老师 · 2026级辅导员"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F5F7] text-xs outline-none focus:ring-1 focus:ring-[#0071E3]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D1D1F] mb-1">
                  初始密码（至少 8 位，含字母和数字）
                </label>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="例如：Zct@2026"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F5F7] text-xs font-mono outline-none focus:ring-1 focus:ring-[#0071E3]"
                />
              </div>
              <ClassPicker options={allClasses} value={newClasses} onChange={setNewClasses} />
              <button
                type="submit"
                disabled={addingAdmin}
                className="w-full py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {addingAdmin ? '添加中...' : '创建账号'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-black/[0.06] divide-y divide-black/[0.06] overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
                <Shield className="w-4 h-4 text-[#16A34A]" />
                <span>已授权辅导员名单</span>
              </div>
              <span className="text-xs text-[#6E6E73]">共 {counselors.length} 位</span>
            </div>

            {counselors.map((admin) => (
              <div key={admin.username} className="px-6 py-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-[#1D1D1F]">
                    {admin.name}
                    {admin.role === 'admin' && (
                      <span className="ml-2 text-[11px] text-[#0071E3]">主管理员</span>
                    )}
                  </div>
                  <div className="text-[#6E6E73] font-mono mt-0.5">{admin.username}</div>
                  <div className="text-[#6E6E73] mt-1">
                    {admin.role === 'admin'
                      ? '全部学生 · 最高权限'
                      : admin.classes && admin.classes.length
                      ? `${admin.classes.length} 个班级 · ${admin.classes.slice(0, 2).join('、')}${admin.classes.length > 2 ? ' 等' : ''}`
                      : '未分配班级'}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {admin.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAccount(admin);
                        setEditClasses(admin.classes || []);
                      }}
                      className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[#0071E3] hover:bg-[#0071E3]/10 transition-colors cursor-pointer"
                      aria-label="调整班级"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {admin.username !== reviewer.username && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveAdmin(admin.username)}
                      className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors cursor-pointer"
                      aria-label="移除账号"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: read-only score breakdown for one student */}
      {detailStudent && detailEvaluation && (
        <div
          className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-4xl rounded-3xl border border-black/[0.06] shadow-xl flex flex-col max-h-[88vh] overflow-hidden">
            <div className="px-7 py-5 border-b border-black/[0.06] flex items-start justify-between gap-4 shrink-0">
              <div>
                <h3 className="text-lg font-semibold text-[#1D1D1F]">
                  {detailStudent.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#6E6E73] font-mono tabular-nums">
                  {detailStudent.studentId} · {detailStudent.majorClass}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] cursor-pointer"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto">
              <ScoreBreakdown
                profile={detailStudent}
                submissions={detailSubs}
                evaluation={detailEvaluation}
                filter={detailFilter}
                onFilterChange={setDetailFilter}
                readOnly
                onEditBase={() => {
                  const stu = detailStudent;
                  setDetailStudent(null);
                  openBaseScoreEditor(stu);
                }}
                className="border-0 rounded-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: adjust a counselor's assigned classes */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-lg rounded-3xl border border-black/[0.06] p-7 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.06]">
              <div>
                <h3 className="text-lg font-semibold text-[#1D1D1F]">调整负责班级</h3>
                <p className="text-xs text-[#6E6E73] font-mono mt-0.5">
                  {editingAccount.name} · {editingAccount.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <ClassPicker options={allClasses} value={editClasses} onChange={setEditClasses} />
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 rounded-full text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveClasses()}
                  disabled={savingClasses}
                  className="px-6 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] disabled:opacity-50 cursor-pointer"
                >
                  {savingClasses ? '保存中...' : '保存班级'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Counselor edits & verifies student base scores */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-md rounded-3xl border border-black/[0.06] p-7 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.06]">
              <div>
                <h3 className="text-lg font-semibold text-[#1D1D1F]">
                  导入基础分 · {editingStudent.name}
                </h3>
                <p className="text-xs text-[#6E6E73] font-mono">
                  {editingStudent.studentId} · {editingStudent.majorClass}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBaseScores} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1D1D1F] mb-1">
                  智育基础分（权重 65%，学年学业平均成绩）
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={editInt}
                  onChange={(e) => setEditInt(e.target.value)}
                  placeholder="例如：86.50"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm font-mono tabular-nums outline-none focus:ring-1 focus:ring-[#0071E3]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D1D1F] mb-1">
                  体育基础分（权重 5%，体质健康测试成绩）
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={editPhy}
                  onChange={(e) => setEditPhy(e.target.value)}
                  placeholder="例如：85.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm font-mono tabular-nums outline-none focus:ring-1 focus:ring-[#0071E3]"
                />
              </div>
              <div className="rounded-xl bg-[#F5F5F7] px-3.5 py-3 text-xs text-[#6E6E73]">
                德育、能力基础分固定为 60 分，无需填写。
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-full text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={savingBaseScores}
                  className="px-6 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] disabled:opacity-50 cursor-pointer"
                >
                  {savingBaseScores ? '保存中...' : '保存并核算总分'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lightbox && (
        <ProofLightbox
          imageData={lightbox.url}
          fileName={lightbox.fileName}
          title={lightbox.title}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
