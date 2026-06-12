import { useEffect, useMemo, useState } from 'react'
import { repo, where } from '../../lib/firestore'
import { useCollection } from '../../lib/useCollection'
import type {
  Enrollment,
  GradeLevel,
  SchoolClass,
  SchoolYear,
  Section,
  Student,
  Subject,
} from '../../types'

/**
 * Enrollment flow: pick student → school year → grade level → section, the
 * system loads the section's classes, then confirms enrollment (writes an
 * `enrollments` doc plus one `enrollment_classes` link per class).
 */
export function EnrollStudent() {
  const { data: students } = useCollection<Student>('students')
  const { data: years } = useCollection<SchoolYear>('schoolYears')
  const { data: gradeLevels } = useCollection<GradeLevel>('gradeLevels')
  const { data: sections } = useCollection<Section>('sections')
  const { data: subjects } = useCollection<Subject>('subjects')

  const [studentId, setStudentId] = useState('')
  const [schoolYearId, setSchoolYearId] = useState('')
  const [gradeLevelId, setGradeLevelId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const sectionOptions = useMemo(
    () =>
      sections.filter(
        (s) =>
          (!gradeLevelId || s.gradeLevelId === gradeLevelId) &&
          (!schoolYearId || s.schoolYearId === schoolYearId),
      ),
    [sections, gradeLevelId, schoolYearId],
  )

  // Load the classes attached to the chosen section.
  useEffect(() => {
    if (!sectionId) {
      setClasses([])
      return
    }
    repo<SchoolClass>('classes')
      .findWhere('sectionId', '==', sectionId)
      .then(setClasses)
      .catch(() => setClasses([]))
  }, [sectionId])

  const subjectName = (id: string) => {
    const s = subjects.find((x) => x.id === id)
    return s ? `${s.code} - ${s.name}` : id
  }

  async function confirm() {
    if (!studentId || !schoolYearId || !gradeLevelId || !sectionId) {
      setMsg('Please complete all selections.')
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      // Guard against duplicate enrollment for the same student + year.
      const existing = await repo<Enrollment>('enrollments').getAll([
        where('studentId', '==', studentId),
        where('schoolYearId', '==', schoolYearId),
      ])
      if (existing.length) {
        setMsg('This student is already enrolled for the selected school year.')
        setBusy(false)
        return
      }

      const enrollment = await repo<Enrollment>('enrollments').create({
        studentId,
        schoolYearId,
        gradeLevelId,
        sectionId,
        status: 'ENROLLED',
        enrolledAt: new Date().toISOString(),
      })
      await Promise.all(
        classes.map((c) =>
          repo('enrollmentClasses').create({
            enrollmentId: enrollment.id,
            classId: c.id,
            status: 'ENROLLED',
          }),
        ),
      )
      setMsg(`Enrolled successfully into ${classes.length} class(es). Enrollment id: ${enrollment.id}`)
      setStudentId('')
      setSectionId('')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Enrollment failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Enroll Student</h2>
          <p className="muted">Assign a student to a section and its classes.</p>
        </div>
      </div>

      <div className="panel form-grid">
        <label className="field">
          <span className="field-label">Student *</span>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">— select —</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.firstName} {s.lastName} ({s.studentNumber})
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">School year *</span>
          <select value={schoolYearId} onChange={(e) => setSchoolYearId(e.target.value)}>
            <option value="">— select —</option>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Grade level *</span>
          <select value={gradeLevelId} onChange={(e) => { setGradeLevelId(e.target.value); setSectionId('') }}>
            <option value="">— select —</option>
            {gradeLevels.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Section *</span>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
            <option value="">— select —</option>
            {sectionOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {sectionId && (
        <div className="panel">
          <h3>Classes for this section ({classes.length})</h3>
          {classes.length === 0 ? (
            <p className="muted">No classes set up for this section yet.</p>
          ) : (
            <ul className="pill-list">
              {classes.map((c) => (
                <li key={c.id} className="pill">
                  {subjectName(c.subjectId)} · <em>{c.deliveryMode}</em>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {msg && <p className={msg.includes('success') ? 'form-success' : 'form-error'}>{msg}</p>}

      <button className="btn btn-primary" disabled={busy} onClick={confirm}>
        {busy ? 'Enrolling…' : 'Confirm enrollment'}
      </button>
    </div>
  )
}
