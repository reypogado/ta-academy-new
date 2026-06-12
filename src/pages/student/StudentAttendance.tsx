import { useEffect, useState } from 'react'
import { useStudentProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { subjectLabeler } from '../../lib/queries'
import type { AttendanceRecord, AttendanceSession, SchoolClass } from '../../types'

interface Row {
  date: string
  subject: string
  status: string
  remarks?: string
}

export function StudentAttendance() {
  const { student, loading } = useStudentProfile()
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    if (!student) return
    async function load() {
      const records = await repo<AttendanceRecord>('attendance').findWhere('studentId', '==', student!.id)
      const [sessions, classes, label] = await Promise.all([
        repo<AttendanceSession>('attendanceSessions').getAll(),
        repo<SchoolClass>('classes').getAll(),
        subjectLabeler(),
      ])
      const sessionMap = new Map(sessions.map((s) => [s.id, s]))
      const classMap = new Map(classes.map((c) => [c.id, c]))
      setRows(
        records
          .map((r) => {
            const session = sessionMap.get(r.attendanceSessionId)
            const cls = session ? classMap.get(session.classId) : undefined
            return {
              date: session?.attendanceDate ?? '—',
              subject: cls ? label(cls.subjectId) : '—',
              status: r.status,
              remarks: r.remarks,
            }
          })
          .sort((a, b) => b.date.localeCompare(a.date)),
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
          <h2>My Attendance</h2>
          <p className="muted">{rows.length} record(s)</p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Date</th><th>Subject</th><th>Status</th><th>Remarks</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4} className="empty-row">No attendance records yet.</td></tr>}
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.date}</td>
                <td>{r.subject}</td>
                <td><span className={`badge badge--${r.status.toLowerCase()}`}>{r.status}</span></td>
                <td>{r.remarks ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
