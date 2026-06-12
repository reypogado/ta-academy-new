import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { repo } from '../lib/firestore'
import { useCollection } from '../lib/useCollection'
import { ANNOUNCEMENT_TYPES, type Announcement, type AnnouncementType } from '../types'

/** Shared feed: `canPost` adds a composer (admin/teacher); students read only. */
export function AnnouncementsFeed({ canPost }: { canPost: boolean }) {
  const { account } = useAuth()
  const { data, reload } = useCollection<Announcement>('announcements')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState<AnnouncementType>('GENERAL')
  const [audience, setAudience] = useState('ALL')
  const [busy, setBusy] = useState(false)

  async function post() {
    if (!account || !title) return
    setBusy(true)
    try {
      await repo<Announcement>('announcements').create({
        createdByUserId: account.id,
        title,
        content,
        type,
        audience,
        publishedAt: new Date().toISOString(),
      })
      setTitle('')
      setContent('')
      await reload()
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    if (!confirm('Remove this announcement? This cannot be undone.')) return
    await repo<Announcement>('announcements').remove(id)
    await reload()
  }

  const sorted = [...data].sort((a, b) =>
    (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt),
  )

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Announcements</h2>
          <p className="muted">{data.length} posted</p>
        </div>
      </div>

      {canPost && (
        <div className="panel">
          <h3>Post announcement</h3>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Title *</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Type</span>
              <select value={type} onChange={(e) => setType(e.target.value as AnnouncementType)}>
                {ANNOUNCEMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Audience</span>
              <select value={audience} onChange={(e) => setAudience(e.target.value)}>
                {['ALL', 'STUDENTS', 'TEACHERS', 'GRADE_LEVEL', 'SECTION', 'CLASS'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>
            <label className="field field--textarea">
              <span className="field-label">Content</span>
              <textarea rows={2} value={content} onChange={(e) => setContent(e.target.value)} />
            </label>
          </div>
          <button className="btn btn-primary" disabled={busy || !title} onClick={post}>
            {busy ? 'Posting…' : 'Publish'}
          </button>
        </div>
      )}

      <div className="feed">
        {sorted.length === 0 && <p className="muted">No announcements yet.</p>}
        {sorted.map((a) => (
          <article key={a.id} className="feed-card">
            <div className="feed-head">
              <span className={`badge badge--type`}>{a.type}</span>
              <span className="muted">{(a.publishedAt ?? a.createdAt).slice(0, 10)}</span>
              <span className="muted">· {a.audience}</span>
              {canPost && (
                <button
                  className="btn-link btn-link--danger"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => remove(a.id)}
                >
                  Remove
                </button>
              )}
            </div>
            <h3>{a.title}</h3>
            <p>{a.content}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
