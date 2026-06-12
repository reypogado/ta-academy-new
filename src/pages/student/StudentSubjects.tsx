import { useEffect, useState } from 'react'
import { useStudentProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { classesForStudent } from '../../lib/queries'
import type { SchoolClass, Subject, Teacher } from '../../types'

interface Row {
  cls: SchoolClass
  subject?: Subject
  teacher?: Teacher
}

export function StudentSubjects() {
  const { student, loading } = useStudentProfile()
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    if (!student) return
    async function load() {
      const classes = await classesForStudent(student!.id)
      const [subjects, teachers] = await Promise.all([
        repo<Subject>('subjects').getAll(),
        repo<Teacher>('teachers').getAll(),
      ])
      setRows(
        classes.map((cls) => ({
          cls,
          subject: subjects.find((s) => s.id === cls.subjectId),
          teacher: teachers.find((t) => t.id === cls.teacherId),
        })),
      )
    }
    load()
  }, [student])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!student) return <div className="page"><p className="muted">No student profile linked to your account.</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>My Subjects</h2>
          <p className="muted">{rows.length} enrolled subjects</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="muted">No subjects yet — you may not be enrolled.</p>
      ) : (
        <div className="card-grid">
          {rows.map(({ cls, subject, teacher }) => (
            <div key={cls.id} className="class-card">
              <div className="class-card-head">
                <h3>{subject ? `${subject.code} - ${subject.name}` : cls.subjectId}</h3>
                <span className="badge badge--mode">{cls.deliveryMode}</span>
              </div>
              <p className="muted">{teacher ? `${teacher.firstName} ${teacher.lastName}` : 'TBA'}</p>
              {cls.defaultMeetingLink && (
                <a className="btn-link" href={cls.defaultMeetingLink} target="_blank" rel="noreferrer">Online link</a>
              )}
              {cls.defaultLocation && <p className="muted">📍 {cls.defaultLocation}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
