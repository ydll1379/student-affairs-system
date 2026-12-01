
const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ||
  'https://hlg-d4gw1lc028cf6be84-1534681359.ap-shanghai.app.tcloudbase.com/zct-api';

const TOKEN_KEY = 'zct_token';

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore private mode */
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

interface Envelope {
  ok?: boolean;
  code?: string;
  error?: string;
  data?: unknown;
}

async function call<T>(action: string, data: Record<string, unknown> = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 20000);
  try {
    res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, token: token || undefined, data }),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('NETWORK', '网络连接失败或请求超时，请稍后重试', 0);
  } finally {
    window.clearTimeout(timer);
  }

  let payload: Envelope;
  try {
    payload = (await res.json()) as Envelope;
  } catch {
    throw new ApiError('BAD_RESPONSE', '服务返回异常，请稍后重试', res.status);
  }

  if (!res.ok || !payload.ok) {
    throw new ApiError(payload.code || 'ERROR', payload.error || '服务异常，请稍后重试', res.status);
  }
  return payload.data as T;
}

export interface ApiProfile {
  uid: string;
  name: string;
  studentId: string;
  majorClass: string;
  college: string;
  major: string;
  dormitory: string;
  academicYear: string;
  intellectualBase: number | null;
  physicalBase: number | null;
  abilityBase: number;
  baseScoresVerified: boolean;
  profileCompleted: boolean;
}

export interface ApiCounselor {
  username: string;
  name: string;
  mustChange: boolean;
  classes?: string[];
  role?: 'admin' | 'counselor';
}

export interface ApiSubmission {
  id: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  majorClass: string;
  dimension: 'moral' | 'intellectual' | 'physical' | 'ability';
  ruleCode: string;
  ruleLabel: string;
  academicYear: string;
  title: string;
  description: string;
  points: number;
  proofFileName: string;
  proofFileId: string;
  proofImageData?: string;
  hasProof: boolean;
  status: 'pending' | 'approved' | 'rejected';
  reviewComment: string;
  reviewedBy: string;
  createdAt: string;
  updatedAt: string;
}

export const api = {
  loginStudent(studentNo: string, idSuffix: string) {
    return call<{ token: string; role: 'student'; profile: ApiProfile }>('login', {
      studentNo,
      idSuffix,
    });
  },

  loginCounselor(username: string, password: string) {
    return call<{ token: string; role: 'admin' | 'counselor'; counselor: ApiCounselor }>(
      'counselorLogin',
      { username, password }
    );
  },

  me() {
    return call<{ role: 'student'; profile: ApiProfile } | { role: 'admin' | 'counselor'; counselor: ApiCounselor }>('me');
  },

  logout() {
    return call<{ ok: boolean }>('logout').catch(() => ({ ok: true }));
  },

  changePassword(oldPassword: string, newPassword: string) {
    return call<{ ok: boolean }>('changePassword', { oldPassword, newPassword });
  },

  saveProfile(input: {
    dormitory: string;
    academicYear: string;
  }) {
    return call<{ profile: ApiProfile }>('saveProfile', input);
  },

  mySubmissions() {
    return call<{ list: ApiSubmission[] }>('mySubmissions');
  },

  createSubmission(input: {
    dimension: string;
    ruleCode: string;
    ruleLabel: string;
    academicYear: string;
    title: string;
    description: string;
    points: number;
    proofBase64?: string;
    proofFileId?: string;
    proofFileName?: string;
  }) {
    return call<{ submission: ApiSubmission }>('createSubmission', input);
  },

  uploadProofChunk(input: {
    uploadId: string;
    index: number;
    total: number;
    fileName: string;
    data: string;
  }) {
    return call<{ ok: boolean; index: number; total: number }>('uploadProofChunk', input);
  },

  finishProofUpload(input: { uploadId: string; total: number; fileName: string }) {
    return call<{ fileId: string; fileName: string }>('finishProofUpload', input);
  },

  updateSubmission(input: {
    id: string;
    dimension: string;
    ruleCode: string;
    ruleLabel: string;
    academicYear: string;
    title: string;
    description: string;
    points: number;
    proofBase64?: string;
    proofFileId?: string;
    proofFileName?: string;
    proofRemoved?: boolean;
  }) {
    return call<{ submission: ApiSubmission }>('updateSubmission', input);
  },

  deleteSubmission(id: string) {
    return call<{ ok: boolean }>('deleteSubmission', { id });
  },

  getProof(id: string) {
    return call<{ url: string; fileName: string }>('getProof', { id });
  },

  counselorData() {
    return call<{
      year: string;
      students: ApiProfile[];
      submissions: ApiSubmission[];
      scope?: string[] | null;
    }>('counselorData');
  },

  reviewSubmission(id: string, status: 'approved' | 'rejected' | 'pending', points: number, comment: string) {
    return call<{ submission: ApiSubmission }>('reviewSubmission', { id, status, points, comment });
  },

  setBaseScores(studentId: string, intellectualBase: number, physicalBase: number) {
    return call<{ ok: boolean }>('setBaseScores', {
      studentId,
      intellectualBase,
      physicalBase,
    });
  },

  importBaseScores(
    rows: { studentId: string; intellectualBase?: number; physicalBase?: number }[]
  ) {
    return call<{
      updated: number;
      skipped: number;
      errors: { studentId: string; message: string }[];
    }>('importBaseScores', { rows });
  },

  listCounselors() {
    return call<{ list: {
        username: string;
        name: string;
        role: 'admin' | 'counselor';
        classes?: string[];
        createdAt: string;
      }[] }>(
      'listCounselors'
    );
  },

  addCounselor(username: string, name: string, password: string, classes: string[]) {
    return call<{ username: string }>('addCounselor', { username, name, password, classes });
  },

  setCounselorClasses(username: string, classes: string[]) {
    return call<{ ok: boolean; classes: string[] }>('setCounselorClasses', {
      username,
      classes,
    });
  },

  removeCounselor(username: string) {
    return call<{ ok: boolean }>('removeCounselor', { username });
  },
};
