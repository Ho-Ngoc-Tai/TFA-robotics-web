export const USER_ROLES = {
  ADMIN: 'ADMIN',
  LEAD: 'LEAD',
  TA: 'TA',
  PARENT: 'PARENT',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const TEACHER_STATUS = {
  ONBOARDING: 'ONBOARDING',
  SHADOWING: 'SHADOWING',
  MOCK_TEACH: 'MOCK_TEACH',
  ACTIVE: 'ACTIVE',
  RESIGNING: 'RESIGNING',
  INACTIVE: 'INACTIVE',
} as const;

export type TeacherStatus = (typeof TEACHER_STATUS)[keyof typeof TEACHER_STATUS];

export const PENALTY_CALC_MODE = {
  FIXED_AMOUNT: 'FIXED_AMOUNT',
  PERCENT_OF_SHIFT: 'PERCENT_OF_SHIFT',
} as const;

export type PenaltyCalcMode = (typeof PENALTY_CALC_MODE)[keyof typeof PENALTY_CALC_MODE];

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AuthUser {
  id: string;
  phone: string;
  fullName: string;
  role: UserRole;
  branchId: string | null;
}
