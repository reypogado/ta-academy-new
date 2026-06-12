import { useMemo } from 'react'
import { repo } from '../../lib/firestore'
import { useCollection } from '../../lib/useCollection'
import type { FinalGrade, GradeStatus, SchoolClass, Student, Subject } from '../../types'

const NEXT_ACTIONS: Partial<Record<GradeStatus, { label: string; to: GradeStatus; danger?: boolean }[]>> = {
  SUBMITTED: [
    { label: 'Approve', to: 'APPROVED' },
    { label: 'Return', to: 'RETURNED', danger: true },
  ],
  APPROVED: [{ label: 'Lock', to: 'LOCKED' }],
  RETURNED: [],
  DRAFT: [],
  LOCKED: [],
}

/** Admin reviews teacher-submitted final grades and approves / returns them. */
export function GradeApproval() {
  const { data: grades, reload } = useCollection<FinalGrade>('finalGrades')
  const { data: students } = useCollection<Student>('students')
  const { data: classes } = useCollection<SchoolClass>('classes')
  const { data: subjects } = useCollection<Subject>('subjects')

  const studentName = useMemo(
    () => (id: string) => {
      const s = students.find((x) => x.id === id)
      return s ? `${s.firstName} ${s.lastName}` : id
    },
    [students],
  )

  const classLabel = useMemo(
    () => (id: string) => {
      const c = classes.find((x) => x.id === id)
      if (!c) return id
      const subj = subjects.find((x) => x.id === c.subjectId)
      return subj ? `${subj.code}` : c.id
    },
    [classes, subjects],
  )

  async function setStatus(g: FinalGrade, status: GradeStatus) {
    await repo<FinalGrade>('finalGrades').update(g.id, { status })
    await reload()
  }

  const sorted = [...grades].sort((a) => (a.status === 'SUBMITTED' ? -1 : 1))

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Grade Approval</h2>
          <p className="muted">Review grades submitted by teachers.</p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Class</th>
              <th>Initial</th>
              <th>Final</th>
              <th>Remarks</th>
              <th>Status</th>
              <th className="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr><td colSpan={7} className="empty-row">No final grades yet.</td></tr>
            )}
            {sorted.map((g) => (
              <tr key={g.id}>
                <td>{studentName(g.studentId)}</td>
                <td>{classLabel(g.classId)}</td>
                <td>{g.initialGrade ?? '—'}</td>
                <td>{g.finalGrade ?? '—'}</td>
                <td>{g.remarks ?? '—'}</td>
                <td>
                  <span className={`badge badge--${g.status.toLowerCase()}`}>{g.status}</span>
                </td>
                <td className="col-actions">
                  {(NEXT_ACTIONS[g.status] ?? []).map((a) => (
                    <button
                      key={a.to}
                      className={`btn-link ${a.danger ? 'btn-link--danger' : ''}`}
                      onClick={() => setStatus(g, a.to)}
                    >
                      {a.label}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
