import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { SCHEMAS, type CrudSchema, type FieldDef } from '../config/schemas'
import { repo, type CollectionKey } from '../lib/firestore'
import { useCollection } from '../lib/useCollection'
import { EntityForm } from './EntityForm'
import { createLoginAccount } from '../lib/accounts'
import type { BaseDoc } from '../types'

/** Generate a 6-digit numeric id (100000–999999) not in `existing`. */
function generateSixDigitId(existing: Set<string>): string {
  let id: string
  do {
    id = String(Math.floor(100000 + Math.random() * 900000))
  } while (existing.has(id))
  return id
}

/**
 * Data-driven management page. Reads the schema for the collection (either an
 * explicit prop or the `:collection` route param) and renders a table with
 * create / edit / delete backed by the Firestore repository.
 */
export function CrudPage({ collectionKey }: { collectionKey?: CollectionKey }) {
  const params = useParams()
  const key = (collectionKey ?? (params.collection as CollectionKey)) as CollectionKey
  const schema = SCHEMAS[key]

  if (!schema) {
    return <div className="page"><h2>Unknown section</h2><p>No schema for “{key}”.</p></div>
  }
  return <CrudInner schema={schema} collectionKey={key} />
}

function CrudInner({ schema, collectionKey }: { schema: CrudSchema; collectionKey: CollectionKey }) {
  const { data, loading, error, reload } = useCollection<BaseDoc>(collectionKey, [], [collectionKey])
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null)
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [refLabels, setRefLabels] = useState<Record<string, Record<string, string>>>({})

  const listFields = useMemo(
    () => schema.fields.filter((f) => f.inList !== false),
    [schema],
  )

  // Resolve labels for ref columns so the table shows names, not ids.
  useEffect(() => {
    const refFields = listFields.filter((f) => f.type === 'ref' && f.refCollection)
    Promise.all(
      refFields.map(async (f) => {
        const docs = await repo<BaseDoc>(f.refCollection!).getAll()
        const rs = SCHEMAS[f.refCollection!]
        const map: Record<string, string> = {}
        docs.forEach((d) => {
          map[d.id] = rs ? rs.titleOf(d as Record<string, unknown>) : d.id
        })
        return [f.name, map] as const
      }),
    ).then((entries) => setRefLabels(Object.fromEntries(entries)))
  }, [listFields])

  const filtered = useMemo(() => {
    if (!search.trim()) return data
    const q = search.toLowerCase()
    return data.filter((d) =>
      JSON.stringify(d).toLowerCase().includes(q),
    )
  }, [data, search])

  async function handleSave(values: Record<string, unknown>) {
    const r = repo<BaseDoc>(collectionKey)
    if (editing?.id) {
      await r.update(editing.id as string, values)
    } else {
      // Fill any auto fields (e.g. studentNumber / employeeNumber) with a
      // unique 6-digit id not already present in the collection.
      for (const f of schema.fields) {
        if (f.auto && !values[f.name]) {
          const existing = new Set(data.map((d) => String((d as Record<string, unknown>)[f.name] ?? '')))
          values[f.name] = generateSixDigitId(existing)
        }
      }
      await r.create(values)
    }
    setEditing(null)
    setCreating(false)
    await reload()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this record? This cannot be undone.')) return
    await repo<BaseDoc>(collectionKey).remove(id)
    await reload()
  }

  const canCreateAccount = collectionKey === 'students' || collectionKey === 'teachers'

  async function handleCreateAccount(d: Record<string, unknown>) {
    try {
      const res = await createLoginAccount(
        collectionKey as 'students' | 'teachers',
        d,
      )
      alert(
        `✅ Login account created.\n\n` +
          `School ID: ${res.schoolId}\n` +
          `Password: ${res.password}\n\n` +
          `Share these with the ${collectionKey === 'students' ? 'student' : 'teacher'}. ` +
          `They sign in on the portal with the School ID + password.`,
      )
      await reload()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not create account.'
      alert(
        msg.includes('email-already-in-use')
          ? 'A login account already exists for this ID.'
          : `Could not create account: ${msg}`,
      )
    }
  }

  function renderCell(f: FieldDef, d: Record<string, unknown>) {
    const v = d[f.name]
    if (f.type === 'ref') return refLabels[f.name]?.[v as string] ?? (v as string) ?? '—'
    if (f.type === 'boolean') return v ? '✓' : '—'
    if (v === undefined || v === null || v === '') return '—'
    return String(v)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>{schema.plural}</h2>
          <p className="muted">{data.length} record{data.length === 1 ? '' : 's'}</p>
        </div>
        <div className="page-head-actions">
          <input
            className="search"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            + New {schema.singular}
          </button>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {listFields.map((f) => (
                  <th key={f.name}>{f.label}</th>
                ))}
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={listFields.length + 1} className="empty-row">
                    No records yet.
                  </td>
                </tr>
              )}
              {filtered.map((d) => (
                <tr key={d.id}>
                  {listFields.map((f) => (
                    <td key={f.name}>{renderCell(f, d as Record<string, unknown>)}</td>
                  ))}
                  <td className="col-actions">
                    {canCreateAccount &&
                      ((d as Record<string, unknown>).userId ? (
                        <span className="badge badge--approved" title="Has a login account">✓ login</span>
                      ) : (
                        <button
                          className="btn-link"
                          onClick={() => handleCreateAccount(d as Record<string, unknown>)}
                        >
                          Create login
                        </button>
                      ))}
                    <button className="btn-link" onClick={() => setEditing(d as Record<string, unknown>)}>
                      Edit
                    </button>
                    <button className="btn-link btn-link--danger" onClick={() => handleDelete(d.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(creating || editing) && (
        <EntityForm
          schema={schema}
          initial={editing ?? undefined}
          onSubmit={handleSave}
          onCancel={() => {
            setCreating(false)
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
