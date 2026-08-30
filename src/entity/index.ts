/**
 * Center Management System — Mobile
 * Data entity interfaces — copied from desktop and adapted for mobile.
 */

export type Gender = 'male' | 'female' | 'other';
export type StudentGroupStatus = 'active' | 'transferred' | 'withdrawn' | 'completed';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'mobile_wallet' | 'other';
export type PaymentStatus = 'COMPLETED' | 'DEFERRED' | 'OVERDUE' | 'CANCELLED';
export type WalletTransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'PAYMENT_DEDUCTION' | 'REFUND' | 'OVERPAYMENT';
export type InstallmentPlanStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type InstallmentStatus = 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE';
export type ExpenseCategory =
  | 'rent' | 'electricity' | 'internet' | 'teacher_salary'
  | 'revenue_share_settlement' | 'staff_salary' | 'cleaning'
  | 'maintenance' | 'supplies' | 'other';
export type ExamResultStatus = 'pass' | 'fail' | 'absent' | 'pending';
export type GroupBillingType = 'monthly' | 'per_session';
export type OfferApplicationMode = 'one_time' | 'recurring_monthly';
export type OfferDiscountType = 'percentage' | 'fixed_amount';
export type OfferAssignmentStatus = 'active' | 'cancelled' | 'suspended';
export type StudentBillingCycleStatus = 'unpaid' | 'partially_paid' | 'paid';
export type BillingAdjustmentType = 'refund' | 'void' | 'adjustment' | 'correction';
export type TeacherSalaryType = 'fixed' | 'per_session' | 'revenue_share';
export type TeacherSettlementFrequency = 'every_8_sessions' | 'weekly' | 'biweekly' | 'monthly' | 'manual';
export type TeacherPayrollStatus = 'pending' | 'partial' | 'paid';
export type TeacherRevenueShareSettlementStatus = 'pending' | 'paid' | 'cancelled' | 'open' | 'eligible' | 'partially_paid' | 'closed';
export type NotificationType = 'unpaid_fees' | 'excessive_absence' | 'upcoming_exam' | 'full_group' | 'birthday' | 'system' | 'other';
export type ActivityAction = 'login' | 'logout' | 'create' | 'update' | 'delete' | 'payment' | 'attendance' | 'settings_change' | 'backup' | 'restore' | 'export' | 'import';
export type Theme = 'light' | 'dark';
export type ParentRelationship = 'father' | 'mother' | 'brother' | 'other';
export type AcademicLevel = 'elementary' | 'middle' | 'high';
export type QuizAttachmentType = 'pdf' | 'images';
export type QuizSource = 'manual' | 'auto_recitation';
export type SettlementOperationType = 'COLLECT' | 'DEPOSIT' | 'REFUND';
export type RoleName = 'admin' | 'manager' | 'receptionist' | 'teacher' | 'developer';

// ── Interfaces ─────────────────────────────────────────────────────────────────

export interface Timestamps {
  createdAt: string;
  updatedAt?: string;
}

export interface BranchScoped {
  branchId: number;
}

export interface Branch extends Timestamps {
  id: number;
  branchCode: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  isActive: boolean;
}

export interface Role {
  id: number;
  name: RoleName;
  description?: string | null;
  createdAt: string;
}

export interface User extends Timestamps {
  id: number;
  branchId?: number | null;
  roleId: number;
  username: string;
  passwordHash: string;
  fullName: string;
  isActive: boolean;
  lastLoginAt?: string | null;
}

export interface UserPublic {
  id: number;
  branchId?: number | null;
  roleId: number;
  roleName?: RoleName;
  username: string;
  fullName: string;
  isActive: boolean;
  lastLoginAt?: string | null;
}

export interface Student extends Timestamps, BranchScoped {
  id: number;
  studentCode: string;
  fullName: string;
  fullNameKey?: string | null;
  gender?: Gender | null;
  dateOfBirth?: string | null;
  school?: string | null;
  grade?: string | null;
  academicLevel?: AcademicLevel | null;
  parentName?: string | null;
  parentPhone?: string | null;
  parentRelationship?: ParentRelationship | null;
  parentRelationshipOther?: string | null;
  studentPhone?: string | null;
  email?: string | null;
  address?: string | null;
  registrationDate: string;
  notes?: string | null;
  profilePicturePath?: string | null;
  barcodeValue?: string | null;
  isActive: boolean;
  walletBalance: number;
  remainingAmount?: number;
  absenceCount?: number;
}

export interface Subject extends Timestamps, BranchScoped {
  id: number;
  name: string;
  description?: string | null;
  isActive: boolean;
}

export interface Classroom extends Timestamps, BranchScoped {
  id: number;
  name: string;
  capacity?: number | null;
  notes?: string | null;
  isActive: boolean;
}

export interface GroupAssignment {
  id?: number;
  groupId?: number;
  subjectId: number;
  subjectName?: string;
  teacherId: number;
  teacherName?: string;
  scheduleDays: string;
  startTime?: string | null;
  endTime?: string | null;
}

