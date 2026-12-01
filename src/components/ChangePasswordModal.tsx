import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { api } from '../lib/api';

interface ChangePasswordModalProps {
  name: string;
  mandatory: boolean;
  onDone: () => void;
  onClose: () => void;
}

export function ChangePasswordModal({ name, mandatory, onDone, onClose }: ChangePasswordModalProps) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword !== confirm) {
      setErrorMsg('两次输入的新密码不一致。');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setErrorMsg('新密码至少 8 位，且需同时包含字母和数字。');
      return;
    }
    setSaving(true);
    try {
      await api.changePassword(oldPassword, newPassword);
      onDone();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '修改失败，请重试。');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl border border-black/[0.06] p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-black/[0.06]">
          <div>
            <h2 className="text-lg font-semibold text-[#1D1D1F]">设置新的登录密码</h2>
            <p className="mt-1 text-xs text-[#6E6E73]">
              {mandatory
                ? `${name}，首次登录请先修改初始密码。`
                : `${name}，修改后请牢记新密码。`}
            </p>
          </div>
          {!mandatory && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
              aria-label="关闭"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#1D1D1F] mb-1">原密码</label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm outline-none focus:ring-1 focus:ring-[#0071E3]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1D1D1F] mb-1">新密码</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="至少 8 位，含字母和数字"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm outline-none focus:ring-1 focus:ring-[#0071E3]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1D1D1F] mb-1">确认新密码</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] text-sm outline-none focus:ring-1 focus:ring-[#0071E3]"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-[#DC2626] font-medium" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{saving ? '保存中...' : '保存新密码'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
