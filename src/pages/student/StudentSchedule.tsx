import { useEffect, useState } from 'react'
import { useStudentProfile } from '../../lib/useProfile'
import { classesForStudent } from '../../lib/queries'
import { WeeklySchedule } from '../../components/WeeklySchedule'
import type { SchoolClass } from '../../types'

export function StudentSchedule() {
  const { student, loading } = useStudentProfile()
  const [classes, setClasses] = useState<SchoolClass[]>([])

  useEffect(() => {
    if (!student) return
    classesForStudent(student.id).then(setClasses)
  }, [student])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!student) return <div className="page"><p className="muted">No student profile linked to your account.</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>My Schedule</h2>
          <p className="muted">Online links and physical-class locations.</p>
        </div>
      </div>
      <WeeklySchedule classes={classes} />
    </div>
  )
}
