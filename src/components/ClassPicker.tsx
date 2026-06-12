import { useEffect, useState } from 'react'
import { repo } from '../lib/firestore'
import { subjectLabeler } from '../lib/queries'
import type { SchoolClass } from '../types'

/** Dropdown of a teacher's classes, labeled by subject + delivery mode. */
export function ClassPicker({
  teacherId,
  value,
  onChange,
}: {
  teacherId: string
  value: string
  onChange: (classId: string) => void
}) {
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [label, setLabel] = useState<(id: string) => string>(() => (id: string) => id)

  useEffect(() => {
    async function load() {
      const [cls, labeler] = await Promise.all([
        repo<SchoolClass>('classes').findWhere('teacherId', '==', teacherId),
        subjectLabeler(),
      ])
      setClasses(cls)
      setLabel(() => labeler)
    }
    load()
  }, [teacherId])

  return (
    <label className="field">
      <span className="field-label">Class</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— select class —</option>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>
            {label(c.subjectId)} · {c.deliveryMode}
          </option>
        ))}
      </select>
    </label>
  )
}
