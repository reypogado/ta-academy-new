import { useEffect, useState } from 'react'
import { useTeacherProfile } from '../../lib/useProfile'
import { repo, where } from '../../lib/firestore'
import { studentsInClass } from '../../lib/queries'
import { ClassPicker } from '../../components/ClassPicker'
import {
  ATTENDANCE_STATUSES,
  type AttendanceRecord,
  type AttendanceSession,
  type SchoolClass,
  type Student,
  type AttendanceStatus,
} from '../../types'

/**
 * Take attendance for a class on a date. Opens (or reuses) an
 * attendance_session and writes one attendance record per student. Supports
 * the PE statuses (NO_UNIFORM, MEDICAL_EXCUSE, OBSERVED_ONLY) out of the box.
 */
export function TeacherAttendance() {
  const { teacher, loading } = useTeacherProfile()
  const [classId, setClassId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [roster, setRoster] = useState<Student[]>([])
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!classId) {
      setRoster([])
      return
    }
    studentsInClass(classId).then((students) => {
      setRoster(students)
      setMarks(Object.fromEntries(students.map((s) => [s.id, 'PRESENT' as AttendanceStatus])))
    })
  }, [classId])

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!teacher) return <div className="page"><p className="muted">No teacher profile linked to your account.</p></div>

  async function save() {
    if (!classId) {
      setMsg('Pick a class first.')
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      const cls = await repo<SchoolClass>('classes').getById(classId)
      // Reuse an existing session for this class+date, else open one.
      const existing = await repo<AttendanceSession>('attendanceSessions').getAll([
        where('classId', '==', classId),
        where('attendanceDate', '==', date),
      ])
      const session =
        existing[0] ??
        (await repo<AttendanceSession>('attendanceSessions').create({
          classId,
          attendanceDate: date,
          deliveryMode: cls?.deliveryMode ?? 'ONLINE',
          openedByTeacherId: teacher!.id,
          status: 'SUBMITTED',
        }))

      await Promise.all(
        roster.map((s) =>
          repo<AttendanceRecord>('attendance').create({
            attendanceSessionId: session.id,
            studentId: s.id,
            status: marks[s.id] ?? 'PRESENT',
            recordedByTeacherId: teacher!.id,
          }),
        ),
      )
      setMsg(`Attendance saved for ${roster.length} student(s).`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Attendance</h2>
          <p className="muted">Mark online or physical class attendance.</p>
        </div>
      </div>

      <div className="panel form-grid">
        <ClassPicker teacherId={teacher.id} value={classId} onChange={setClassId} />
        <label className="field">
          <span className="field-label">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      {classId && (
        <div className="panel">
          <h3>Class list ({roster.length})</h3>
          {roster.length === 0 ? (
            <p className="muted">No enrolled students for this class.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Student</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {roster.map((s) => (
                    <tr key={s.id}>
                      <td>{s.firstName} {s.lastName} <span className="muted">({s.studentNumber})</span></td>
                      <td>
                        <select
                          value={marks[s.id] ?? 'PRESENT'}
                          onChange={(e) => setMarks((m) => ({ ...m, [s.id]: e.target.value as AttendanceStatus }))}
                        >
                          {ATTENDANCE_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {msg && <p className={msg.includes('saved') ? 'form-success' : 'form-error'}>{msg}</p>}
          <button className="btn btn-primary" disabled={busy || roster.length === 0} onClick={save}>
            {busy ? 'Saving…' : 'Save attendance'}
          </button>
        </div>
      )}
    </div>
  )
}
