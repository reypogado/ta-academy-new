import { useEffect, useState } from 'react'
import { repo } from '../lib/firestore'
import { subjectLabeler } from '../lib/queries'
import { DAYS_OF_WEEK, type ClassSchedule, type SchoolClass } from '../types'

/** Weekly timetable grouped by day for a given set of classes. */
export function WeeklySchedule({ classes }: { classes: SchoolClass[] }) {
  const [schedules, setSchedules] = useState<ClassSchedule[]>([])
  const [label, setLabel] = useState<(id: string) => string>(() => (id: string) => id)

  useEffect(() => {
    if (classes.length === 0) {
      setSchedules([])
      return
    }
    async function load() {
      const classMap = new Map(classes.map((c) => [c.id, c]))
      const [all, labeler] = await Promise.all([
        repo<ClassSchedule>('classSchedules').getAll(),
        subjectLabeler(),
      ])
      setSchedules(all.filter((s) => classMap.has(s.classId)))
      setLabel(() => labeler)
    }
    load()
  }, [classes])

  const subjectFor = (classId: string) => {
    const c = classes.find((x) => x.id === classId)
    return c ? label(c.subjectId) : classId
  }

  return (
    <div className="week-grid">
      {DAYS_OF_WEEK.slice(0, 6).map((day) => {
        const items = schedules
          .filter((s) => s.dayOfWeek === day)
          .sort((a, b) => a.startTime.localeCompare(b.startTime))
        return (
          <div key={day} className="week-col">
            <div className="week-col-head">{day.slice(0, 3)}</div>
            {items.length === 0 ? (
              <div className="week-empty">—</div>
            ) : (
              items.map((s) => (
                <div key={s.id} className={`week-block week-block--${s.deliveryMode.toLowerCase()}`}>
                  <div className="week-time">{s.startTime}–{s.endTime}</div>
                  <div className="week-subject">{subjectFor(s.classId)}</div>
                  <div className="week-mode">{s.deliveryMode}</div>
                  {s.meetingLink && (
                    <a href={s.meetingLink} target="_blank" rel="noreferrer" className="week-link">Join</a>
                  )}
                  {s.location && <div className="week-loc">📍 {s.location}</div>}
                </div>
              ))
            )}
          </div>
        )
      })}
    </div>
  )
}
