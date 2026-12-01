import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { StudentProfile } from '../types/evaluation';

interface OnboardingModalProps {
  profile: StudentProfile;
  existingProfile: StudentProfile | null;
  isMandatory: boolean;
  onSaved: (profile: StudentProfile) => void;
  onClose: () => void;
}

export function OnboardingModal({
  profile,
  existingProfile,
  isMandatory,
  onSaved,
  onClose,
}: OnboardingModalProps) {
  const [dormitory, setDormitory] = useState(existingProfile?.dormitory || profile.dormitory || '');
  const [academicYear, setAcademicYear] = useState(
    existingProfile?.academicYear || profile.academicYear || '2026-2027'
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!dormitory.trim()) {
      setErrorMsg('请填写所在寝室号，用于核验文明寝室加分。');
      return;
    }

    setSaving(true);
    try {
      const res = await api.saveProfile({
        dormitory: dormitory.trim(),
        academicYear: academicYear.trim() || '2026-2027',
      });
      onSaved({
        uid: res.profile.uid,
        name: res.profile.name,
        studentId: res.profile.studentId,
        majorClass: res.profile.majorClass,
        college: res.profile.college,
        major: res.profile.major,
        dormitory: res.profile.dormitory,
        academicYear: res.profile.academicYear,
        intellectualBase: res.profile.intellectualBase,
        physicalBase: res.profile.physicalBase,
        abilityBase: res.profile.abilityBase,
        baseScoresVerified: res.profile.baseScoresVerified,
        profileCompleted: res.profile.profileCompleted,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '保存档案失败，请重试。');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl border border-black/[0.06] shadow-xl overflow-hidden">
        <div className="px-7 pt-7 pb-5 border-b border-black/[0.06] flex items-start justify-between gap-4">
          <div>
            <h2 id="profile-modal-title" className="text-xl font-semibold text-[#1D1D1F]">
              {existingProfile ? '编辑学生档案' : '完善学生身份档案'}
            </h2>
            <p className="mt-1 text-xs text-[#6E6E73]">
              基础成绩由辅导员统一导入，学生无需填写；完善寝室信息即可开始申报材料。
            </p>
          </div>
          {!isMandatory && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
              aria-label="关闭弹窗"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">姓名</label>
              <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7]/70 border border-black/[0.05] text-sm text-[#1D1D1F]">
                {profile.name}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">学号</label>
              <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7]/70 border border-black/[0.05] text-sm font-mono tabular-nums text-[#1D1D1F]">
                {profile.studentId}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">专业班级</label>
            <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7]/70 border border-black/[0.05] text-sm text-[#1D1D1F]">
              {profile.majorClass}
              {profile.college ? <span className="text-[#86868B]"> · {profile.college}</span> : null}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                寝室号
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={dormitory}
                onChange={(e) => setDormitory(e.target.value)}
                placeholder="例如：天都苑3栋 412"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm text-[#1D1D1F] outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                测评学年
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="select-clean cursor-pointer w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm text-[#1D1D1F] outline-none transition-all"
              >
                <option value="2026-2027">2026-2027 学年</option>
                <option value="2025-2026">2025-2026 学年</option>
                <option value="2024-2025">2024-2025 学年</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-black/[0.06]">
            <div className="text-xs font-medium text-[#6E6E73] mb-3">四维基础成绩说明</div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F5F5F7] px-3.5 py-3">
                <div className="text-[11px] text-[#6E6E73]">德育素质（15%）</div>
                <div className="mt-1 font-mono font-medium text-[#1D1D1F]">固定 60 分</div>
              </div>
              <div className="rounded-xl bg-[#F5F5F7] px-3.5 py-3">
                <div className="text-[11px] text-[#6E6E73]">能力素质（15%）</div>
                <div className="mt-1 font-mono font-medium text-[#1D1D1F]">固定 60 分</div>
              </div>
              <div className="rounded-xl bg-[#F5F5F7] px-3.5 py-3">
                <div className="text-[11px] text-[#6E6E73]">智育素质（65%）</div>
                <div className="mt-1 font-mono font-medium text-[#D97706]">待辅导员导入</div>
                <div className="mt-1 text-[10px] leading-relaxed text-[#86868B]">
                  取学年学业平均成绩
                </div>
              </div>
              <div className="rounded-xl bg-[#F5F5F7] px-3.5 py-3">
                <div className="text-[11px] text-[#6E6E73]">体育素质（5%）</div>
                <div className="mt-1 font-mono font-medium text-[#D97706]">待辅导员导入</div>
                <div className="mt-1 text-[10px] leading-relaxed text-[#86868B]">
                  取体质健康测试成绩
                </div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#DC2626] font-medium" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            {!isMandatory && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-full text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
              >
                取消
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] disabled:opacity-60 transition-all apple-ease cursor-pointer"
            >
              {saving ? '正在保存...' : existingProfile ? '保存并更新' : '进入测评面板'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
