import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { useStudentProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { classesForStudent } from '../../lib/queries'
import type {
  ClassSchedule,
  Enrollment,
  GradeLevel,
  SchoolClass,
  SchoolYear,
  Section,
  Subject,
} from '../../types'
import { DAYS_OF_WEEK } from '../../types'

const TODAY = DAYS_OF_WEEK[(new Date().getDay() + 6) % 7]

export function StudentDashboard() {
  const { account } = useAuth()
  const { student, loading } = useStudentProfile()
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [meta, setMeta] = useState<{ year?: string; grade?: string; section?: string }>({})
  const [today, setToday] = useState<{ time: string; subject: string; mode: string; link?: string; loc?: string }[]>([])

  useEffect(() => {
    if (!student) return
    async function load() {
      const enrollments = await repo<Enrollment>('enrollments').findWhere('studentId', '==', student!.id)
      const current = enrollments[enrollments.length - 1] ?? null
      setEnrollment(current)
      if (current) {
        const [year, grade, section] = await Promise.all([
          repo<SchoolYear>('schoolYears').getById(current.schoolYearId),
          repo<GradeLevel>('gradeLevels').getById(current.gradeLevelId),
          repo<Section>('sections').getById(current.sectionId),
        ])
        setMeta({ year: year?.name, grade: grade?.name, section: section?.name })
      }

      const classes = await classesForStudent(student!.id)
      const classMap = new Map(classes.map((c) => [c.id, c]))
      const subjects = await repo<Subject>('subjects').getAll()
      const subjMap = new Map(subjects.map((s) => [s.id, `${s.code} - ${s.name}`]))
      const schedules = await repo<ClassSchedule>('classSchedules').getAll()
      const mine = schedules
        .filter((s) => classMap.has(s.classId) && s.dayOfWeek === TODAY)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((s) => {
          const c = classMap.get(s.classId) as SchoolClass
          return {
            time: `${s.startTime}–${s.endTime}`,
            subject: subjMap.get(c.subjectId) ?? c.subjectId,
            mode: s.deliveryMode,
            link: s.meetingLink,
            loc: s.location,
          }
        })
      setToday(mine)
    }
    load()
  }, [student])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>

  if (!student) {
    return (
      <div className="page">
        <h2>Welcome, {account?.displayName}</h2>
        <div className="panel">
          <p>Your account isn't linked to a student record yet. Ask an admin to create a <strong>Student</strong> profile with your account uid:</p>
          <code className="code-block">{account?.id}</code>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Hi, {student.firstName} 👋</h2>
          <p className="muted">{meta.year ?? '—'} · {meta.grade ?? '—'} · {meta.section ?? 'Not enrolled'}</p>
        </div>
      </div>

      {!enrollment && (
        <div className="panel"><p className="muted">You are not enrolled yet. Please contact the registrar.</p></div>
      )}

      <div className="panel">
        <h3>Today's classes ({TODAY})</h3>
        {today.length === 0 ? (
          <p className="muted">No classes today.</p>
        ) : (
          <ul className="schedule-list">
            {today.map((t, i) => (
              <li key={i} className="schedule-item">
                <span className="schedule-time">{t.time}</span>
                <span className="schedule-subject">{t.subject}</span>
                <span className="badge badge--mode">{t.mode}</span>
                {t.link && <a className="btn-link" href={t.link} target="_blank" rel="noreferrer">Join class</a>}
                {t.loc && <span className="muted">📍 {t.loc} · wear PE uniform if applicable</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="quick-links">
        <Link to="/student/schedule" className="btn btn-ghost">Full schedule</Link>
        <Link to="/student/assignments" className="btn btn-ghost">Assignments</Link>
        <Link to="/student/grades" className="btn btn-ghost">Grades</Link>
        <Link to="/student/attendance" className="btn btn-ghost">Attendance</Link>
      </div>
    </div>
  )
}
