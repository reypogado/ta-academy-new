import { useEffect, useState } from 'react'
import { useStudentProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { subjectLabeler } from '../../lib/queries'
import type { FinalGrade, SchoolClass, Teacher } from '../../types'

interface Row {
  subject: string
  teacher: string
  finalGrade?: number
  remarks?: string
  status: string
}

/** Students only see grades that have been APPROVED or LOCKED by admin. */
export function StudentGrades() {
  const { student, loading } = useStudentProfile()
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    if (!student) return
    async function load() {
      const grades = await repo<FinalGrade>('finalGrades').findWhere('studentId', '==', student!.id)
      const visible = grades.filter((g) => g.status === 'APPROVED' || g.status === 'LOCKED')
      const [classes, teachers, label] = await Promise.all([
        repo<SchoolClass>('classes').getAll(),
        repo<Teacher>('teachers').getAll(),
        subjectLabeler(),
      ])
      setRows(
        visible.map((g) => {
          const cls = classes.find((c) => c.id === g.classId)
          const teacher = teachers.find((t) => t.id === cls?.teacherId)
          return {
            subject: cls ? label(cls.subjectId) : g.classId,
            teacher: teacher ? `${teacher.firstName} ${teacher.lastName}` : 'TBA',
            finalGrade: g.finalGrade,
            remarks: g.remarks,
            status: g.status,
          }
        }),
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
          <h2>My Grades</h2>
          <p className="muted">Only approved grades are shown.</p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Subject</th><th>Teacher</th><th>Final grade</th><th>Remarks</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4} className="empty-row">No grades released yet.</td></tr>}
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.subject}</td>
                <td>{r.teacher}</td>
                <td><strong>{r.finalGrade ?? '—'}</strong></td>
                <td><span className={`badge badge--${(r.remarks ?? '').toLowerCase()}`}>{r.remarks ?? '—'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
