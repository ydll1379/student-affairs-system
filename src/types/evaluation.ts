export type EvaluationDimension = 'moral' | 'intellectual' | 'physical' | 'ability';

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export type NavTab = 'overview' | 'submissions' | 'rules' | 'counselor';

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  UID_MAX: 128,
  NAME_MAX: 40,
  STUDENT_ID_MIN: 4,
  STUDENT_ID_MAX: 30,
  MAJOR_CLASS_MAX: 60,
  DORMITORY_MAX: 40,
  ACADEMIC_YEAR_MIN: 4,
  ACADEMIC_YEAR_MAX: 20,
  RULE_CODE_MAX: 60,
  RULE_LABEL_MAX: 80,
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 400,
  PROOF_IMAGE_MAX: 350000,
  PROOF_FILENAME_MAX: 120,
  REVIEW_COMMENT_MAX: 300,
  POINTS_MIN: -40,
  POINTS_MAX: 50,
} as const;

export interface StudentProfile {
  uid: string;
  name: string;
  studentId: string;
  majorClass: string;
  college?: string;
  major?: string;
  dormitory: string;
  academicYear: string;
  intellectualBase: number | null;
  physicalBase: number | null;
  abilityBase: number;
  baseScoresVerified: boolean;
  profileCompleted?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BonusSubmission {
  id: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  majorClass: string;
  dimension: EvaluationDimension;
  ruleCode: string;
  ruleLabel: string;
  academicYear: string;
  title: string;
  description: string;
  points: number;
  proofImageData: string;
  proofFileName: string;
  proofFileId?: string;
  hasProof?: boolean;
  status: SubmissionStatus;
  reviewComment: string;
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CounselorAdmin {
  username: string;
  name: string;
  role: 'admin' | 'counselor';
  classes?: string[];
  createdAt?: string;
}

export interface RuleDefinition {
  code: string;
  dimension: EvaluationDimension;
  clauseIndex: string;
  label: string;
  shortLabel: string;
  defaultPoints: number;
  allowCustomPoints: boolean;
  minPoints: number;
  maxPoints: number;
  ruleHint: string;
  requiresProof: boolean;
}

export interface MoralClauseBreakdown {
  baseScore: number;
  dormRaw: number;
  dormEffective: number;
  dormActiveTitle: string | null;
  dormDeduplicatedCount: number;
  commendRaw: number;
  commendEffective: number;
  commendActiveTitle: string | null;
  commendDeduplicatedCount: number;
  practiceBaseEffective: number;
  practiceAwardRaw: number;
  practiceAwardEffective: number;
  practiceDeduplicatedCount: number;
  volunteerRegularRaw: number;
  volunteerRegularEffective: number;
  volunteerOutstandingRaw: number;
  volunteerTotalEffective: number;
  otherAdjustmentEffective: number;
  rawTotal: number;
  cappedTotal: number;
}

export interface DimensionResult {
  dimension: EvaluationDimension;
  label: string;
  weight: number;
  baseScore: number;
  /** 基础分是否已由辅导员导入；未导入时 baseScore/cappedScore 仅占位 */
  baseReady: boolean;
  bonusRaw: number;
  rawTotal: number;
  cappedScore: number;
  weightedScore: number;
  itemCount: number;
}

export interface EvaluationSnapshot {
  totalScore: number;
  /** 智育、体育基础分均已导入时才能核算正式总分 */
  isComplete: boolean;
  moral: DimensionResult;
  intellectual: DimensionResult;
  physical: DimensionResult;
  ability: DimensionResult;
  moralBreakdown: MoralClauseBreakdown;
}

export interface DualEvaluationResult {
  official: EvaluationSnapshot;
  projected: EvaluationSnapshot;
  pendingDelta: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}
