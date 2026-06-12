import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth'
import { auth } from '../firebase/config'
import { repo } from '../lib/firestore'
import {
  ADMIN_DISPLAY_NAME,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_USERNAME,
} from './adminAccount'
import { REGISTERABLE_ROLES } from './roles'
import type { Role, Student, Teacher, UserAccount } from '../types'

interface AuthContextValue {
  firebaseUser: FirebaseUser | null
  account: UserAccount | null
  role: Role | null
  loading: boolean
  /** Sign in with the static admin username/password. */
  loginAsAdmin: (username: string, password: string) => Promise<void>
  /** Sign in with email or school ID and password. */
  signIn: (identifier: string, password: string) => Promise<void>
  /** Self-registration for non-admin roles. */
  register: (
    email: string,
    password: string,
    displayName: string,
    role: Role,
  ) => Promise<UserAccount>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null)
  const [account, setAccount] = useState<UserAccount | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser)
      if (fbUser) {
        // The user profile (role, status) lives in Firestore keyed by uid.
        let acct = await repo<UserAccount>('users').getById(fbUser.uid)
        // Guarantee the static admin always resolves to an ADMIN profile.
        if (!acct && fbUser.email === ADMIN_EMAIL) {
          acct = await repo<UserAccount>('users').upsert(fbUser.uid, {
            email: ADMIN_EMAIL,
            displayName: ADMIN_DISPLAY_NAME,
            role: 'ADMIN',
            status: 'ACTIVE',
          })
        }
        setAccount(acct)
      } else {
        setAccount(null)
      }
      setLoading(false)
    })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      account,
      role: account?.role ?? null,
      loading,
      async loginAsAdmin(username, password) {
        if (username.trim().toLowerCase() !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
          throw new Error('Invalid administrator credentials.')
        }
        // Sign in to the backing Firebase account, provisioning it on first use.
        try {
          await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD)
        } catch {
          const cred = await createUserWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD)
          await updateProfile(cred.user, { displayName: ADMIN_DISPLAY_NAME })
          // onAuthStateChanged writes the ADMIN profile doc.
        }
      },
      async signIn(identifier, password) {
        const id = identifier.trim()
        let email = id

        if (!id.includes('@')) {
          const userAccount = await repo<UserAccount>('users').getById(id)
          if (userAccount?.email) {
            email = userAccount.email
          } else {
            const student = (await repo<Student>('students').findWhere('studentNumber', '==', id))[0]
            if (student?.userId) {
              const studentAccount = await repo<UserAccount>('users').getById(student.userId)
              if (studentAccount?.email) email = studentAccount.email
            }
          }

          if (email === id) {
            const teacher = (await repo<Teacher>('teachers').findWhere('employeeNumber', '==', id))[0]
            if (teacher?.userId) {
              const teacherAccount = await repo<UserAccount>('users').getById(teacher.userId)
              if (teacherAccount?.email) email = teacherAccount.email
            }
          }

          if (email === id) {
            throw new Error('No matching student or teacher account found for that ID.')
          }
        }

        await signInWithEmailAndPassword(auth, email, password)
      },
      async register(email, password, displayName, role) {
        // Admin is static — never self-registerable.
        const safeRole: Role = REGISTERABLE_ROLES.includes(role) ? role : 'STUDENT'
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(cred.user, { displayName })
        return repo<UserAccount>('users').upsert(cred.user.uid, {
          email,
          displayName,
          role: safeRole,
          status: 'ACTIVE',
        })
      },
      async logout() {
        await signOut(auth)
      },
    }),
    [firebaseUser, account, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
