import { useCallback, useEffect, useMemo, useState } from 'react';
import { PortalPage } from './components/PortalPage';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { CounselorWorkbench } from './components/CounselorWorkbench';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingModal } from './components/OnboardingModal';
import { RulesReferenceView } from './components/RulesReferenceView';
import { ScoreDashboard } from './components/ScoreDashboard';
import { SubmissionDrawer } from './components/SubmissionDrawer';
import { SubmissionsList } from './components/SubmissionsList';
import { TopNavBar } from './components/TopNavBar';
import {
  api,
  clearToken,
  getToken,
  setToken,
  type ApiProfile,
  type ApiSubmission,
} from './lib/api';
import { calculateEvaluation } from './lib/rulesEngine';
import type {
  BonusSubmission,
  CounselorAdmin,
  EvaluationDimension,
  NavTab,
  StudentProfile,
} from './types/evaluation';

type Session =
  | { role: 'student'; profile: StudentProfile }
  | {
      role: 'admin' | 'counselor';
      counselor: {
        username: string;
        name: string;
        mustChange: boolean;
        classes?: string[];
      };
    };

function mapProfile(p: ApiProfile): StudentProfile {
  return {
    uid: p.uid,
    name: p.name,
    studentId: p.studentId,
    majorClass: p.majorClass,
    college: p.college,
    major: p.major,
    dormitory: p.dormitory,
    academicYear: p.academicYear,
    intellectualBase: p.intellectualBase,
    physicalBase: p.physicalBase,
    abilityBase: p.abilityBase,
    baseScoresVerified: p.baseScoresVerified,
    profileCompleted: p.profileCompleted,
  };
}

