/**
 * Domain model for the Hybrid School Portal.
 *
 * Firestore is schemaless, so these interfaces are the contract the app
 * enforces. Every document carries an `id` (the Firestore doc id) plus
 * `createdAt` / `updatedAt` ISO strings written by the repository layer.
 */

// ---------------------------------------------------------------------------
// Enums (modeled as string unions + value arrays for use in <select> options)
// ---------------------------------------------------------------------------

export const ROLES = [
  'ADMIN',
  'TEACHER',
  'STUDENT',
  'PARENT',
  'REGISTRAR',
  'CASHIER',
  'SUPER_ADMIN',
] as const
export type Role = (typeof ROLES)[number]

export const USER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING'] as const
export type UserStatus = (typeof USER_STATUSES)[number]

export const DELIVERY_MODES = ['ONLINE', 'FACE_TO_FACE', 'HYBRID'] as const
export type DeliveryMode = (typeof DELIVERY_MODES)[number]

export const ENROLLMENT_STATUSES = [
  'PENDING',
  'ENROLLED',
  'DROPPED',
  'TRANSFERRED',
  'GRADUATED',
  'INACTIVE',
] as const
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number]

export const ATTENDANCE_STATUSES = [
  'PRESENT',
  'ABSENT',
  'LATE',
  'EXCUSED',
  'NO_UNIFORM',
  'MEDICAL_EXCUSE',
  'OBSERVED_ONLY',
] as const
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number]

export const ATTENDANCE_SESSION_STATUSES = ['OPEN', 'SUBMITTED', 'LOCKED'] as const
export type AttendanceSessionStatus = (typeof ATTENDANCE_SESSION_STATUSES)[number]

export const SUBMISSION_MODES = [
  'ONLINE_UPLOAD',
  'TEXT_ANSWER',
  'MANUAL_SCORE',
  'PHYSICAL_PERFORMANCE',
  'VIDEO_SUBMISSION',
  'QUIZ',
  'EXAM',
] as const
export type SubmissionMode = (typeof SUBMISSION_MODES)[number]

export const GRADE_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'LOCKED',
  'RETURNED',
] as const
export type GradeStatus = (typeof GRADE_STATUSES)[number]

export const GRADE_REMARKS = ['PASSED', 'FAILED', 'INCOMPLETE', 'NO_GRADE'] as const
export type GradeRemark = (typeof GRADE_REMARKS)[number]

export const ASSIGNMENT_STATUSES = ['DRAFT', 'PUBLISHED', 'CLOSED'] as const
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number]

export const SUBMISSION_STATUSES = [
  'SUBMITTED',
  'LATE',
  'CHECKED',
  'MISSING',
  'RETURNED',
] as const
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number]

export const ANNOUNCEMENT_TYPES = [
  'GENERAL',
  'ACADEMIC',
  'EVENT',
  'EMERGENCY',
  'PAYMENT',
  'CLASS',
  'EXAM',
  'NO_CLASS',
] as const
export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number]

export const CALENDAR_EVENT_TYPES = [
  'HOLIDAY',
  'NO_CLASSES',
  'EXAM_WEEK',
  'ENROLLMENT_PERIOD',
  'CARD_DAY',
  'FOUNDATION_DAY',
  'PE_ACTIVITY',
  'SCHOOL_PROGRAM',
  'DEADLINE',
] as const
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number]

export const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number]

export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const
export type Gender = (typeof GENDERS)[number]

// ---------------------------------------------------------------------------
// Base
// ---------------------------------------------------------------------------

export interface BaseDoc {
  id: string
  createdAt: string
  updatedAt: string
  /**
   * Firestore documents are dynamic; this index signature lets the generic
   * repository and metadata-driven CRUD layer read/write arbitrary fields
   * while concrete entity interfaces still describe the known shape.
   */
  [key: string]: unknown
}

// ---------------------------------------------------------------------------
// Core users
// ---------------------------------------------------------------------------

export interface UserAccount extends BaseDoc {
  /** Mirrors the Firebase Auth uid for the account document id. */
  email: string
  displayName: string
  role: Role
  status: UserStatus
}

export interface Student extends BaseDoc {
  userId: string
  studentNumber: string
  firstName: string
  middleName?: string
  lastName: string
  birthDate?: string
  gender?: Gender
  address?: string
  contactNumber?: string
  status: UserStatus
}

export interface Teacher extends BaseDoc {
  userId: string
  employeeNumber: string
  firstName: string
  middleName?: string
  lastName: string
  birthDate?: string
  department?: string
  contactNumber?: string
  status: UserStatus
}

export interface Guardian extends BaseDoc {
  firstName: string
  lastName: string
  relationship: string
  contactNumber?: string
  email?: string
  address?: string
}

