import type { Role } from '../types'

/** Roles a user may pick when self-registering (admin stays static). */
export const REGISTERABLE_ROLES: Role[] = ['STUDENT', 'TEACHER', 'PARENT']

/** Where each role lands after login. */
export const HOME_BY_ROLE: Record<Role, string> = {
  ADMIN: '/admin',
  SUPER_ADMIN: '/admin',
  REGISTRAR: '/admin',
  CASHIER: '/admin',
  TEACHER: '/teacher',
  STUDENT: '/student',
  PARENT: '/student',
}
