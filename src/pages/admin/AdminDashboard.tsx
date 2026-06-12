import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { repo, type CollectionKey } from '../../lib/firestore'
import { clearAllData } from '../../lib/seed'
import type { BaseDoc, Enrollment, FinalGrade, SchoolClass } from '../../types'

interface Stat {
  label: string
  value: number
  to: string
  accent?: boolean
}

/** Admin overview — counts pulled live from Firestore. */
export function AdminDashboard() {
  const [stats, setStats] = useState<Stat[] | null>(null)
  const [seedLog, setSeedLog] = useState<string[]>([])
  const [clearing, setClearing] = useState(false)

  async function runClear() {
    if (!confirm('Delete ALL data (students, teachers, classes, grades, everything)? The admin account is kept. This cannot be undone.')) return
    if (prompt('Type DELETE to confirm.') !== 'DELETE') return
    setClearing(true)
    setSeedLog([])
    try {
      await clearAllData((m) => setSeedLog((l) => [...l, m]))
    } catch (e) {
      setSeedLog((l) => [...l, `Error: ${e instanceof Error ? e.message : 'clear failed'}`])
    } finally {
      setClearing(false)
    }
  }

  useEffect(() => {
    async function load() {
      const count = async (k: CollectionKey) => (await repo<BaseDoc>(k).getAll()).length

      const [students, teachers, sections, subjects] = await Promise.all([
        count('students'),
        count('teachers'),
        count('sections'),
        count('subjects'),
      ])
      const classes = await repo<SchoolClass>('classes').getAll()
      const online = classes.filter((c) => c.deliveryMode === 'ONLINE' || c.deliveryMode === 'HYBRID').length
      const physical = classes.filter((c) => c.deliveryMode === 'FACE_TO_FACE' || c.deliveryMode === 'HYBRID').length

      const enrollments = await repo<Enrollment>('enrollments').getAll()
      const pendingEnroll = enrollments.filter((e) => e.status === 'PENDING').length

      const grades = await repo<FinalGrade>('finalGrades').getAll()
      const pendingGrades = grades.filter((g) => g.status === 'SUBMITTED').length

      setStats([
        { label: 'Students', value: students, to: '/admin/students' },
        { label: 'Teachers', value: teachers, to: '/admin/teachers' },
        { label: 'Sections', value: sections, to: '/admin/sections' },
        { label: 'Subjects', value: subjects, to: '/admin/subjects' },
        { label: 'Online classes', value: online, to: '/admin/classes' },
        { label: 'Physical classes', value: physical, to: '/admin/classes' },
        { label: 'Pending enrollments', value: pendingEnroll, to: '/admin/enrollments', accent: pendingEnroll > 0 },
        { label: 'Pending grade approvals', value: pendingGrades, to: '/admin/grades', accent: pendingGrades > 0 },
      ])
    }
    load().catch(() => setStats([]))
  }, [])

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Admin Dashboard</h2>
          <p className="muted">School-wide overview</p>
        </div>
      </div>

      {!stats ? (
        <p className="muted">Loading metrics…</p>
      ) : (
        <div className="stat-grid">
          {stats.map((s) => (
            <Link key={s.label} to={s.to} className={`stat-card ${s.accent ? 'stat-card--accent' : ''}`}>
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="panel">
        <h3>Quick setup</h3>
        <p className="muted">Follow this order to open a new school year.</p>
        <ol className="setup-steps">
          <li><Link to="/admin/schoolYears">Create school year</Link></li>
          <li><Link to="/admin/terms">Create terms / quarters</Link></li>
          <li><Link to="/admin/gradeLevels">Create grade levels</Link></li>
          <li><Link to="/admin/sections">Create sections</Link></li>
          <li><Link to="/admin/subjects">Create subjects</Link></li>
          <li><Link to="/admin/teachers">Create teachers</Link></li>
          <li><Link to="/admin/classes">Create classes &amp; set delivery mode</Link></li>
          <li><Link to="/admin/classSchedules">Add schedules</Link></li>
          <li><Link to="/admin/enroll">Enroll students</Link></li>
        </ol>
      </div>

      {/* <div className="panel">
        <h3>Demo data</h3>
        <p className="muted">
          Populate a sample school year, Grade 10 section, subjects (Math/Science online,
          PE face-to-face, Computer hybrid), classes and schedules.
        </p>
        <button className="btn btn-ghost" onClick={runSeed} disabled={seeding}>
          {seeding ? 'Seeding…' : '🌱 Seed demo data'}
        </button>
        {seedLog.length > 0 && (
          <ul className="muted" style={{ marginTop: 12, fontSize: '0.85rem' }}>
            {seedLog.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        )}
      </div> */}

      <div className="panel panel--danger">
        <h3>Danger zone</h3>
        <p className="muted">
          Permanently delete every record (students, teachers, classes, enrollments,
          grades, announcements…). The administrator account is preserved.
        </p>
        <button className="btn btn-danger" onClick={runClear} disabled={clearing}>
          {clearing ? 'Removing…' : '🗑️ Remove all data'}
        </button>
        {seedLog.length > 0 && (
          <ul className="muted" style={{ marginTop: 12, fontSize: '0.85rem' }}>
            {seedLog.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
