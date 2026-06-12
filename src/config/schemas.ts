import type { CollectionKey } from '../lib/firestore'
import {
  ROLES,
  USER_STATUSES,
  DELIVERY_MODES,
  ENROLLMENT_STATUSES,
  ATTENDANCE_STATUSES,
  ATTENDANCE_SESSION_STATUSES,
  SUBMISSION_MODES,
  GRADE_STATUSES,
  GRADE_REMARKS,
  ASSIGNMENT_STATUSES,
  SUBMISSION_STATUSES,
  ANNOUNCEMENT_TYPES,
  CALENDAR_EVENT_TYPES,
  DAYS_OF_WEEK,
  GENDERS,
} from '../types'

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'time'
  | 'boolean'
  | 'select'
  | 'ref'

export interface FieldDef {
  name: string
  label: string
  type: FieldType
  required?: boolean
  /** Options for `select` fields. */
  options?: readonly string[]
  /** For `ref`: which collection to look up. */
  refCollection?: CollectionKey
  /** For `ref`: which field(s) of the referenced doc to show as a label. */
  refLabel?: (doc: Record<string, unknown>) => string
  /** Show in the list table (defaults to true for the first few fields). */
  inList?: boolean
  /**
   * Auto-generated, read-only identifier. On create, the CRUD layer fills a
   * unique 6-digit number; the field is shown disabled and is never required.
   */
  auto?: boolean
}

export interface CrudSchema {
  collection: CollectionKey
  /** Singular + plural human names. */
  singular: string
  plural: string
  /** Build a one-line label for a document (used by ref lookups elsewhere). */
  titleOf: (doc: Record<string, unknown>) => string
  fields: FieldDef[]
}

const personName = (d: Record<string, unknown>) =>
  [d.firstName, d.lastName].filter(Boolean).join(' ') || String(d.id ?? '')

/**
 * Registry of CRUD schemas. Adding a collection here gives it a full admin
 * table + create/edit form with no extra component code.
 */