export interface StudentGuardian extends BaseDoc {
  studentId: string
  guardianId: string
  isPrimary: boolean
}

// ---------------------------------------------------------------------------
// School structure
// ---------------------------------------------------------------------------

export interface SchoolYear extends BaseDoc {
  name: string
  startDate?: string
  endDate?: string
  isActive: boolean
}

export interface Term extends BaseDoc {
  schoolYearId: string
  name: string
  startDate?: string
  endDate?: string
  orderNumber: number
  isActive: boolean
}

export interface GradeLevel extends BaseDoc {
  name: string
  levelOrder: number
}

export interface Section extends BaseDoc {
  gradeLevelId: string
  name: string
  adviserTeacherId?: string
  schoolYearId: string
  capacity?: number
}

export interface Subject extends BaseDoc {
  code: string
  name: string
  description?: string
  gradeLevelId: string
  isCore: boolean
}

export interface Room extends BaseDoc {
  name: string
  building?: string
  capacity?: number
}

export interface SchoolClass extends BaseDoc {
  subjectId: string
  teacherId: string
  sectionId: string
  schoolYearId: string
  termId: string
  deliveryMode: DeliveryMode
  defaultPlatform?: string
  defaultMeetingLink?: string
  defaultLocation?: string
  isActive: boolean
}

export interface ClassSchedule extends BaseDoc {
  classId: string
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
  deliveryMode: DeliveryMode
  platform?: string
  meetingLink?: string
  location?: string
  room?: string
  notes?: string
}

// ---------------------------------------------------------------------------
// Enrollment
// ---------------------------------------------------------------------------

export interface Enrollment extends BaseDoc {
  studentId: string
  schoolYearId: string
  gradeLevelId: string
  sectionId: string
  status: EnrollmentStatus
  enrolledAt?: string
}

export interface EnrollmentClass extends BaseDoc {
  enrollmentId: string
  classId: string
  status: EnrollmentStatus
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

export interface AttendanceSession extends BaseDoc {
  classId: string
  scheduleId?: string
  attendanceDate: string
  deliveryMode: DeliveryMode
  openedByTeacherId: string
  status: AttendanceSessionStatus
}

export interface AttendanceRecord extends BaseDoc {
  attendanceSessionId: string
  studentId: string
  status: AttendanceStatus
  remarks?: string
  recordedByTeacherId: string
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface GradingTemplate extends BaseDoc {
  name: string
  gradeLevelId?: string
  subjectId?: string
}

export interface GradeComponent extends BaseDoc {
  gradingTemplateId: string
  name: string
  percentage: number
}

export interface GradeItem extends BaseDoc {
  classId: string
  termId: string
  gradeComponentId: string
  title: string
  description?: string
  maxScore: number
  submissionMode: SubmissionMode
  dueDate?: string
}

export interface StudentScore extends BaseDoc {
  gradeItemId: string
  studentId: string
  score: number
  remarks?: string
  encodedByTeacherId: string
}

export interface FinalGrade extends BaseDoc {
  studentId: string
  classId: string
  termId: string
  initialGrade?: number
  finalGrade?: number
  remarks?: GradeRemark
  status: GradeStatus
}

// ---------------------------------------------------------------------------
// Assignments
// ---------------------------------------------------------------------------

export interface Assignment extends BaseDoc {
  classId: string
  teacherId: string
  title: string
  instructions?: string
  submissionMode: SubmissionMode
  dueDate?: string
  maxScore: number
  status: AssignmentStatus
}

export interface AssignmentSubmission extends BaseDoc {
  assignmentId: string
  studentId: string
  answerText?: string
  fileUrl?: string
  submittedAt?: string
  status: SubmissionStatus
  score?: number
  feedback?: string
}

// ---------------------------------------------------------------------------
// Communication & system
// ---------------------------------------------------------------------------

export interface Announcement extends BaseDoc {
  createdByUserId: string
  title: string
  content: string
  type: AnnouncementType
  /** One of: ALL, STUDENTS, TEACHERS, GRADE_LEVEL, SECTION, CLASS */
  audience: string
  audienceRefId?: string
  publishedAt?: string
}

export interface NotificationDoc extends BaseDoc {
  userId: string
  title: string
  message: string
  type: string
  isRead: boolean
}

export interface CalendarEvent extends BaseDoc {
  title: string
  description?: string
  eventType: CalendarEventType
  startDate: string
  endDate?: string
  location?: string
  deliveryMode?: DeliveryMode
  createdByUserId: string
}

export interface AuditLog extends BaseDoc {
  userId: string
  action: string
  entity: string
  entityId: string
  oldValue?: string
  newValue?: string
}

export interface AppSetting extends BaseDoc {
  key: string
  value: string
  description?: string
}
