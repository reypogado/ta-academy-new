import { useEffect, useState } from 'react'
import { useTeacherProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { studentsInClass } from '../../lib/queries'
import { ClassPicker } from '../../components/ClassPicker'
import {
  GRADE_REMARKS,
  type FinalGrade,
  type GradeRemark,
  type SchoolClass,
  type Student,
} from '../../types'

interface Row {
  student: Student
  grade?: number
  remarks?: GradeRemark
  existing?: FinalGrade
}

/** Input final grades per student and submit them for admin approval. */
export function TeacherGrades() {
  const { teacher, loading } = useTeacherProfile()
  const [classId, setClassId] = useState('')
  const [termId, setTermId] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!classId) {
      setRows([])
      return
    }
    async function load() {
      const cls = await repo<SchoolClass>('classes').getById(classId)
      setTermId(cls?.termId ?? '')
      const students = await studentsInClass(classId)
      const existing = await repo<FinalGrade>('finalGrades').findWhere('classId', '==', classId)
      setRows(
        students.map((s) => {
          const g = existing.find((e) => e.studentId === s.id)
          return { student: s, grade: g?.finalGrade, remarks: g?.remarks, existing: g }
        }),
      )
    }
    load()
  }, [classId])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!teacher) return <div className="page"><p className="muted">No teacher profile linked to your account.</p></div>

  function autoRemark(grade?: number): GradeRemark {
    if (grade === undefined) return 'NO_GRADE'
    return grade >= 75 ? 'PASSED' : 'FAILED'
  }

  async function submitAll() {
    setBusy(true)
    setMsg(null)
    try {
      await Promise.all(
        rows.map(async (r) => {
          const payload: Partial<FinalGrade> = {
            studentId: r.student.id,
            classId,
            termId,
            initialGrade: r.grade,
            finalGrade: r.grade,
            remarks: r.remarks ?? autoRemark(r.grade),
            status: 'SUBMITTED',
          }
          if (r.existing) {
            // Don't overwrite grades the admin already locked.
            if (r.existing.status === 'LOCKED') return
            await repo<FinalGrade>('finalGrades').update(r.existing.id, payload)
          } else {
            await repo<FinalGrade>('finalGrades').create(payload)
          }
        }),
      )
      setMsg('Grades submitted for approval.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Grades</h2>
          <p className="muted">Encode and submit final grades (passing ≥ 75).</p>
        </div>
      </div>

      <div className="panel form-grid">
        <ClassPicker teacherId={teacher.id} value={classId} onChange={setClassId} />
      </div>

      {classId && (
        <div className="panel">
          <h3>Students ({rows.length})</h3>
          {rows.length === 0 ? (
            <p className="muted">No enrolled students.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Student</th><th>Final grade</th><th>Remarks</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.student.id}>
                      <td>{r.student.firstName} {r.student.lastName}</td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          style={{ width: 90 }}
                          value={r.grade ?? ''}
                          disabled={r.existing?.status === 'LOCKED'}
                          onChange={(e) => {
                            const grade = e.target.value === '' ? undefined : Number(e.target.value)
                            setRows((rs) => rs.map((x, j) => (j === i ? { ...x, grade, remarks: autoRemark(grade) } : x)))
                          }}
                        />
                      </td>
                      <td>
                        <select
                          value={r.remarks ?? autoRemark(r.grade)}
                          disabled={r.existing?.status === 'LOCKED'}
                          onChange={(e) =>
                            setRows((rs) => rs.map((x, j) => (j === i ? { ...x, remarks: e.target.value as GradeRemark } : x)))
                          }
                        >
                          {GRADE_REMARKS.map((rm) => (
                            <option key={rm} value={rm}>{rm}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`badge badge--${(r.existing?.status ?? 'DRAFT').toLowerCase()}`}>
                          {r.existing?.status ?? 'DRAFT'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {msg && <p className={msg.includes('submitted') ? 'form-success' : 'form-error'}>{msg}</p>}
          <button className="btn btn-primary" disabled={busy || rows.length === 0} onClick={submitAll}>
            {busy ? 'Submitting…' : 'Submit grades for approval'}
          </button>
        </div>
      )}
    </div>
  )
}