export const SCHEMAS: Partial<Record<CollectionKey, CrudSchema>> = {
  users: {
    collection: 'users',
    singular: 'User',
    plural: 'Users',
    titleOf: (d) => `${d.displayName} (${d.email})`,
    fields: [
      { name: 'displayName', label: 'Name', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'text', required: true },
      { name: 'role', label: 'Role', type: 'select', options: ROLES, required: true },
      { name: 'status', label: 'Status', type: 'select', options: USER_STATUSES, required: true },
    ],
  },

  students: {
    collection: 'students',
    singular: 'Student',
    plural: 'Students',
    titleOf: (d) => `${personName(d)} (${d.studentNumber ?? ''})`,
    fields: [
      { name: 'studentNumber', label: 'Student No.', type: 'text', auto: true },
      { name: 'firstName', label: 'First name', type: 'text', required: true },
      { name: 'middleName', label: 'Middle name', type: 'text' },
      { name: 'lastName', label: 'Last name', type: 'text', required: true },
      { name: 'gender', label: 'Gender', type: 'select', options: GENDERS },
      // Birth date drives the default login password (lastName + MMDDYY).
      { name: 'birthDate', label: 'Birth date', type: 'date', required: true, inList: false },
      { name: 'contactNumber', label: 'Contact', type: 'text', inList: false },
      { name: 'address', label: 'Address', type: 'textarea', inList: false },
      { name: 'status', label: 'Status', type: 'select', options: USER_STATUSES, required: true },
    ],
  },

  teachers: {
    collection: 'teachers',
    singular: 'Teacher',
    plural: 'Teachers',
    titleOf: (d) => `${personName(d)} (${d.employeeNumber ?? ''})`,
    fields: [
      { name: 'employeeNumber', label: 'Employee No.', type: 'text', auto: true },
      { name: 'firstName', label: 'First name', type: 'text', required: true },
      { name: 'middleName', label: 'Middle name', type: 'text' },
      { name: 'lastName', label: 'Last name', type: 'text', required: true },
      // Birth date drives the default login password (lastName + MMDDYY).
      { name: 'birthDate', label: 'Birth date', type: 'date', required: true, inList: false },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'contactNumber', label: 'Contact', type: 'text', inList: false },
      { name: 'status', label: 'Status', type: 'select', options: USER_STATUSES, required: true },
    ],
  },

  guardians: {
    collection: 'guardians',
    singular: 'Guardian',
    plural: 'Guardians',
    titleOf: personName,
    fields: [
      { name: 'firstName', label: 'First name', type: 'text', required: true },
      { name: 'lastName', label: 'Last name', type: 'text', required: true },
      { name: 'relationship', label: 'Relationship', type: 'text', required: true },
      { name: 'contactNumber', label: 'Contact', type: 'text' },
      { name: 'email', label: 'Email', type: 'text' },
      { name: 'address', label: 'Address', type: 'textarea', inList: false },
    ],
  },

  schoolYears: {
    collection: 'schoolYears',
    singular: 'School Year',
    plural: 'School Years',
    titleOf: (d) => String(d.name),
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'startDate', label: 'Start date', type: 'date' },
      { name: 'endDate', label: 'End date', type: 'date' },
      { name: 'isActive', label: 'Active', type: 'boolean' },
    ],
  },

  terms: {
    collection: 'terms',
    singular: 'Term / Quarter',
    plural: 'Terms / Quarters',
    titleOf: (d) => String(d.name),
    fields: [
      { name: 'schoolYearId', label: 'School year', type: 'ref', refCollection: 'schoolYears', required: true },
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'orderNumber', label: 'Order', type: 'number', required: true },
      { name: 'startDate', label: 'Start date', type: 'date', inList: false },
      { name: 'endDate', label: 'End date', type: 'date', inList: false },
      { name: 'isActive', label: 'Active', type: 'boolean' },
    ],
  },

  gradeLevels: {
    collection: 'gradeLevels',
    singular: 'Grade Level',
    plural: 'Grade Levels',
    titleOf: (d) => String(d.name),
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'levelOrder', label: 'Order', type: 'number', required: true },
    ],
  },

  sections: {
    collection: 'sections',
    singular: 'Section',
    plural: 'Sections',
    titleOf: (d) => String(d.name),
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'gradeLevelId', label: 'Grade level', type: 'ref', refCollection: 'gradeLevels', required: true },
      { name: 'schoolYearId', label: 'School year', type: 'ref', refCollection: 'schoolYears', required: true },
      { name: 'adviserTeacherId', label: 'Adviser', type: 'ref', refCollection: 'teachers' },
      { name: 'capacity', label: 'Capacity', type: 'number', inList: false },
    ],
  },

  subjects: {
    collection: 'subjects',
    singular: 'Subject',
    plural: 'Subjects',
    titleOf: (d) => `${d.code} - ${d.name}`,
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true },
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'gradeLevelId', label: 'Grade level', type: 'ref', refCollection: 'gradeLevels', required: true },
      { name: 'isCore', label: 'Core subject', type: 'boolean' },
      { name: 'description', label: 'Description', type: 'textarea', inList: false },
    ],
  },

  rooms: {
    collection: 'rooms',
    singular: 'Room',
    plural: 'Rooms',
    titleOf: (d) => String(d.name),
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'building', label: 'Building', type: 'text' },
      { name: 'capacity', label: 'Capacity', type: 'number' },
    ],
  },

  classes: {
    collection: 'classes',
    singular: 'Class',
    plural: 'Classes',
    titleOf: (d) => String(d.id),
    fields: [
      { name: 'subjectId', label: 'Subject', type: 'ref', refCollection: 'subjects', required: true },
      { name: 'sectionId', label: 'Section', type: 'ref', refCollection: 'sections', required: true },
      { name: 'teacherId', label: 'Teacher', type: 'ref', refCollection: 'teachers', required: true },
      { name: 'schoolYearId', label: 'School year', type: 'ref', refCollection: 'schoolYears', required: true },
      { name: 'termId', label: 'Term', type: 'ref', refCollection: 'terms', required: true },
      { name: 'deliveryMode', label: 'Delivery mode', type: 'select', options: DELIVERY_MODES, required: true },
      { name: 'defaultPlatform', label: 'Platform', type: 'text', inList: false },
      { name: 'defaultMeetingLink', label: 'Meeting link', type: 'text', inList: false },
      { name: 'defaultLocation', label: 'Location', type: 'text', inList: false },
      { name: 'isActive', label: 'Active', type: 'boolean' },
    ],
  },

  classSchedules: {
    collection: 'classSchedules',
    singular: 'Schedule',
    plural: 'Schedules',
    titleOf: (d) => `${d.dayOfWeek} ${d.startTime}-${d.endTime}`,
    fields: [
      { name: 'classId', label: 'Class', type: 'ref', refCollection: 'classes', required: true },
      { name: 'dayOfWeek', label: 'Day', type: 'select', options: DAYS_OF_WEEK, required: true },
      { name: 'startTime', label: 'Start time', type: 'time', required: true },
      { name: 'endTime', label: 'End time', type: 'time', required: true },
      { name: 'deliveryMode', label: 'Delivery mode', type: 'select', options: DELIVERY_MODES, required: true },
      { name: 'platform', label: 'Platform', type: 'text', inList: false },
      { name: 'meetingLink', label: 'Meeting link', type: 'text', inList: false },
      { name: 'location', label: 'Location', type: 'text', inList: false },
      { name: 'room', label: 'Room', type: 'text', inList: false },
      { name: 'notes', label: 'Notes', type: 'textarea', inList: false },
    ],
  },

  enrollments: {
    collection: 'enrollments',
    singular: 'Enrollment',
    plural: 'Enrollments',
    titleOf: (d) => String(d.id),
    fields: [
      { name: 'studentId', label: 'Student', type: 'ref', refCollection: 'students', required: true },
      { name: 'schoolYearId', label: 'School year', type: 'ref', refCollection: 'schoolYears', required: true },
      { name: 'gradeLevelId', label: 'Grade level', type: 'ref', refCollection: 'gradeLevels', required: true },
      { name: 'sectionId', label: 'Section', type: 'ref', refCollection: 'sections', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ENROLLMENT_STATUSES, required: true },
      { name: 'enrolledAt', label: 'Enrolled at', type: 'date', inList: false },
    ],
  },

  gradingTemplates: {
    collection: 'gradingTemplates',
    singular: 'Grading Template',
    plural: 'Grading Templates',
    titleOf: (d) => String(d.name),
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'gradeLevelId', label: 'Grade level', type: 'ref', refCollection: 'gradeLevels' },
      { name: 'subjectId', label: 'Subject', type: 'ref', refCollection: 'subjects' },
    ],
  },

  gradeComponents: {
    collection: 'gradeComponents',
    singular: 'Grade Component',
    plural: 'Grade Components',
    titleOf: (d) => `${d.name} (${d.percentage}%)`,
    fields: [
      { name: 'gradingTemplateId', label: 'Template', type: 'ref', refCollection: 'gradingTemplates', required: true },
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'percentage', label: 'Percentage', type: 'number', required: true },
    ],
  },

  announcements: {
    collection: 'announcements',
    singular: 'Announcement',
    plural: 'Announcements',
    titleOf: (d) => String(d.title),
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', options: ANNOUNCEMENT_TYPES, required: true },
      { name: 'audience', label: 'Audience', type: 'select', options: ['ALL', 'STUDENTS', 'TEACHERS', 'GRADE_LEVEL', 'SECTION', 'CLASS'], required: true },
      { name: 'audienceRefId', label: 'Audience ref id', type: 'text', inList: false },
      { name: 'content', label: 'Content', type: 'textarea', required: true, inList: false },
      { name: 'publishedAt', label: 'Published at', type: 'date', inList: false },
    ],
  },

  calendarEvents: {
    collection: 'calendarEvents',
    singular: 'Calendar Event',
    plural: 'Calendar Events',
    titleOf: (d) => String(d.title),
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'eventType', label: 'Type', type: 'select', options: CALENDAR_EVENT_TYPES, required: true },
      { name: 'startDate', label: 'Start date', type: 'date', required: true },
      { name: 'endDate', label: 'End date', type: 'date' },
      { name: 'location', label: 'Location', type: 'text', inList: false },
      { name: 'deliveryMode', label: 'Delivery mode', type: 'select', options: DELIVERY_MODES, inList: false },
      { name: 'description', label: 'Description', type: 'textarea', inList: false },
    ],
  },

  settings: {
    collection: 'settings',
    singular: 'Setting',
    plural: 'Settings',
    titleOf: (d) => String(d.key),
    fields: [
      { name: 'key', label: 'Key', type: 'text', required: true },
      { name: 'value', label: 'Value', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea', inList: false },
    ],
  },
}

// Enums re-exported for screens that build their own selects.
export {
  SUBMISSION_MODES,
  GRADE_STATUSES,
  GRADE_REMARKS,
  ASSIGNMENT_STATUSES,
  SUBMISSION_STATUSES,
  ATTENDANCE_STATUSES,
  ATTENDANCE_SESSION_STATUSES,
}
