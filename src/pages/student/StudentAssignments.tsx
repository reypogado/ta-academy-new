import { useEffect, useState } from 'react'
import { useStudentProfile } from '../../lib/useProfile'
import { repo } from '../../lib/firestore'
import { classesForStudent, subjectLabeler } from '../../lib/queries'
import type {
  Assignment,
  AssignmentSubmission,
  SchoolClass,
} from '../../types'

interface Row {
  assignment: Assignment
  subjectLabel: string
  submission?: AssignmentSubmission
}

/** Student views published assignments for their classes and submits work. */
export function StudentAssignments() {
  const { student, loading } = useStudentProfile()
  const [rows, setRows] = useState<Row[]>([])
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    if (!student) return
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student])

  async function reload() {
    if (!student) return
    const classes = await classesForStudent(student.id)
    const classMap = new Map(classes.map((c: SchoolClass) => [c.id, c]))
    const label = await subjectLabeler()
    const all = await Promise.all(
      classes.map((c) => repo<Assignment>('assignments').findWhere('classId', '==', c.id)),
    )
    const assignments = all.flat().filter((a) => a.status === 'PUBLISHED')
    const submissions = await repo<AssignmentSubmission>('assignmentSubmissions').findWhere(
      'studentId',
      '==',
      student.id,
    )
    setRows(
      assignments.map((a) => {
        const cls = classMap.get(a.classId)
        return {
          assignment: a,
          subjectLabel: cls ? label(cls.subjectId) : a.classId,
          submission: submissions.find((s) => s.assignmentId === a.id),
        }
      }),
    )
  }

  async function submit(a: Assignment) {
    if (!student) return
    setBusy(a.id)
    try {
      const late = a.dueDate ? new Date() > new Date(a.dueDate) : false
      await repo<AssignmentSubmission>('assignmentSubmissions').create({
        assignmentId: a.id,
        studentId: student.id,
        answerText: draft[a.id] ?? '',
        submittedAt: new Date().toISOString(),
        status: late ? 'LATE' : 'SUBMITTED',
      })
      await reload()
    } finally {
      setBusy(null)
    }
  }

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>
  if (!student) return <div className="page"><p className="muted">No student profile linked to your account.</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Assignments</h2>
          <p className="muted">{rows.length} assignment(s)</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="muted">No assignments posted yet.</p>
      ) : (
        <div className="feed">
          {rows.map(({ assignment: a, subjectLabel, submission }) => (
            <article key={a.id} className="feed-card">
              <div className="feed-head">
                <span className="badge badge--type">{a.submissionMode}</span>
                <span className="muted">{subjectLabel}</span>
                {a.dueDate && <span className="muted">· due {a.dueDate.slice(0, 10)}</span>}
              </div>
              <h3>{a.title}</h3>
              {a.instructions && <p>{a.instructions}</p>}

              {submission ? (
                <p className="form-success">
                  Submitted ({submission.status})
                  {submission.score !== undefined ? ` · score ${submission.score}/${a.maxScore}` : ''}
                  {submission.feedback ? ` · “${submission.feedback}”` : ''}
                </p>
              ) : (
                <div className="inline-submit">
                  <textarea
                    rows={2}
                    placeholder="Type your answer or note a link to your upload…"
                    value={draft[a.id] ?? ''}
                    onChange={(e) => setDraft({ ...draft, [a.id]: e.target.value })}
                  />
                  <button className="btn btn-primary" disabled={busy === a.id} onClick={() => submit(a)}>
                    {busy === a.id ? 'Submitting…' : 'Submit'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
