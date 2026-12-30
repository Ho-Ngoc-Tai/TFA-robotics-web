export enum UserRole {
  ADMIN = 'ADMIN',
  LEAD = 'LEAD',
  TA = 'TA',
  PARENT = 'PARENT',
}

export enum TeacherStatus {
  ONBOARDING = 'ONBOARDING',
  SHADOWING = 'SHADOWING',
  MOCK_TEACH = 'MOCK_TEACH',
  ACTIVE = 'ACTIVE',
  RESIGNING = 'RESIGNING',
  INACTIVE = 'INACTIVE',
}

export enum SessionStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum AssignmentRole {
  LEAD = 'LEAD',
  TA = 'TA',
  STANDBY = 'STANDBY',
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  SUBSTITUTED = 'SUBSTITUTED',
  REJECTED = 'REJECTED',
}

export enum AttendanceType {
  CHECK_IN = 'CHECK_IN',
  CHECK_OUT = 'CHECK_OUT',
}

export enum ChecklistPhase {
  PRE_SESSION = 'PRE_SESSION',
  POST_SESSION = 'POST_SESSION',
}

export enum MediaType {
  PHOTO = 'PHOTO',
  VIDEO = 'VIDEO',
}

export enum MediaVisibility {
  INTERNAL = 'INTERNAL',
  PARENT_APPROVED = 'PARENT_APPROVED',
}

export enum PenaltyCalcMode {
  FIXED_AMOUNT = 'FIXED_AMOUNT',
  PERCENT_OF_SHIFT = 'PERCENT_OF_SHIFT',
}

export enum AdjustmentType {
  BONUS_SUBSTITUTE = 'BONUS_SUBSTITUTE',
  BONUS_REFERRAL = 'BONUS_REFERRAL',
  ALLOWANCE_STANDBY = 'ALLOWANCE_STANDBY',
  PENALTY_LATE = 'PENALTY_LATE',
  PENALTY_ABSENT = 'PENALTY_ABSENT',
  PENALTY_SAFETY_PRIVACY = 'PENALTY_SAFETY_PRIVACY',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
}

export const ACCESS_COOKIE_NAME = 'tfa_access_token';
export const REFRESH_COOKIE_NAME = 'tfa_refresh_token';