function mapSubmission(s: ApiSubmission): BonusSubmission {
  return {
    id: s.id,
    studentUid: s.studentUid,
    studentName: s.studentName,
    studentId: s.studentId,
    majorClass: s.majorClass,
    dimension: s.dimension,
    ruleCode: s.ruleCode,
    ruleLabel: s.ruleLabel,
    academicYear: s.academicYear,
    title: s.title,
    description: s.description,
    points: s.points,
    proofImageData: s.proofImageData || '',
    proofFileName: s.proofFileName,
    proofFileId: s.proofFileId,
    hasProof: s.hasProof,
    status: s.status,
    reviewComment: s.reviewComment,
    reviewedBy: s.reviewedBy,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

function MainApp({ mode }: { mode: 'portal' | 'comprehensive' }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [submissions, setSubmissions] = useState<BonusSubmission[]>([]);
  const [submissionsLoaded, setSubmissionsLoaded] = useState(false);

  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<BonusSubmission[]>([]);
  const [counselors, setCounselors] = useState<CounselorAdmin[]>([]);
  const [counselorYear, setCounselorYear] = useState('2026-2027');
  const [counselorLoaded, setCounselorLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerDimension, setDrawerDimension] = useState<EvaluationDimension>('moral');
  const [drawerRuleCode, setDrawerRuleCode] = useState<string | undefined>(undefined);
  const [editingSubmission, setEditingSubmission] = useState<BonusSubmission | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3600);
  }, []);

  useEffect(() => {
    let alive = true;
    if (!getToken()) {
      setReady(true);
      return;
    }
    api
      .me()
      .then((res) => {
        if (!alive) return;
        if (res.role === 'student') {
          setSession({ role: 'student', profile: mapProfile(res.profile) });
        } else {
          setSession({ role: res.role, counselor: res.counselor });
          setActiveTab('counselor');
        }
      })
      .catch(() => {
        clearToken();
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (mode !== 'portal' && !session) {
      const timer = window.setTimeout(() => {
        window.location.replace('./index.html?login=1');
      }, 600);
      return () => window.clearTimeout(timer);
    }
  }, [ready, session, mode]);

  const studentProfile = session?.role === 'student' ? session.profile : null;
  const profileCompleted = Boolean(studentProfile?.profileCompleted);

  const refreshStudentSubmissions = useCallback(async () => {
    setSubmissionsLoaded(false);
    try {
      const res = await api.mySubmissions();
      setSubmissions(res.list.map(mapSubmission));
    } catch (err) {
      showToast(err instanceof Error ? err.message : '申报记录加载失败');
    } finally {
      setSubmissionsLoaded(true);
    }
  }, [showToast]);

  useEffect(() => {
    if (!ready || !studentProfile) return;
    if (!studentProfile.profileCompleted) {
      setSubmissions([]);
      setSubmissionsLoaded(true);
      return;
    }
    void refreshStudentSubmissions();
  }, [ready, studentProfile, refreshStudentSubmissions]);

  const loadCounselorData = useCallback(async () => {
    try {
      const [data, accounts] = await Promise.all([api.counselorData(), api.listCounselors()]);
      setStudents(data.students.map(mapProfile));
      setAllSubmissions(data.submissions.map(mapSubmission));
      setCounselorYear(data.year);
      setCounselors(
        accounts.list.map((a) => ({
          username: a.username,
          name: a.name,
          role: a.role,
          classes: a.classes,
          createdAt: a.createdAt,
        }))
      );
      setCounselorLoaded(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '审核数据加载失败');
    }
  }, [showToast]);

  useEffect(() => {
    if (!ready || !session || session.role === 'student') return;
    if (session.counselor.mustChange) return;
    void loadCounselorData();
  }, [ready, session, loadCounselorData]);

  const handleStudentLogin = async (studentNo: string, idSuffix: string) => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const res = await api.loginStudent(studentNo, idSuffix);
      setToken(res.token);
      setSession({ role: 'student', profile: mapProfile(res.profile) });
      setActiveTab('overview');
      showToast(`欢迎回来，${res.profile.name}`);
      if (new URLSearchParams(window.location.search).get('next') === 'portal') {
        window.location.href = './index.html';
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '登录失败，请重试。');
    } finally {
      setSigningIn(false);
    }
  };

  const handleCounselorLogin = async (username: string, password: string) => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const res = await api.loginCounselor(username, password);
      setToken(res.token);
      setSession({ role: res.role, counselor: res.counselor });
      setActiveTab('counselor');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '登录失败，请重试。');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await api.logout();
    clearToken();
    setSession(null);
    setSubmissions([]);
    setStudents([]);
    setAllSubmissions([]);
    setCounselors([]);
    setCounselorLoaded(false);
    setActiveTab('overview');
    setProfileModalOpen(false);
    setDrawerOpen(false);
    setEditingSubmission(null);
    window.location.replace('./index.html?login=1');
  };

  const openSubmitDrawer = (dimension: EvaluationDimension = 'moral', ruleCode?: string) => {
    setEditingSubmission(null);
    setDrawerDimension(dimension);
    setDrawerRuleCode(ruleCode);
    setDrawerOpen(true);
  };

  const handleEditSubmission = async (item: BonusSubmission) => {
    let next = item;
    if (item.hasProof && !item.proofImageData) {
      try {
        const proof = await api.getProof(item.id);
        next = { ...item, proofImageData: proof.url, proofFileName: proof.fileName || item.proofFileName };
      } catch {
        showToast('原凭证加载失败，如需修改请重新上传');
      }
    }
    setEditingSubmission(next);
    setDrawerOpen(true);
  };

  const evaluation = useMemo(() => {
    if (!studentProfile) return null;
    return calculateEvaluation(studentProfile, submissions);
  }, [studentProfile, submissions]);

  const pendingAuditCount = useMemo(
    () => allSubmissions.filter((s) => s.status === 'pending').length,
    [allSubmissions]
  );

  const allClasses = useMemo(
    () => Array.from(new Set(students.map((s) => s.majorClass).filter(Boolean))).sort(),
    [students]
  );

  const isCounselor = session?.role === 'admin' || session?.role === 'counselor';

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F5F5F7]">
        <div className="h-16 bg-white/80 border-b border-black/[0.06]" />
        <div className="max-w-[1200px] mx-auto px-6 py-12 space-y-6 animate-pulse">
          <div className="h-8 w-64 bg-white rounded-xl" />
          <div className="h-56 w-full bg-white rounded-3xl" />
        </div>
      </div>
    );
  }

  if (mode === 'portal') {
    return (
      <PortalPage
        isAuthenticated={Boolean(session)}
        isCounselor={Boolean(isCounselor)}
        isAdmin={session?.role === 'admin'}
        profile={studentProfile}
        evaluation={evaluation}
        pendingAuditCount={isCounselor ? pendingAuditCount : submissions.filter((s) => s.status === 'pending').length}
        studentsCount={students.length}
        counselorName={session && session.role !== 'student' ? session.counselor.name : undefined}
        onSignOut={() => void handleSignOut()}
        onStudentLogin={(studentNo, idSuffix) => void handleStudentLogin(studentNo, idSuffix)}
        onCounselorLogin={(username, password) => void handleCounselorLogin(username, password)}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center px-6">
        <div className="bg-white rounded-3xl border border-black/[0.06] p-10 text-center max-w-md w-full">
          <div className="text-lg font-semibold tracking-tight">正在返回学工系统登录</div>
          <p className="mt-2 text-xs text-[#6E6E73]">
            综测系统不再单独提供登录页，请从学工系统统一登录。
          </p>
          <a
            href="./index.html?login=1"
            className="mt-6 inline-flex px-5 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED]"
          >
            返回学工系统登录
          </a>
        </div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col">
      <TopNavBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (!session && tab !== 'rules') {
            setActiveTab('overview');
            return;
          }
          setActiveTab(tab);
        }}
        isAuthenticated={Boolean(session)}
        isCounselor={Boolean(isCounselor)}
        pendingAuditCount={pendingAuditCount}
        onPrimaryAction={() => {
          if (!session) {
            setActiveTab('overview');
            return;
          }
          if (session.role === 'student') {
            if (!session.profile.profileCompleted) {
              setProfileModalOpen(true);
              return;
            }
            openSubmitDrawer('moral');
            return;
          }
          setActiveTab('counselor');
        }}
      />

      <main className="flex-1">
        {session!.role === 'student' ? (
          !session.profile.profileCompleted ? (
            <div className="max-w-[1200px] mx-auto px-6 py-16 text-center">
              <h1 className="text-2xl font-semibold text-[#1D1D1F]">欢迎使用综测系统</h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                {session.profile.name} 同学，请先补充寝室信息，即可查看得分与申报材料。
              </p>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="mt-6 px-6 py-2.5 rounded-full bg-[#0071E3] text-white text-xs font-medium hover:bg-[#0077ED] cursor-pointer"
              >
                完善学生档案
              </button>
              <OnboardingModal
                profile={session.profile}
                existingProfile={null}
                isMandatory={true}
                onSaved={(p) => {
                  setSession({ role: 'student', profile: p });
                  setProfileModalOpen(false);
                }}
                onClose={() => setProfileModalOpen(false)}
              />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && evaluation && (
                <ScoreDashboard
                  profile={session.profile}
                  submissions={submissions}
                  evaluation={evaluation}
                  userEmail=""
                  isCounselor={false}
                  onEditProfile={() => setProfileModalOpen(true)}
                  onSignOut={() => void handleSignOut()}
                  onOpenSubmit={openSubmitDrawer}
                  onGoToSubmissions={() => setActiveTab('submissions')}
                  onGoToCounselor={() => setActiveTab('counselor')}
                />
              )}

              {activeTab === 'submissions' && (
                <SubmissionsList
                  submissions={submissions}
                  loading={!submissionsLoaded}
                  onOpenNew={() => openSubmitDrawer('moral')}
                  onEditSubmission={(item) => void handleEditSubmission(item)}
                  onNotify={showToast}
                  onChanged={() => void refreshStudentSubmissions()}
                />
              )}

              {activeTab === 'rules' && (
                <RulesReferenceView
                  onQuickDeclare={(dim, code) => openSubmitDrawer(dim, code)}
                />
              )}
            </>
          )
        ) : session.counselor.mustChange ? (
          <div className="max-w-[1200px] mx-auto px-6 py-16">
            <div className="bg-white rounded-3xl border border-black/[0.06] p-10 text-center max-w-lg mx-auto">
              <h1 className="text-xl font-semibold text-[#1D1D1F]">请先修改初始密码</h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                为保障测评数据安全，首次登录必须设置新密码后才能进入审核工作台。
              </p>
            </div>
            <ChangePasswordModal
              name={session.counselor.name}
              mandatory={true}
              onDone={() => {
                setSession({
                  role: session.role,
                  counselor: { ...session.counselor, mustChange: false },
                });
                showToast('密码已更新');
              }}
              onClose={() => undefined}
            />
          </div>
        ) : (
          <>
            {activeTab === 'counselor' && (
              <CounselorWorkbench
                reviewer={{
                  username: session.counselor.username,
                  name: session.counselor.name,
                  role: session.role,
                }}
                students={students}
                allSubmissions={allSubmissions}
                counselors={counselors}
                allClasses={allClasses}
                onNotify={showToast}
                onRefresh={() => void loadCounselorData()}
              />
            )}
            {activeTab === 'rules' && (
              <RulesReferenceView />
            )}
          </>
        )}
      </main>

      <footer className="max-w-[1200px] w-full mx-auto px-6 py-8 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#86868B]">
        <span>综测系统</span>
        <div className="flex flex-wrap items-center gap-4">
          <span>
            数据存储于
            {typeof window !== 'undefined' && window.location.hostname === 'localhost'
              ? '本机 SQLite'
              : '腾讯云开发'}{' '}
            · {counselorYear} 学年
          </span>
          {session?.role === 'student' && (
            <span className="text-[#6E6E73]">已登录：{session.profile.name}</span>
          )}
          {session && session.role !== 'student' && (
            <div className="flex items-center gap-3">
              <ChangePasswordLauncher />
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="text-[#6E6E73] hover:text-[#DC2626] transition-colors"
              >
                退出登录
              </button>
            </div>
          )}
          {session?.role === 'student' && (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-[#6E6E73] hover:text-[#DC2626] transition-colors"
            >
              退出登录
            </button>
          )}
        </div>
      </footer>

      {profileModalOpen && session?.role === 'student' && session.profile.profileCompleted && (
        <OnboardingModal
          profile={session.profile}
          existingProfile={session.profile}
          isMandatory={false}
          onSaved={(p) => {
            setSession({ role: 'student', profile: p });
            setProfileModalOpen(false);
            showToast('学生档案已更新');
          }}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {drawerOpen && session?.role === 'student' && (
        <SubmissionDrawer
          profile={session.profile}
          existingSubmissions={submissions}
          initialDimension={drawerDimension}
          initialRuleCode={drawerRuleCode}
          editingSubmission={editingSubmission}
          onClose={() => {
            setDrawerOpen(false);
            setEditingSubmission(null);
          }}
          onSubmitted={(msg) => {
            showToast(msg);
            void refreshStudentSubmissions();
          }}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function ChangePasswordLauncher() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[#6E6E73] hover:text-[#0071E3] transition-colors"
      >
        修改密码
      </button>
      {open && (
        <ChangePasswordModal
          name="辅导员账号"
          mandatory={false}
          onDone={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export default function App({ mode = 'portal' }: { mode?: 'portal' | 'comprehensive' }) {
  return (
    <ErrorBoundary>
      <MainApp mode={mode} />
    </ErrorBoundary>
  );
}
