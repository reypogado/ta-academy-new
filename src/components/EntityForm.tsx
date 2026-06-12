import { useEffect, useState } from 'react'
import type { FieldDef, CrudSchema } from '../config/schemas'
import { SCHEMAS } from '../config/schemas'
import { repo } from '../lib/firestore'
import type { BaseDoc } from '../types'

type RefOptions = Record<string, { id: string; label: string }[]>

/** Modal form that renders inputs from a schema's field definitions. */
export function EntityForm({
  schema,
  initial,
  onSubmit,
  onCancel,
}: {
  schema: CrudSchema
  initial?: Record<string, unknown>
  onSubmit: (values: Record<string, unknown>) => Promise<void>
  onCancel: () => void
}) {
  const [values, setValues] = useState<Record<string, unknown>>(initial ?? {})
  const [refOptions, setRefOptions] = useState<RefOptions>({})
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  // Load dropdown options for every ref field.
  useEffect(() => {
    const refs = schema.fields.filter((f) => f.type === 'ref' && f.refCollection)
    Promise.all(
      refs.map(async (f) => {
        const docs = await repo<BaseDoc>(f.refCollection!).getAll()
        const refSchema = SCHEMAS[f.refCollection!]
        const opts = docs.map((d) => ({
          id: d.id,
          label: refSchema
            ? refSchema.titleOf(d as Record<string, unknown>)
            : d.id,
        }))
        return [f.name, opts] as const
      }),
    ).then((entries) => setRefOptions(Object.fromEntries(entries)))
  }, [schema])

  function set(name: string, value: unknown) {
    setValues((v) => ({ ...v, [name]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    try {
      await onSubmit(values)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>
          {initial?.id ? 'Edit' : 'New'} {schema.singular}
        </h3>
        <form onSubmit={handleSubmit} className="entity-form">
          {schema.fields.map((f) => (
            <Field
              key={f.name}
              field={f}
              value={values[f.name]}
              options={refOptions[f.name]}
              onChange={(v) => set(f.name, v)}
            />
          ))}
          {err && <p className="form-error">{err}</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({
  field,
  value,
  options,
  onChange,
}: {
  field: FieldDef
  value: unknown
  options?: { id: string; label: string }[]
  onChange: (v: unknown) => void
}) {
  const id = `f-${field.name}`
  const common = { id, required: field.required }

  let input: React.ReactNode
  if (field.auto) {
    // Read-only auto-generated identifier (e.g. 6-digit student/employee no.).
    input = (
      <input
        id={id}
        type="text"
        value={(value as string) ?? ''}
        placeholder="Auto-generated (6 digits)"
        disabled
      />
    )
    return (
      <label className={`field field--${field.type}`} htmlFor={id}>
        <span className="field-label">{field.label}</span>
        {input}
      </label>
    )
  }
  switch (field.type) {
    case 'textarea':
      input = (
        <textarea
          {...common}
          rows={3}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )
      break
    case 'number':
      input = (
        <input
          {...common}
          type="number"
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        />
      )
      break
    case 'date':
      input = (
        <input {...common} type="date" value={(value as string)?.slice(0, 10) ?? ''} onChange={(e) => onChange(e.target.value)} />
      )
      break
    case 'time':
      input = <input {...common} type="time" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
      break
    case 'boolean':
      input = (
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
      )
      break
    case 'select':
      input = (
        <select {...common} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">— select —</option>
          {field.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )
      break
    case 'ref':
      input = (
        <select {...common} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">— select —</option>
          {options?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      )
      break
    default:
      input = <input {...common} type="text" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
  }

  return (
    <label className={`field field--${field.type}`} htmlFor={id}>
      <span className="field-label">
        {field.label}
        {field.required && <span className="req">*</span>}
      </span>
      {input}
    </label>
  )
}