export interface Group extends Timestamps, BranchScoped {
  id: number;
  teacherId: number;
  subjectId: number;
  classroomId?: number | null;
  groupCode: string;
  name: string;
  academicLevel?: AcademicLevel | null;
  grade?: string | null;
  maxStudents: number;
  monthlyFee: number;
  billingType: GroupBillingType;
  sessionPrice: number;
  scheduleDays: string;
  startTime?: string | null;
  endTime?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  academicYear?: string | null;
  isActive: boolean;
  assignments?: GroupAssignment[];
}

export interface StudentGroup extends Timestamps {
  id: number;
  studentId: number;
  groupId: number;
  enrolledAt: string;
  status: StudentGroupStatus;
  totalFees: number;
  discount: number;
  paidAmount: number;
  remainingAmount: number;
  notes?: string | null;
}

export interface Attendance extends Timestamps, BranchScoped {
  id: number;
  studentId: number;
  groupId: number;
  attendanceDate: string;
  status: AttendanceStatus;
  checkInTime?: string | null;
  notes?: string | null;
  recordedBy?: number | null;
  isCompensation?: boolean;
  homeGroupId?: number | null;
  compensatedInGroupId?: number | null;
}

export interface Payment extends Timestamps, BranchScoped {
  id: number;
  studentId: number;
  studentGroupId?: number | null;
  totalFees: number;
  discount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  notes?: string | null;
  collectedBy?: number | null;
  status: PaymentStatus;
  dueDate?: string | null;
  walletAmountUsed: number;
}

export interface Expense extends Timestamps, BranchScoped {
  id: number;
  expenseName: string;
  amount: number;
  expenseDate: string;
  category: ExpenseCategory;
  notes?: string | null;
  teacherId?: number | null;
  createdBy?: number | null;
}

export interface Exam extends Timestamps, BranchScoped {
  id: number;
  groupId: number;
  subjectId?: number | null;
  teacherId?: number | null;
  examName: string;
  examDate: string;
  fullMark: number;
  passMark?: number | null;
  notes?: string | null;
  createdBy?: number | null;
  groupName?: string;
  subjectName?: string;
}

export interface ExamResult extends Timestamps {
  id: number;
  examId: number;
  studentId: number;
  grade?: number | null;
  rank?: number | null;
  status: ExamResultStatus;
  notes?: string | null;
}

export interface ShortQuiz extends Timestamps, BranchScoped {
  id: number;
  groupId: number;
  subjectId?: number | null;
  quizName: string;
  quizDate: string;
  fullMark: number;
  passMark?: number | null;
  notes?: string | null;
  createdBy?: number | null;
  source?: QuizSource;
  syncAttendanceFromResults?: boolean;
  groupName?: string;
}

export interface ShortQuizResult extends Timestamps {
  id: number;
  quizId: number;
  studentId: number;
  grade?: number | null;
  rank?: number | null;
  status: ExamResultStatus;
  notes?: string | null;
}

export interface Notification {
  id: number;
  branchId?: number | null;
  userId?: number | null;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface Setting {
  id: number;
  branchId?: number | null;
  key: string;
  value?: string | null;
  updatedAt: string;
}

export interface WalletTransaction {
  id: number;
  branchId: number;
  studentId: number;
  type: WalletTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  relatedPaymentId?: number | null;
  description?: string | null;
  paymentMethod?: PaymentMethod | null;
  createdBy?: number | null;
  createdAt: string;
}

// ── DTOs ───────────────────────────────────────────────────────────────────────

export type CreateStudentDto = Omit<Student, 'id' | 'createdAt' | 'updatedAt' | 'barcodeValue' | 'studentCode'> & {
  barcodeValue?: string;
  studentCode?: string;
};
export type UpdateStudentDto = Partial<CreateStudentDto> & { id: number };
export type CreatePaymentDto = Omit<Payment, 'id' | 'createdAt' | 'updatedAt' | 'remainingAmount' | 'status'>;
export type CreateAttendanceDto = Omit<Attendance, 'id' | 'createdAt' | 'updatedAt'>;

// ── Setting Keys ───────────────────────────────────────────────────────────────

export const SETTING_KEYS = {
  CENTER_NAME:          'center_name',
  LOGO_PATH:            'logo_path',
  ACADEMIC_YEAR:        'academic_year',
  THEME:                'theme',
  LANGUAGE:             'language',
  CURRENCY:             'currency',
  ABSENCE_THRESHOLD:    'absence_threshold',
  RECEIPT_PREFIX:       'receipt_prefix',
  STUDENT_CODE_PREFIX:  'student_code_prefix',
  GROUP_CODE_PREFIX:    'group_code_prefix',
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];

// ── View/Aggregate Types ───────────────────────────────────────────────────────

export interface GroupCurrentStudents {
  groupId: number;
  branchId: number;
  groupName: string;
  academicLevel?: AcademicLevel | null;
  grade?: string | null;
  classroomName?: string | null;
  teacherNames: string;
  subjectNames: string;
  scheduleDays: string;
  startTime?: string | null;
  endTime?: string | null;
  maxStudents: number;
  monthlyFee: number;
  billingType: GroupBillingType;
  sessionPrice: number;
  currentStudents: number;
}

export interface StudentAttendanceSummary {
  studentId: number;
  groupId: number;
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendancePercentage: number;
}

export interface UnpaidStudentSummary {
  studentId: number;
  branchId: number;
  studentCode: string;
  fullName: string;
  parentPhone?: string | null;
  remainingAmount: number;
  groupNames: string;
}
