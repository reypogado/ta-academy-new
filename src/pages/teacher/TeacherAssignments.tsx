import { useEffect, useState } from 'react'
import { useTeacherProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { ClassPicker } from '../../components/ClassPicker'
import {
  ASSIGNMENT_STATUSES,
  SUBMISSION_MODES,
  type Assignment,
  type AssignmentStatus,
  type SubmissionMode,
} from '../../types'

const BLANK = {
  title: '',
  instructions: '',
  submissionMode: 'ONLINE_UPLOAD' as SubmissionMode,
  dueDate: '',
  maxScore: 100,
  status: 'PUBLISHED' as AssignmentStatus,
}

/** Teacher creates/manages assignments scoped to one of their classes. */
export function TeacherAssignments() {
  const { teacher, loading } = useTeacherProfile()
  const [classId, setClassId] = useState('')
  const [list, setList] = useState<Assignment[]>([])
  const [form, setForm] = useState({ ...BLANK })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!classId) {
      setList([])
      return
    }
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId])

  async function reload() {
    setList(await repo<Assignment>('assignments').findWhere('classId', '==', classId))
  }

  async function create() {
    if (!teacher || !classId || !form.title) return
    setBusy(true)
    try {
      await repo<Assignment>('assignments').create({
        ...form,
        classId,
        teacherId: teacher.id,
        dueDate: form.dueDate || undefined,
      })
      setForm({ ...BLANK })
      await reload()
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this assignment?')) return
    await repo('assignments').remove(id)
    await reload()
  }

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!teacher) return <div className="page"><p className="muted">No teacher profile linked to your account.</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Assignments</h2>
          <p className="muted">Create online or physical-activity assignments.</p>
        </div>
      </div>

      <div className="panel form-grid">
        <ClassPicker teacherId={teacher.id} value={classId} onChange={setClassId} />
      </div>

      {classId && (
        <>
          <div className="panel">
            <h3>New assignment</h3>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Title *</span>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Submission mode</span>
                <select value={form.submissionMode} onChange={(e) => setForm({ ...form, submissionMode: e.target.value as SubmissionMode })}>
                  {SUBMISSION_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Due date</span>
                <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Max score</span>
                <input type="number" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span className="field-label">Status</span>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AssignmentStatus })}>
                  {ASSIGNMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="field field--textarea">
                <span className="field-label">Instructions</span>
                <textarea rows={2} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
              </label>
            </div>
            <button className="btn btn-primary" disabled={busy || !form.title} onClick={create}>
              {busy ? 'Saving…' : 'Create assignment'}
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Title</th><th>Mode</th><th>Due</th><th>Max</th><th>Status</th><th className="col-actions">Actions</th></tr>
              </thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan={6} className="empty-row">No assignments yet.</td></tr>}
                {list.map((a) => (
                  <tr key={a.id}>
                    <td>{a.title}</td>
                    <td>{a.submissionMode}</td>
                    <td>{a.dueDate?.slice(0, 10) ?? '—'}</td>
                    <td>{a.maxScore}</td>
                    <td><span className={`badge badge--${a.status.toLowerCase()}`}>{a.status}</span></td>
                    <td className="col-actions">
                      <button className="btn-link btn-link--danger" onClick={() => remove(a.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
