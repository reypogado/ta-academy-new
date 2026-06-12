import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { useTeacherProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import type { ClassSchedule, SchoolClass, Subject } from '../../types'
import { DAYS_OF_WEEK } from '../../types'

const TODAY = DAYS_OF_WEEK[(new Date().getDay() + 6) % 7] // JS Sun=0 → Mon-first

export function TeacherDashboard() {
  const { account } = useAuth()
  const { teacher, loading } = useTeacherProfile()
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [todaySchedules, setTodaySchedules] = useState<(ClassSchedule & { subject?: string })[]>([])

  useEffect(() => {
    if (!teacher) return
    async function load() {
      const myClasses = await repo<SchoolClass>('classes').findWhere('teacherId', '==', teacher!.id)
      setClasses(myClasses)
      const subjects = await repo<Subject>('subjects').getAll()
      const classIds = new Set(myClasses.map((c) => c.id))
      const allSchedules = await repo<ClassSchedule>('classSchedules').getAll()
      const mine = allSchedules
        .filter((s) => classIds.has(s.classId) && s.dayOfWeek === TODAY)
        .map((s) => {
          const cls = myClasses.find((c) => c.id === s.classId)
          const subj = subjects.find((x) => x.id === cls?.subjectId)
          return { ...s, subject: subj ? `${subj.code} - ${subj.name}` : s.classId }
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
      setTodaySchedules(mine)
    }
    load()
  }, [teacher])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>

  if (!teacher) {
    return (
      <div className="page">
        <h2>Welcome, {account?.displayName}</h2>
        <div className="panel">
          <p>
            Your account isn't linked to a teacher record yet. Ask an admin to create a
            <strong> Teacher</strong> profile with your account uid:
          </p>
          <code className="code-block">{account?.id}</code>
        </div>
      </div>
    )
  }

  const online = classes.filter((c) => c.deliveryMode !== 'FACE_TO_FACE').length
  const physical = classes.filter((c) => c.deliveryMode !== 'ONLINE').length

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Teacher Dashboard</h2>
          <p className="muted">{teacher.firstName} {teacher.lastName} · {teacher.department ?? 'Faculty'}</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><span className="stat-value">{classes.length}</span><span className="stat-label">Assigned classes</span></div>
        <div className="stat-card"><span className="stat-value">{online}</span><span className="stat-label">Online / hybrid</span></div>
        <div className="stat-card"><span className="stat-value">{physical}</span><span className="stat-label">Face-to-face / hybrid</span></div>
        <div className="stat-card stat-card--accent"><span className="stat-value">{todaySchedules.length}</span><span className="stat-label">Classes today ({TODAY})</span></div>
      </div>

      <div className="panel">
        <h3>Today's classes</h3>
        {todaySchedules.length === 0 ? (
          <p className="muted">No classes scheduled today.</p>
        ) : (
          <ul className="schedule-list">
            {todaySchedules.map((s) => (
              <li key={s.id} className="schedule-item">
                <span className="schedule-time">{s.startTime}–{s.endTime}</span>
                <span className="schedule-subject">{s.subject}</span>
                <span className={`badge badge--mode`}>{s.deliveryMode}</span>
                {s.meetingLink && <a className="btn-link" href={s.meetingLink} target="_blank" rel="noreferrer">Join</a>}
                {s.location && <span className="muted">📍 {s.location}</span>}
              </li>
            ))}
          </ul>
        )}
        <Link className="btn btn-primary" to="/teacher/attendance">Take attendance →</Link>
      </div>
    </div>
  )
}
