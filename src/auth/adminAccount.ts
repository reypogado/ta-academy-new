/**
 * Static administrator credentials.
 *
 * Registration is disabled in this build — the only way in is this fixed
 * admin login. The username maps to a real (auto-provisioned) Firebase Auth
 * email account so Firestore security rules that depend on `request.auth`
 * keep working. Change the password here (and in Firebase Auth) to rotate it.
 */
export const ADMIN_USERNAME = 'admin'
export const ADMIN_PASSWORD = 'Taadmin2026'

/** Synthetic email the `admin` username is provisioned under in Firebase Auth. */
export const ADMIN_EMAIL = 'admin@transform-academy.app'
export const ADMIN_DISPLAY_NAME = 'Administrator'
