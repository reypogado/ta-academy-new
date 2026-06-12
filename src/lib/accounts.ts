import { initializeApp, deleteApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth'
import { app } from '../firebase/config'
import { repo, type CollectionKey } from '../lib/firestore'
import type { Role, UserAccount } from '../types'

/**
 * Default login password = capitalized last name + birth date as MMDDYY.
 * e.g. lastName "Test", birthDate "2026-01-01" -> "Test010126".
 * Parses the YYYY-MM-DD string directly to avoid timezone shifts.
 */
export function passwordFrom(lastName: string, birthDate: string): string {
  const [yyyy, mm, dd] = birthDate.split('-')
  if (!yyyy || !mm || !dd) throw new Error('Invalid birth date.')
  const ln = lastName.replace(/\s+/g, '')
  const cap = ln.charAt(0).toUpperCase() + ln.slice(1).toLowerCase()
  return `${cap}${mm}${dd}${yyyy.slice(-2)}`
}

export interface CreatedAccount {
  schoolId: string
  email: string
  password: string
  uid: string
}

/**
 * Provision a Firebase Auth login account for a student or teacher record.
 *
 * Uses a throwaway secondary Firebase app so creating the account does NOT
 * sign the admin out. Writes the `users/{uid}` profile and links `userId`
 * back onto the student/teacher record so the School-ID login can resolve it.
 */
export async function createLoginAccount(
  collectionKey: Extract<CollectionKey, 'students' | 'teachers'>,
  record: Record<string, unknown>,
): Promise<CreatedAccount> {
  const isStudent = collectionKey === 'students'
  const role: Role = isStudent ? 'STUDENT' : 'TEACHER'
  const schoolId = String((isStudent ? record.studentNumber : record.employeeNumber) ?? '').trim()
  const lastName = String(record.lastName ?? '').trim()
  const firstName = String(record.firstName ?? '').trim()
  const birthDate = String(record.birthDate ?? '').trim()

  if (!schoolId) throw new Error('Missing ID number.')
  if (!birthDate) throw new Error('Add a Birth date first — it is used for the password.')
  if (record.userId) throw new Error('This person already has a login account.')

  const password = passwordFrom(lastName, birthDate)
  const domain = isStudent ? 'students' : 'teachers'
  const email = `${schoolId}@${domain}.transform-academy.app`
  const displayName = `${firstName} ${lastName}`.trim()

  // Secondary app keeps the admin's session intact during account creation.
  const secondary = initializeApp(app.options, `account-creator-${Date.now()}`)
  const secAuth = getAuth(secondary)
  try {
    const cred = await createUserWithEmailAndPassword(secAuth, email, password)
    await updateProfile(cred.user, { displayName })
    const uid = cred.user.uid
    await repo<UserAccount>('users').upsert(uid, { email, displayName, role, status: 'ACTIVE' })
    await repo(collectionKey).update(record.id as string, { userId: uid })
    await signOut(secAuth)
    return { schoolId, email, password, uid }
  } finally {
    await deleteApp(secondary)
  }
}
