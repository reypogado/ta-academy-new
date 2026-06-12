import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { Layout } from './components/Layout'
import { CrudPage } from './components/CrudPage'
import { AnnouncementsFeed } from './components/AnnouncementsFeed'
import { Login } from './pages/Login'
import { Home } from './pages/Home'

// Admin
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { EnrollStudent } from './pages/admin/EnrollStudent'
import { GradeApproval } from './pages/admin/GradeApproval'
import { Reports } from './pages/admin/Reports'

// Teacher
import { TeacherDashboard } from './pages/teacher/TeacherDashboard'
import { TeacherClasses } from './pages/teacher/TeacherClasses'
import { TeacherAttendance } from './pages/teacher/TeacherAttendance'
import { TeacherGrades } from './pages/teacher/TeacherGrades'
import { TeacherAssignments } from './pages/teacher/TeacherAssignments'
import { TeacherSchedule } from './pages/teacher/TeacherSchedule'

// Student
import { StudentDashboard } from './pages/student/StudentDashboard'
import { StudentSubjects } from './pages/student/StudentSubjects'
import { StudentSchedule } from './pages/student/StudentSchedule'
import { StudentAssignments } from './pages/student/StudentAssignments'
import { StudentGrades } from './pages/student/StudentGrades'
import { StudentAttendance } from './pages/student/StudentAttendance'

import type { CollectionKey } from './lib/firestore'

/** Collections exposed to the admin via the generic CRUD page. */
const ADMIN_CRUD: CollectionKey[] = [
  'students',
  'teachers',
  'users',
  'guardians',
  'enrollments',
  'schoolYears',
  'terms',
  'gradeLevels',
  'sections',
  'subjects',
  'classes',
  'classSchedules',
  'gradingTemplates',
  'gradeComponents',
  'calendarEvents',
  'rooms',
  'settings',
]

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<Home />} />
      <Route path="/login" element={<Login />} />

      {/* Admin area */}
      <Route element={<ProtectedRoute allow={['ADMIN', 'SUPER_ADMIN', 'REGISTRAR', 'CASHIER']} />}>
        <Route path="/admin" element={<Layout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="enroll" element={<EnrollStudent />} />
          <Route path="grades" element={<GradeApproval />} />
          <Route path="reports" element={<Reports />} />
          <Route path="announcements" element={<AnnouncementsFeed canPost />} />
          {ADMIN_CRUD.map((key) => (
            <Route key={key} path={key} element={<CrudPage collectionKey={key} />} />
          ))}
        </Route>
      </Route>

      {/* Teacher area */}
      <Route element={<ProtectedRoute allow={['TEACHER']} />}>
        <Route path="/teacher" element={<Layout />}>
          <Route index element={<TeacherDashboard />} />
          <Route path="classes" element={<TeacherClasses />} />
          <Route path="attendance" element={<TeacherAttendance />} />
          <Route path="assignments" element={<TeacherAssignments />} />
          <Route path="grades" element={<TeacherGrades />} />
          <Route path="schedule" element={<TeacherSchedule />} />
          <Route path="announcements" element={<AnnouncementsFeed canPost />} />
        </Route>
      </Route>

      {/* Student area */}
      <Route element={<ProtectedRoute allow={['STUDENT', 'PARENT']} />}>
        <Route path="/student" element={<Layout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="subjects" element={<StudentSubjects />} />
          <Route path="schedule" element={<StudentSchedule />} />
          <Route path="assignments" element={<StudentAssignments />} />
          <Route path="grades" element={<StudentGrades />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="announcements" element={<AnnouncementsFeed canPost={false} />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
