import { useEffect, useState } from 'react'
import { useTeacherProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { studentsInClass, subjectLabeler } from '../../lib/queries'
import type { SchoolClass, Student } from '../../types'

/** Teacher's assigned classes with an expandable class list per class. */
export function TeacherClasses() {
  const { teacher, loading } = useTeacherProfile()
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [label, setLabel] = useState<(id: string) => string>(() => (id: string) => id)
  const [open, setOpen] = useState<string | null>(null)
  const [roster, setRoster] = useState<Student[]>([])

  useEffect(() => {
    if (!teacher) return
    Promise.all([
      repo<SchoolClass>('classes').findWhere('teacherId', '==', teacher.id),
      subjectLabeler(),
    ]).then(([cls, labeler]) => {
      setClasses(cls)
      setLabel(() => labeler)
    })
  }, [teacher])

  async function toggle(classId: string) {
    if (open === classId) {
      setOpen(null)
      return
    }
    setOpen(classId)
    setRoster(await studentsInClass(classId))
  }

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!teacher) return <div className="page"><p className="muted">No teacher profile linked to your account.</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>My Classes</h2>
          <p className="muted">{classes.length} assigned</p>
        </div>
      </div>

      {classes.length === 0 ? (
        <p className="muted">No classes assigned yet.</p>
      ) : (
        <div className="card-grid">
          {classes.map((c) => (
            <div key={c.id} className="class-card">
              <div className="class-card-head">
                <h3>{label(c.subjectId)}</h3>
                <span className="badge badge--mode">{c.deliveryMode}</span>
              </div>
              {c.defaultMeetingLink && (
                <a className="btn-link" href={c.defaultMeetingLink} target="_blank" rel="noreferrer">
                  Meeting link
                </a>
              )}
              {c.defaultLocation && <p className="muted">📍 {c.defaultLocation}</p>}
              <button className="btn btn-ghost" onClick={() => toggle(c.id)}>
                {open === c.id ? 'Hide class list' : 'View class list'}
              </button>
              {open === c.id && (
                <ul className="pill-list">
                  {roster.length === 0 && <li className="muted">No students enrolled.</li>}
                  {roster.map((s) => (
                    <li key={s.id} className="pill">{s.firstName} {s.lastName}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
