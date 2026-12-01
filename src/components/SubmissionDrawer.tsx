import React, { useMemo, useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { api } from '../lib/api';
import { compressProofImage } from '../lib/imageCompression';
import {
  calculateEvaluation,
  DIMENSION_META,
  RULE_DEFINITIONS,
  RULE_MAP,
} from '../lib/rulesEngine';
import {
  BLUEPRINT_LIMITS,
  type BonusSubmission,
  type EvaluationDimension,
  type StudentProfile,
} from '../types/evaluation';

interface SubmissionDrawerProps {
  profile: StudentProfile;
  existingSubmissions: BonusSubmission[];
  initialDimension?: EvaluationDimension;
  initialRuleCode?: string;
  editingSubmission?: BonusSubmission | null;
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

export function SubmissionDrawer({
  profile,
  existingSubmissions,
  initialDimension = 'moral',
  initialRuleCode,
  editingSubmission,
  onClose,
  onSubmitted,
}: SubmissionDrawerProps) {
  const initialRule =
    (editingSubmission && RULE_MAP.get(editingSubmission.ruleCode)) ||
    (initialRuleCode && RULE_MAP.get(initialRuleCode)) ||
    RULE_DEFINITIONS.find((r) => r.dimension === initialDimension) ||
    RULE_DEFINITIONS[0];

  const [dimension, setDimension] = useState<EvaluationDimension>(
    editingSubmission?.dimension || initialRule.dimension
  );
  const [ruleCode, setRuleCode] = useState<string>(initialRule.code);
  const [academicYear, setAcademicYear] = useState<string>(
    editingSubmission?.academicYear || profile.academicYear || '2025-2026'
  );
  const [title, setTitle] = useState<string>(editingSubmission?.title || '');
  const [description, setDescription] = useState<string>(
    editingSubmission?.description || ''
  );
  const [points, setPoints] = useState<string>(
    editingSubmission ? String(editingSubmission.points) : String(initialRule.defaultPoints)
  );
  const [proofImageData, setProofImageData] = useState<string>(
    editingSubmission?.proofImageData || ''
  );
  const [proofFileName, setProofFileName] = useState<string>(
    editingSubmission?.proofFileName || ''
  );
  const [proofRemoved, setProofRemoved] = useState(false);
  const [proofIsNew, setProofIsNew] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rulesForDimension = useMemo(
    () => RULE_DEFINITIONS.filter((r) => r.dimension === dimension),
    [dimension]
  );

  const activeRule = RULE_MAP.get(ruleCode) || rulesForDimension[0];

  const handleDimensionChange = (nextDim: EvaluationDimension) => {
    setDimension(nextDim);
    const firstRule = RULE_DEFINITIONS.find((r) => r.dimension === nextDim);
    if (firstRule) {
      setRuleCode(firstRule.code);
      setPoints(String(firstRule.defaultPoints));
    }
  };

  const handleRuleChange = (nextCode: string) => {
    setRuleCode(nextCode);
    const rule = RULE_MAP.get(nextCode);
    if (rule) {
      setPoints(String(rule.defaultPoints));
    }
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setCompressing(true);
    try {
      const compressed = await compressProofImage(file);
      setProofImageData(compressed.dataUrl);
      setProofFileName(compressed.fileName);
      setProofIsNew(true);
      setProofRemoved(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '凭证图片处理失败，请重试。');
    } finally {
      setCompressing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  // Real-time impact preview
  const impactPreview = useMemo(() => {
    const numericPoints = Number(points);
    const validPoints = Number.isNaN(numericPoints) ? 0 : numericPoints;
    const before = calculateEvaluation(profile, existingSubmissions);

    const synthetic: BonusSubmission = {
      id: editingSubmission?.id || 'preview_temp',
      studentUid: profile.uid,
      studentName: profile.name,
      studentId: profile.studentId,
      majorClass: profile.majorClass,
      dimension,
      ruleCode: activeRule.code,
      ruleLabel: activeRule.shortLabel,
      academicYear,
      title: title || activeRule.shortLabel,
      description,
      points: validPoints,
      proofImageData,
      proofFileName,
      status: 'pending',
      reviewComment: '',
      reviewedBy: '',
    };

    const nextList = editingSubmission
      ? existingSubmissions.map((s) => (s.id === editingSubmission.id ? synthetic : s))
      : [synthetic, ...existingSubmissions];

    const after = calculateEvaluation(profile, nextList);
    return {
      beforeTotal: before.projected.totalScore,
      afterTotal: after.projected.totalScore,
      totalDelta: Math.round((after.projected.totalScore - before.projected.totalScore) * 100) / 100,
      beforeDim: before.projected[dimension].cappedScore,
      afterDim: after.projected[dimension].cappedScore,
      dimDelta:
        Math.round(
          (after.projected[dimension].cappedScore - before.projected[dimension].cappedScore) *
            100
        ) / 100,
    };
  }, [
    academicYear,
    activeRule,
    description,
    dimension,
    editingSubmission,
    existingSubmissions,
    points,
    profile,
    proofFileName,
    proofImageData,
    title,
  ]);

  const uploadProofInChunks = async (): Promise<string | undefined> => {
    if (!proofIsNew || !proofImageData.startsWith('data:')) return undefined;
    const base64 = proofImageData.split(',')[1] || '';
    if (!base64) throw new Error('凭证图片读取失败，请重新选择后上传。');
    const chunkSize = 40000;
    const total = Math.ceil(base64.length / chunkSize);
    if (total > 20) throw new Error('凭证图片过大，请裁剪或压缩后重试。');
    const uploadId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `u${Date.now()}${Math.random().toString(36).slice(2)}`;
    for (let index = 0; index < total; index += 1) {
      setUploadProgress(`正在上传凭证 ${index + 1}/${total}`);
      await api.uploadProofChunk({
        uploadId,
        index,
        total,
        fileName: proofFileName || 'proof.jpg',
        data: base64.slice(index * chunkSize, (index + 1) * chunkSize),
      });
    }
    setUploadProgress('正在保存凭证');
    const uploaded = await api.finishProofUpload({
      uploadId,
      total,
      fileName: proofFileName || 'proof.jpg',
    });
    return uploaded.fileId;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('请填写具体获奖名称、活动或表彰事由。');
      return;
    }

    const numericPoints = Number(points);
    if (
      Number.isNaN(numericPoints) ||
      numericPoints < activeRule.minPoints ||
      numericPoints > activeRule.maxPoints
    ) {
      setErrorMsg(
        `分值须在 ${activeRule.minPoints} 到 ${activeRule.maxPoints} 之间。`
      );
      return;
    }

    if (activeRule.requiresProof && !proofImageData) {
      setErrorMsg('该加分条款需要上传证明凭证截图（如奖状、公示或团组织确认件）。');
      return;
    }

    setSubmitting(true);
    try {
      const uploadedProofFileId = await uploadProofInChunks();
      if (editingSubmission) {
        await api.updateSubmission({
          id: editingSubmission.id,
          dimension,
          ruleCode: activeRule.code,
          ruleLabel: activeRule.shortLabel,
          academicYear,
          title: title.trim(),
          description: description.trim(),
          points: numericPoints,
          proofFileId: uploadedProofFileId,
          proofFileName,
          proofRemoved,
        });
        onSubmitted('已更新待审核材料并同步预估得分');
      } else {
        await api.createSubmission({
          dimension,
          ruleCode: activeRule.code,
          ruleLabel: activeRule.shortLabel,
          academicYear,
          title: title.trim(),
          description: description.trim(),
          points: numericPoints,
          proofFileId: uploadedProofFileId,
          proofFileName,
        });
        onSubmitted('加分材料已提交，已计入预估总分并进入辅导员待审队列');
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '提交失败，请稍后重试。');
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const dimensions: EvaluationDimension[] = [
    'moral',
    'intellectual',
    'physical',
    'ability',
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl h-full shadow-2xl border-l border-black/[0.06] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-7 py-5 border-b border-black/[0.06] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="drawer-title" className="text-lg font-semibold text-[#1D1D1F]">
              {editingSubmission ? '修改待审核材料' : '申报综测加分材料'}
            </h2>
            <p className="text-xs text-[#6E6E73]">
              提交后立即计入预估得分，辅导员核准后计入正式总成绩
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
            aria-label="关闭抽屉"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-7 space-y-5">
          {/* Segmented Dimension Selector */}
          <div>
            <label className="block text-xs font-medium text-[#1D1D1F] mb-2">
              所属测评维度
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#F5F5F7] rounded-xl">
              {dimensions.map((dim) => {
                const active = dimension === dim;
                return (
                  <button
                    key={dim}
                    type="button"
                    disabled={Boolean(editingSubmission)}
                    onClick={() => handleDimensionChange(dim)}
                    className={`py-2 px-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                      active
                        ? 'bg-white text-[#1D1D1F] shadow-xs'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {DIMENSION_META[dim].label.replace('素质', '')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rule Selector */}
          <div>
            <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
              对应细则条款
            </label>
            <select
              value={activeRule.code}
              onChange={(e) => handleRuleChange(e.target.value)}
              className="select-clean cursor-pointer w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm text-[#1D1D1F] outline-none transition-all"
            >
              {rulesForDimension.map((rule) => (
                <option key={rule.code} value={rule.code}>
                  {rule.clauseIndex} · {rule.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-[#6E6E73] leading-relaxed">
              {activeRule.ruleHint}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                项目名称 / 获奖事由
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：校级文明寝室长 / 暑期三下乡省级二等奖"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm text-[#1D1D1F] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                申报分值
              </label>
              <input
                type="number"
                step="0.5"
                min={activeRule.minPoints}
                max={activeRule.maxPoints}
                readOnly={!activeRule.allowCustomPoints}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tabular-nums outline-none border ${
                  activeRule.allowCustomPoints
                    ? 'bg-[#F5F5F7] border-transparent focus:border-[#0071E3] focus:bg-white text-[#1D1D1F]'
                    : 'bg-[#F5F5F7]/70 border-black/[0.05] text-[#6E6E73]'
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                所属学年
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="select-clean cursor-pointer w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm text-[#1D1D1F] outline-none"
              >
                <option value="2025-2026">2025-2026 学年</option>
                <option value="2024-2025">2024-2025 学年</option>
                <option value="2026-2027">2026-2027 学年</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                证明说明（可选）
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="证书编号、主办单位或备注"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm text-[#1D1D1F] outline-none"
              />
            </div>
          </div>

          {/* Proof Image Uploader */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#1D1D1F]">
                证明凭证截图 {activeRule.requiresProof ? '（必传）' : '（选传）'}
              </label>
              {proofImageData && (
                <button
                  type="button"
                  onClick={() => {
                    setProofImageData('');
                    setProofFileName('');
                    setProofRemoved(true);
                    setProofIsNew(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[#DC2626] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>移除图片</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {!proofImageData ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-2xl border border-dashed p-6 text-center transition-all cursor-pointer ${
                  dragActive
                    ? 'border-[#0071E3] bg-[#0071E3]/[0.04]'
                    : 'border-black/15 bg-[#F5F5F7]/70 hover:bg-[#F5F5F7]'
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-white border border-black/[0.06] mx-auto flex items-center justify-center text-[#1D1D1F]">
                  {compressing ? (
                    <Upload className="w-4 h-4 animate-bounce text-[#0071E3]" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                </div>
                <div className="mt-3 text-xs font-medium text-[#1D1D1F]">
                  {compressing ? '正在优化压缩凭证图片...' : '点击选择或拖拽上传奖状 / 公示截图'}
                </div>
                <div className="mt-1 text-[11px] text-[#6E6E73]">
                  支持 JPG、PNG、WebP，系统自动无损压缩以便快速审核
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-black/[0.06] bg-[#F5F5F7] p-3 flex items-center gap-4">
                <img
                  src={proofImageData}
                  alt={proofFileName || '凭证预览'}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-cover rounded-xl bg-white shrink-0 border border-black/[0.05]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-[#1D1D1F] truncate">
                    {proofFileName || '已上传凭证'}
                  </div>
                  <div className="mt-1 text-[11px] text-[#6E6E73]">
                    已压缩优化，可直接用于辅导员高清审阅
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 text-xs font-medium text-[#0071E3] hover:underline cursor-pointer"
                  >
                    更换图片
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Live Score Impact Box */}
          <div className="rounded-2xl bg-[#F5F5F7] p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6E6E73]">
                {DIMENSION_META[dimension].label}预估变化
              </span>
              <span className="font-mono tabular-nums font-medium text-[#1D1D1F]">
                {impactPreview.beforeDim.toFixed(1)} → {impactPreview.afterDim.toFixed(1)}{' '}
                <span className="text-[#0071E3]">
                  ({impactPreview.dimDelta >= 0 ? `+${impactPreview.dimDelta.toFixed(1)}` : impactPreview.dimDelta.toFixed(1)})
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6E6E73]">综测预估总分变化</span>
              <span className="font-mono tabular-nums font-semibold text-[#1D1D1F]">
                {impactPreview.beforeTotal.toFixed(2)} → {impactPreview.afterTotal.toFixed(2)}{' '}
                <span className="text-[#0071E3]">
                  ({impactPreview.totalDelta >= 0 ? `+${impactPreview.totalDelta.toFixed(2)}` : impactPreview.totalDelta.toFixed(2)})
                </span>
              </span>
            </div>
            {impactPreview.dimDelta === 0 && Number(points) > 0 && (
              <p className="text-[11px] text-[#D97706] pt-1">
                提示：依据“不累计取最高”或封顶上限规则，该项提交后不会额外提升本维度得分，您仍可提交留档。
              </p>
            )}
          </div>

          {errorMsg && (
            <p className="text-xs text-[#DC2626] font-medium" role="alert">
              {errorMsg}
            </p>
          )}
        </form>

        <div className="px-7 py-4 border-t border-black/[0.06] bg-white flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={submitting || compressing}
            onClick={handleSubmit}
            className="px-6 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] disabled:opacity-60 transition-all apple-ease cursor-pointer"
          >
            {submitting
              ? uploadProgress || '正在提交...'
              : editingSubmission
              ? '保存修改'
              : '提交并计入预估'}
          </button>
        </div>
      </div>
    </div>
  );
}
