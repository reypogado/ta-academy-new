import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  type QueryConstraint,
  type WhereFilterOp,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import type { BaseDoc } from '../types'

/**
 * Thin generic repository over a Firestore collection. Every entity in the
 * portal is stored as a top-level collection, so one typed repo per collection
 * gives the whole app CRUD without bespoke code.
 */
export class Repository<T extends BaseDoc> {
  readonly path: string

  constructor(path: string) {
    this.path = path
  }

  private get col() {
    return collection(db, this.path)
  }

  private stamp(): Pick<BaseDoc, 'updatedAt'> {
    return { updatedAt: new Date().toISOString() }
  }

  /** Strip server-managed fields a caller should never write directly. */
  private clean(data: Partial<T>): Record<string, unknown> {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = data as BaseDoc
    // Drop undefined — Firestore rejects undefined field values.
    return Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v !== undefined),
    )
  }

  async getAll(constraints: QueryConstraint[] = []): Promise<T[]> {
    const snap = await getDocs(query(this.col, ...constraints))
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T)
  }

  async getById(id: string): Promise<T | null> {
    const snap = await getDoc(doc(db, this.path, id))
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null
  }

  /** Query helper: `where(field, op, value)` then optional order. */
  async findWhere(
    field: string,
    op: WhereFilterOp,
    value: unknown,
    orderField?: string,
  ): Promise<T[]> {
    const constraints: QueryConstraint[] = [where(field, op, value)]
    if (orderField) constraints.push(orderBy(orderField))
    return this.getAll(constraints)
  }

  async create(data: Partial<T>): Promise<T> {
    const now = new Date().toISOString()
    const payload = { ...this.clean(data), createdAt: now, updatedAt: now }
    const ref = await addDoc(this.col, payload)
    return { id: ref.id, ...payload } as T
  }

  /** Create or overwrite at a known id (used for user docs keyed by uid). */
  async upsert(id: string, data: Partial<T>): Promise<T> {
    const now = new Date().toISOString()
    const existing = await this.getById(id)
    const payload = {
      ...this.clean(data),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await setDoc(doc(db, this.path, id), payload, { merge: true })
    return { id, ...payload } as T
  }

  async update(id: string, data: Partial<T>): Promise<void> {
    await updateDoc(doc(db, this.path, id), {
      ...this.clean(data),
      ...this.stamp(),
    })
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(db, this.path, id))
  }
}

/** Collection names — single source of truth for Firestore paths. */
export const COLLECTIONS = {
  users: 'users',
  students: 'students',
  teachers: 'teachers',
  guardians: 'guardians',
  studentGuardians: 'student_guardians',
  schoolYears: 'school_years',
  terms: 'terms',
  gradeLevels: 'grade_levels',
  sections: 'sections',
  subjects: 'subjects',
  rooms: 'rooms',
  classes: 'classes',
  classSchedules: 'class_schedules',
  enrollments: 'enrollments',
  enrollmentClasses: 'enrollment_classes',
  attendanceSessions: 'attendance_sessions',
  attendance: 'attendance',
  gradingTemplates: 'grading_templates',
  gradeComponents: 'grade_components',
  gradeItems: 'grade_items',
  studentScores: 'student_scores',
  finalGrades: 'final_grades',
  assignments: 'assignments',
  assignmentSubmissions: 'assignment_submissions',
  announcements: 'announcements',
  notifications: 'notifications',
  calendarEvents: 'calendar_events',
  auditLogs: 'audit_logs',
  settings: 'settings',
} as const

export type CollectionKey = keyof typeof COLLECTIONS

/** Cached repository instances, one per collection. */
const repoCache = new Map<string, Repository<BaseDoc>>()

export function repo<T extends BaseDoc>(key: CollectionKey): Repository<T> {
  const path = COLLECTIONS[key]
  if (!repoCache.has(path)) repoCache.set(path, new Repository<BaseDoc>(path))
  return repoCache.get(path) as unknown as Repository<T>
}

export { where, orderBy } from 'firebase/firestore'
