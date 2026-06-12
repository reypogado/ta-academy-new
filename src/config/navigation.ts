import type { Role } from '../types'

export interface NavItem {
  label: string
  to: string
  /** Emoji glyph used as a lightweight icon. */
  icon: string
}

/** Admin sidebar — full school control. */
export const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: '🏠' },
  { label: 'Students', to: '/admin/students', icon: '🎓' },
  { label: 'Teachers', to: '/admin/teachers', icon: '👩‍🏫' },
  { label: 'Users', to: '/admin/users', icon: '👤' },
  { label: 'Guardians', to: '/admin/guardians', icon: '👪' },
  { label: 'Enrollment', to: '/admin/enroll', icon: '📝' },
  { label: 'Enrollments', to: '/admin/enrollments', icon: '📋' },
  { label: 'School Years', to: '/admin/schoolYears', icon: '📅' },
  { label: 'Terms / Quarters', to: '/admin/terms', icon: '🗓️' },
  { label: 'Grade Levels', to: '/admin/gradeLevels', icon: '🪜' },
  { label: 'Sections', to: '/admin/sections', icon: '🏫' },
  { label: 'Subjects', to: '/admin/subjects', icon: '📚' },
  { label: 'Classes', to: '/admin/classes', icon: '🧩' },
  { label: 'Schedules', to: '/admin/classSchedules', icon: '⏰' },
  { label: 'Grading Templates', to: '/admin/gradingTemplates', icon: '📐' },
  { label: 'Grade Components', to: '/admin/gradeComponents', icon: '➗' },
  { label: 'Grade Approval', to: '/admin/grades', icon: '✅' },
  { label: 'Announcements', to: '/admin/announcements', icon: '📢' },
  { label: 'Calendar', to: '/admin/calendarEvents', icon: '📆' },
  { label: 'Rooms', to: '/admin/rooms', icon: '🚪' },
  { label: 'Reports', to: '/admin/reports', icon: '📊' },
  { label: 'Settings', to: '/admin/settings', icon: '⚙️' },
]

/** Teacher sidebar — assigned classes only. */
export const TEACHER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/teacher', icon: '🏠' },
  { label: 'My Classes', to: '/teacher/classes', icon: '🧩' },
  { label: 'Attendance', to: '/teacher/attendance', icon: '🗒️' },
  { label: 'Assignments', to: '/teacher/assignments', icon: '📤' },
  { label: 'Grades', to: '/teacher/grades', icon: '💯' },
  { label: 'Schedule', to: '/teacher/schedule', icon: '⏰' },
  { label: 'Announcements', to: '/teacher/announcements', icon: '📢' },
]

/** Student sidebar — view + submit own work. */
export const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/student', icon: '🏠' },
  { label: 'My Subjects', to: '/student/subjects', icon: '📚' },
  { label: 'Schedule', to: '/student/schedule', icon: '⏰' },
  { label: 'Assignments', to: '/student/assignments', icon: '📤' },
  { label: 'Grades', to: '/student/grades', icon: '💯' },
  { label: 'Attendance', to: '/student/attendance', icon: '🗒️' },
  { label: 'Announcements', to: '/student/announcements', icon: '📢' },
]

export function navForRole(role: Role): NavItem[] {
  switch (role) {
    case 'TEACHER':
      return TEACHER_NAV
    case 'STUDENT':
    case 'PARENT':
      return STUDENT_NAV
    default:
      return ADMIN_NAV
  }
}
