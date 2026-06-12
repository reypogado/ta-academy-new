import { useEffect, useState } from 'react'
import { useTeacherProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { WeeklySchedule } from '../../components/WeeklySchedule'
import type { SchoolClass } from '../../types'

export function TeacherSchedule() {
  const { teacher, loading } = useTeacherProfile()
  const [classes, setClasses] = useState<SchoolClass[]>([])

  useEffect(() => {
    if (!teacher) return
    repo<SchoolClass>('classes').findWhere('teacherId', '==', teacher.id).then(setClasses)
  }, [teacher])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!teacher) return <div className="page"><p className="muted">No teacher profile linked to your account.</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>My Schedule</h2>
          <p className="muted">Weekly timetable across your classes.</p>
        </div>
      </div>
      <WeeklySchedule classes={classes} />
    </div>
  )
}
