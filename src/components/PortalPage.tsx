import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Layers,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { DualEvaluationResult, StudentProfile } from '../types/evaluation';
import { SchoolBrand } from './brand/SchoolBrand';

interface PortalPageProps {
  isAuthenticated: boolean;
  isCounselor: boolean;
  isAdmin: boolean;
  profile: StudentProfile | null;
  evaluation: DualEvaluationResult | null;
  pendingAuditCount: number;
  studentsCount: number;
  counselorName?: string;
  onSignOut: () => void;
  onStudentLogin: (studentNo: string, idSuffix: string) => void;
  onCounselorLogin: (username: string, password: string) => void;
  signingIn: boolean;
  authError: string | null;
}

export function PortalPage({
  isAuthenticated,
  isCounselor,
  isAdmin,
  profile,
  evaluation,
  pendingAuditCount,
  studentsCount,
  counselorName,
  onSignOut,
  onStudentLogin,
  onCounselorLogin,
  signingIn,
  authError,
}: PortalPageProps) {
  const [loginOpen, setLoginOpen] = useState(
    () => new URLSearchParams(window.location.search).get('login') === '1'
  );
  const [loginMode, setLoginMode] = useState<'student' | 'counselor'>('student');
  const [studentNo, setStudentNo] = useState('');
  const [idSuffix, setIdSuffix] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      setLoginOpen(false);
      setLoginError(null);
    }
  }, [isAuthenticated]);

  const displayName = isCounselor ? counselorName || '辅导员' : profile?.name || '';
  const evalTotal =
    evaluation?.official.isComplete ? evaluation.official.totalScore.toFixed(2) : '待核算';

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col">
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-[1200px] mx-auto px-6 h-20 flex items-center justify-between gap-6">
          <a href="./index.html" className="min-w-0 hover:opacity-85 transition-opacity">
            <SchoolBrand title="学工系统" />
          </a>
          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <>
                <span className="hidden sm:inline max-w-[140px] truncate text-xs font-medium text-[#6E6E73]">
                  {displayName}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5F5F7] text-[#1D1D1F] text-xs font-medium hover:bg-black/[0.06] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  退出
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                登录账号
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8 sm:py-10 space-y-8">
        <section className="bg-white rounded-3xl border border-black/[0.06]">
          <div className="p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0071E3]/[0.07] px-3 py-1.5 text-[11px] font-medium text-[#0071E3]">
                <Sparkles className="w-3.5 h-3.5" />
                合肥理工学院 · 学生工作系统
              </div>
              <h1 className="mt-4 text-4xl sm:text-[42px] font-semibold tracking-tight leading-[1.12]">
                学工系统
              </h1>
              <p className="mt-3 text-[15px] leading-[1.65] text-[#6E6E73] max-w-[48ch]">
                集中承载学生日常评定与学工事务办理。现已上线「综合素质测评」，其他学工模块将陆续接入。
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F7] px-3.5 py-2 text-xs text-[#1D1D1F]">
                    {isCounselor ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5 text-[#0071E3]" />
                    )}
                    <span>
                      当前身份：
                      <strong className="font-semibold">
                        {isCounselor ? `教师端 · ${displayName}` : `学生端 · ${displayName}`}
                      </strong>
                      {isAdmin && <span className="ml-2 text-[#6E6E73]">主管理员</span>}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className="btn-primary-pill"
                  >
                    <LogIn className="w-4 h-4" />
                    选择身份登录
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 lg:border-l lg:border-black/[0.06] lg:pl-10 pt-6 lg:pt-0 border-t lg:border-t-0 border-black/[0.06]">
              <div className="divide-y divide-black/[0.06]">
                <div className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#16A34A]">01 · 已上线</div>
                    <div className="mt-0.5 text-[15px] font-semibold">综合素质测评</div>
                    <div className="mt-0.5 text-xs text-[#6E6E73] truncate">
                      {isAuthenticated && !isCounselor && evaluation
                        ? `当前正式总分 ${evaluation.official.isComplete ? evaluation.official.totalScore.toFixed(2) : '待核算'} · ${pendingAuditCount} 项待审核`
                        : isAuthenticated && isCounselor
                          ? `教师工作台 · ${pendingAuditCount} 份材料待审核 · ${studentsCount} 人已建档`
                          : '四维加权算分 · 材料时间线 · 在线申报与核验'}
                    </div>
                  </div>
                  <a href="./evaluation.html" aria-label="进入综测系统">
                    <ArrowRight className="w-4 h-4 text-[#86868B]" />
                  </a>
                </div>

                <div className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#D97706]">02 · 扩展预留</div>
                    <div className="mt-0.5 text-[15px] font-semibold">更多学工模块</div>
                    <div className="mt-0.5 text-xs text-[#6E6E73] truncate">
                      国家助学金 · 勤工助学 · 资助育人
                    </div>
                  </div>
                  <Clock className="w-4 h-4 text-[#D97706]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {isAuthenticated && isCounselor ? '教师 / 辅导员审核入口' : '学工业务模块'}
            </h2>
            <p className="mt-1 text-sm text-[#6E6E73]">
              {isAuthenticated && isCounselor
                ? '当前处于教师工作空间，仅展示审核队列、基础数据与名单管理。'
                : '点击「综合素质测评」直接办理；更多资助模块陆续接入。'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <a
              href="./evaluation.html"
              className="lg:col-span-8 bg-white rounded-3xl border border-black/[0.06] p-7 sm:p-8 flex flex-col justify-between gap-6 hover:border-[#0071E3]/30 hover:shadow-[0_16px_40px_-24px_rgba(0,113,227,0.35)] transition-all apple-ease group"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs font-medium">
                    <span className="font-mono tabular-nums text-[#0071E3]">01</span>
                    <span className="text-[#D2D2D7]">·</span>
                    <span className="inline-flex items-center gap-1.5 text-[#16A34A]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      已上线
                    </span>
                  </div>
                  <Calculator className="w-4 h-4 text-[#0071E3]" />
                </div>
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight">综合素质测评</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#6E6E73] max-w-[62ch]">
                    依据四维加权规则实时算分，支持材料申报、凭证时间线与辅导员审核；正式总分自动核算。
                  </p>
                </div>
                <div className="pt-5 border-t border-black/[0.06] grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <Stat label="德育素质" value="15%" />
                  <Stat label="智育素质" value="65%" />
                  <Stat label="体育素质" value="5%" />
                  <Stat label="能力素质" value="15%" />
                </div>
              </div>
              <div className="pt-5 border-t border-black/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-[#6E6E73]">
                  <span>得分总览</span>
                  <span className="text-[#D2D2D7]">·</span>
                  <span>材料申报</span>
                  <span className="text-[#D2D2D7]">·</span>
                  <span>测评细则</span>
                </div>
                <span className="btn-primary-pill w-full sm:w-auto sm:min-w-[170px]">
                  {isCounselor ? '进入综测审核台' : '进入综测系统'}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </a>

            <div className="lg:col-span-4 relative overflow-hidden bg-white/70 rounded-3xl border border-dashed border-black/[0.14] p-7 flex flex-col justify-between gap-6">
              <div className="relative space-y-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#D97706]">
                  <span className="font-mono tabular-nums">02</span>
                  <span className="text-[#D2D2D7]">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    扩展预留
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">更多学工模块</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#6E6E73]">
                    为后续学工数字化服务预留的标准化卡位，共享统一账号与档案底座。
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['国家助学金', '勤工助学', '资助育人'].map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[10px] text-[#86868B]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-black/[0.06] flex items-center justify-between text-xs font-medium text-[#D97706]">
                <span>后续接入</span>
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-[1200px] w-full mx-auto px-6 py-8 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#86868B]">
        <span>合肥理工学院 · 学工系统</span>
        <span>
          数据存储于{typeof window !== 'undefined' && window.location.hostname === 'localhost' ? '本机 SQLite' : '腾讯云开发'} ·
          2026-2027 学年
        </span>
      </footer>

      {loginOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLoginOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white rounded-3xl border border-black/[0.08] p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold tracking-tight">登录学工系统</h3>
                <p className="mt-1 text-xs text-[#6E6E73]">
                  学生端与教师 / 辅导员端工作空间相互隔离；登录后自动返回工作台。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-black/[0.08] flex items-center justify-center text-[#6E6E73] cursor-pointer shrink-0"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setLoginError(null);
                if (loginMode === 'student') {
                  const no = studentNo.trim();
                  const suffix = idSuffix.trim().toUpperCase();
                  if (!/^\d{4,30}$/.test(no)) {
                    setLoginError('请输入正确的学号');
                    return;
                  }
                  if (!/^[0-9X]{6}$/.test(suffix)) {
                    setLoginError('请输入身份证后六位（含 X 请大写）');
                    return;
                  }
                  onStudentLogin(no, suffix);
                } else {
                  if (!username.trim() || !password) {
                    setLoginError('请输入辅导员账号和密码');
                    return;
                  }
                  onCounselorLogin(username.trim(), password);
                }
              }}
              className="space-y-4"
            >
              <div className="inline-flex items-center gap-1 p-1 bg-[#F5F5F7] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('student');
                    setLoginError(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    loginMode === 'student'
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  学生登录
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('counselor');
                    setLoginError(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    loginMode === 'counselor'
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  辅导员登录
                </button>
              </div>

              {loginMode === 'student' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">学号</label>
                    <input
                      value={studentNo}
                      onChange={(e) => setStudentNo(e.target.value)}
                      placeholder="例如：2026210369"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                      身份证号码后六位
                    </label>
                    <input
                      value={idSuffix}
                      onChange={(e) => setIdSuffix(e.target.value)}
                      placeholder="证件号后 6 位"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm outline-none transition-all"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">
                      辅导员账号
                    </label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="例如：T001"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1D1D1F] mb-1.5">密码</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入密码"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white text-sm outline-none transition-all"
                    />
                  </div>
                </>
              )}

              {(loginError || authError) && (
                <p className="text-xs font-medium text-[#DC2626]" role="alert">
                  {loginError || authError}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="w-full px-5 py-3 rounded-full bg-[#0071E3] text-white text-sm font-medium hover:bg-[#0077ED] disabled:opacity-60 transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>{signingIn ? '正在验证...' : '登录学工系统'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] leading-relaxed text-[#86868B]">
                登录成功后直接进入学工工作台；学生端与教师端权限相互隔离。
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'green' | 'amber';
}) {
  const color =
    tone === 'green' ? 'text-[#16A34A]' : tone === 'amber' ? 'text-[#D97706]' : 'text-[#1D1D1F]';
  return (
    <div>
      <div className="text-xs text-[#6E6E73]">{label}</div>
      <div className={`mt-1 text-base sm:text-lg font-semibold tabular-nums whitespace-nowrap ${color}`}>{value}</div>
    </div>
  );
}
