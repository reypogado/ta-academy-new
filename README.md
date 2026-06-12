# Transform Academy — Hybrid School Portal

A role-based school management portal (Admin / Teacher / Student) for a hybrid
school that runs **online**, **face-to-face**, and **hybrid** classes. Built with
**React 19 + TypeScript + Vite** and **Firebase (Auth + Firestore)** as the backend.

The design follows a single rule: every class and every schedule carries a
**delivery mode** (`ONLINE` / `FACE_TO_FACE` / `HYBRID`), so the same portal
handles Google Meet lectures, PE in the gym, and split lab schedules.

---

## Quick start

```bash
yarn install
yarn dev            # http://localhost:5173
```

Firebase config is already wired in `.env.local` for the `transform-academy`
project. (See `.env.example` for the variable list if you switch projects.)

### First run

All roles can sign in. The **administrator is static** (no registration);
teachers / students / parents self-register with email + password.

```
Admin (static)
  username: admin
  password: Taadmin2026
```

The admin username is backed by a real Firebase Auth account that is
auto-provisioned on first login (so Firestore security rules keep working).
**Enable Email/Password sign-in** in Firebase console → Authentication →
Sign-in method before first use.

1. Sign in as admin.
2. On the Admin dashboard, click **🌱 Seed demo data** to create a sample
   school year, Grade 10 section, subjects (Math/Science online, PE
   face-to-face, Computer hybrid), classes and schedules.
3. Have teachers/students **Register** (they pick role TEACHER / STUDENT /
   PARENT — admin is not self-registerable). Then create their Teacher/Student
   record under the admin tables and paste their account `uid` (shown on their
   dashboard) into the profile's *Linked account* field.
4. Use **Enrollment** to enroll the student into the section — that wires the
   student into all of the section's classes.

> Static admin credentials live in `src/auth/adminAccount.ts`. Deploy
> `firestore.rules` before production.

---

## Roles & routing

| Role | Home | Capabilities |
|------|------|--------------|
| **Admin** (also Super Admin / Registrar / Cashier) | `/admin` | Full school setup, enrollment, grade approval, reports |
| **Teacher** | `/teacher` | Assigned classes, attendance, assignments, grade submission |
| **Student** (also Parent) | `/student` | Subjects, schedule, assignments, approved grades, attendance |

Login → `AuthContext` reads the user's `/users/{uid}` doc → `ProtectedRoute`
redirects to the role's dashboard. See `src/auth/`.

---

## What's implemented

**Admin** — metadata-driven CRUD for every collection (students, teachers,
users, guardians, school years, terms, grade levels, sections, subjects,
classes, schedules, grading templates/components, calendar, rooms, settings),
plus dedicated screens: **Enroll Student** flow, **Grade Approval**
(submit → approve / return → lock), **Reports** with CSV export, and
**Announcements**.

**Teacher** — dashboard with today's classes, **My Classes** + rosters,
**Attendance** (online & physical, incl. PE statuses `NO_UNIFORM` /
`MEDICAL_EXCUSE` / `OBSERVED_ONLY`), **Assignments**, **Grades** (encode →
submit for approval, auto pass/fail at ≥75), weekly **Schedule**, announcements.

**Student** — dashboard with today's classes + join links, **My Subjects**,
weekly **Schedule**, **Assignments** (view + submit), **Grades** (approved
only), **Attendance**, announcements.

---

## Architecture

```
React (Vite, react-router) ──► Firebase Auth ──► Cloud Firestore
                              AuthContext        Repository<T> (generic CRUD)
```

- `src/firebase/config.ts` — Firebase init (+ emulator toggle).
- `src/types/` — domain model: every entity and enum from the spec.
- `src/lib/firestore.ts` — `Repository<T>` generic CRUD + `COLLECTIONS` registry.
- `src/lib/queries.ts` — cross-collection helpers (class rosters, student classes).
- `src/config/schemas.ts` — field metadata that powers the generic CRUD UI.
- `src/config/navigation.ts` — per-role sidebars.
- `src/components/` — `Layout`, `CrudPage`, `EntityForm`, `WeeklySchedule`,
  `AnnouncementsFeed`, `ClassPicker`, `Logo`.
- `src/pages/{admin,teacher,student}/` — role screens.

### Adding a managed collection

1. Add the interface to `src/types/`.
2. Add the path to `COLLECTIONS` in `src/lib/firestore.ts`.
3. Add a `CrudSchema` to `src/config/schemas.ts`.
4. Add a nav item + route (`ADMIN_CRUD` in `src/App.tsx`).

No bespoke component needed — the table + form are generated from the schema.

---

## Firestore collections

`users`, `students`, `teachers`, `guardians`, `student_guardians`,
`school_years`, `terms`, `grade_levels`, `sections`, `subjects`, `rooms`,
`classes`, `class_schedules`, `enrollments`, `enrollment_classes`,
`attendance_sessions`, `attendance`, `grading_templates`, `grade_components`,
`grade_items`, `student_scores`, `final_grades`, `assignments`,
`assignment_submissions`, `announcements`, `notifications`, `calendar_events`,
`audit_logs`, `settings`.

Security rules live in `firestore.rules` (read for any signed-in user; writes
gated by role). Deploy with `firebase deploy --only firestore:rules`.

---

## Scripts

```bash
yarn dev       # dev server
yarn build     # typecheck (tsc -b) + production build
yarn lint      # eslint
yarn preview   # preview the production build
```

## Roadmap (not yet built)

Quizzes/activities detail, notifications delivery, audit-log writes, report-card
PDF, payments/tuition, parent portal, QR attendance, messaging. The data model
and collections for several of these already exist.
