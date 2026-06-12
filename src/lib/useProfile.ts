import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { repo } from './firestore'
import type { Student, Teacher } from '../types'

/** Resolve the Teacher record linked to the signed-in user (by uid). */
export function useTeacherProfile() {
  const { firebaseUser } = useAuth()
  const [teacher, setTeacher] = useState<Teacher | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!firebaseUser) return
    repo<Teacher>('teachers')
      .findWhere('userId', '==', firebaseUser.uid)
      .then((t) => setTeacher(t[0] ?? null))
      .finally(() => setLoading(false))
  }, [firebaseUser])

  return { teacher, loading }
}

/** Resolve the Student record linked to the signed-in user (by uid). */
export function useStudentProfile() {
  const { firebaseUser } = useAuth()
  const [student, setStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!firebaseUser) return
    repo<Student>('students')
      .findWhere('userId', '==', firebaseUser.uid)
      .then((s) => setStudent(s[0] ?? null))
      .finally(() => setLoading(false))
  }, [firebaseUser])

  return { student, loading }
}
