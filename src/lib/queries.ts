import { repo } from './firestore'
import type {
  Enrollment,
  EnrollmentClass,
  SchoolClass,
  Student,
  Subject,
} from '../types'

/** Students enrolled in a given class (via enrollment_classes → enrollments). */
export async function studentsInClass(classId: string): Promise<Student[]> {
  const links = await repo<EnrollmentClass>('enrollmentClasses').findWhere('classId', '==', classId)
  if (links.length === 0) return []
  const enrollments = await Promise.all(
    links.map((l) => repo<Enrollment>('enrollments').getById(l.enrollmentId)),
  )
  const studentIds = [...new Set(enrollments.filter(Boolean).map((e) => e!.studentId))]
  const students = await Promise.all(studentIds.map((id) => repo<Student>('students').getById(id)))
  return students.filter((s): s is Student => Boolean(s))
}

/** Classes a student is enrolled in (via enrollments → enrollment_classes). */
export async function classesForStudent(studentId: string): Promise<SchoolClass[]> {
  const enrollments = await repo<Enrollment>('enrollments').findWhere('studentId', '==', studentId)
  if (enrollments.length === 0) return []
  const linkLists = await Promise.all(
    enrollments.map((e) => repo<EnrollmentClass>('enrollmentClasses').findWhere('enrollmentId', '==', e.id)),
  )
  const classIds = [...new Set(linkLists.flat().map((l) => l.classId))]
  const classes = await Promise.all(classIds.map((id) => repo<SchoolClass>('classes').getById(id)))
  return classes.filter((c): c is SchoolClass => Boolean(c))
}

/** Build a `subjectId → "CODE - Name"` label resolver. */
export async function subjectLabeler() {
  const subjects = await repo<Subject>('subjects').getAll()
  const map = new Map(subjects.map((s) => [s.id, `${s.code} - ${s.name}`]))
  return (subjectId: string) => map.get(subjectId) ?? subjectId
}
