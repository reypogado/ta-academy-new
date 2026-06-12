import { useState } from 'react'
import { repo, type CollectionKey } from '../../lib/firestore'
import { SCHEMAS } from '../../config/schemas'
import type { BaseDoc } from '../../types'

interface ReportDef {
  key: string
  label: string
  collection: CollectionKey
  columns: { field: string; label: string }[]
}

const REPORTS: ReportDef[] = [
  {
    key: 'students',
    label: 'Student Master List',
    collection: 'students',
    columns: [
      { field: 'studentNumber', label: 'No.' },
      { field: 'lastName', label: 'Last name' },
      { field: 'firstName', label: 'First name' },
      { field: 'status', label: 'Status' },
    ],
  },
  {
    key: 'teachers',
    label: 'Teacher List',
    collection: 'teachers',
    columns: [
      { field: 'employeeNumber', label: 'No.' },
      { field: 'lastName', label: 'Last name' },
      { field: 'firstName', label: 'First name' },
      { field: 'department', label: 'Department' },
    ],
  },
  {
    key: 'classes',
    label: 'Class List',
    collection: 'classes',
    columns: [
      { field: 'subjectId', label: 'Subject' },
      { field: 'deliveryMode', label: 'Mode' },
      { field: 'isActive', label: 'Active' },
    ],
  },
  {
    key: 'enrollment',
    label: 'Enrollment Report',
    collection: 'enrollments',
    columns: [
      { field: 'studentId', label: 'Student' },
      { field: 'status', label: 'Status' },
      { field: 'enrolledAt', label: 'Enrolled at' },
    ],
  },
]

/** Simple report runner with CSV export. Reference ids are resolved to names. */
export function Reports() {
  const [active, setActive] = useState<ReportDef>(REPORTS[0])
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(false)

  async function run(def: ReportDef) {
    setActive(def)
    setLoading(true)
    const docs = await repo<BaseDoc>(def.collection).getAll()
    // Resolve any ref columns to readable labels using the schema registry.
    const schema = SCHEMAS[def.collection]
    const refMaps: Record<string, Record<string, string>> = {}
    if (schema) {
      for (const col of def.columns) {
        const fieldDef = schema.fields.find((f) => f.name === col.field)
        if (fieldDef?.type === 'ref' && fieldDef.refCollection) {
          const refDocs = await repo<BaseDoc>(fieldDef.refCollection).getAll()
          const rs = SCHEMAS[fieldDef.refCollection]
          refMaps[col.field] = Object.fromEntries(
            refDocs.map((d) => [d.id, rs ? rs.titleOf(d as Record<string, unknown>) : d.id]),
          )
        }
      }
    }
    setRows(
      docs.map((d) => {
        const row: Record<string, unknown> = {}
        for (const col of def.columns) {
          const raw = (d as Record<string, unknown>)[col.field]
          row[col.field] = refMaps[col.field]?.[raw as string] ?? raw
        }
        return row
      }),
    )
    setLoading(false)
  }

  function exportCsv() {
    const header = active.columns.map((c) => c.label).join(',')
    const body = rows
      .map((r) => active.columns.map((c) => `"${String(r[c.field] ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${active.key}-report.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Reports</h2>
          <p className="muted">Generate and export school reports.</p>
        </div>
        {rows.length > 0 && (
          <button className="btn btn-primary" onClick={exportCsv}>
            ⬇ Export CSV
          </button>
        )}
      </div>

      <div className="report-tabs">
        {REPORTS.map((r) => (
          <button
            key={r.key}
            className={`chip ${active.key === r.key ? 'chip--active' : ''}`}
            onClick={() => run(r)}
          >
            {r.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="muted">Generating…</p>
      ) : rows.length === 0 ? (
        <p className="muted">Pick a report above to generate it.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {active.columns.map((c) => (
                  <th key={c.field}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {active.columns.map((c) => (
                    <td key={c.field}>
                      {typeof r[c.field] === 'boolean' ? (r[c.field] ? '✓' : '—') : String(r[c.field] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
