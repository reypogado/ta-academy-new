import { repo, COLLECTIONS, type CollectionKey } from './firestore'
import { ADMIN_EMAIL } from '../auth/adminAccount'
import type {
  BaseDoc,
  GradeLevel,
  SchoolClass,
  SchoolYear,
  Section,
  Subject,
  Teacher,
  Term,
} from '../types'

/**
 * Delete every document in every collection EXCEPT the administrator account
 * (kept so you can still sign in). Irreversible — wires the portal back to a
 * blank slate.
 */
export async function clearAllData(onLog?: (msg: string) => void) {
  const log = (m: string) => onLog?.(m)
  const keys = Object.keys(COLLECTIONS) as CollectionKey[]

  for (const key of keys) {
    const r = repo<BaseDoc>(key)
    const docs = await r.getAll()
    let removed = 0
    for (const d of docs) {
      // Never delete the static admin's user profile.
      if (key === 'users' && (d.email === ADMIN_EMAIL || d.role === 'ADMIN')) continue
      await r.remove(d.id)
      removed++
    }
    if (removed > 0) log(`Cleared ${removed} from ${key}`)
  }
  log('✅ All data removed (admin account kept).')
}

/**
 * Seed a minimal but complete school setup so the portal is explorable
 * immediately: one school year + 4 quarters, Grade 10, a section, subjects
 * (incl. PE face-to-face and Computer hybrid), a teacher, classes and
 * schedules. Idempotent-ish: re-running creates duplicates, so call once.
 */
export async function seedDemoData(onLog?: (msg: string) => void) {
  const log = (m: string) => onLog?.(m)

  const year = await repo<SchoolYear>('schoolYears').create({
    name: '2026-2027',
    startDate: '2026-06-01',
    endDate: '2027-03-31',
    isActive: true,
  })
  log('Created school year 2026-2027')

  await Promise.all(
    ['1st Quarter', '2nd Quarter', '3rd Quarter', '4th Quarter'].map((name, i) =>
      repo<Term>('terms').create({
        schoolYearId: year.id,
        name,
        orderNumber: i + 1,
        isActive: i === 0,
      }),
    ),
  )
  const firstQuarter = (await repo<Term>('terms').findWhere('schoolYearId', '==', year.id))[0]
  log('Created 4 quarters')

  const grade10 = await repo<GradeLevel>('gradeLevels').create({ name: 'Grade 10', levelOrder: 10 })
  log('Created Grade 10')

  const teacher = await repo<Teacher>('teachers').create({
    employeeNumber: 'EMP-001',
    firstName: 'Maria',
    lastName: 'Cruz',
    department: 'Mathematics',
    status: 'ACTIVE',
    userId: '', // link to a real account uid later
  })
  const peTeacher = await repo<Teacher>('teachers').create({
    employeeNumber: 'EMP-002',
    firstName: 'Jose',
    lastName: 'Santos',
    department: 'MAPEH',
    status: 'ACTIVE',
    userId: '',
  })
  log('Created teachers')

  const section = await repo<Section>('sections').create({
    name: 'St. Matthew',
    gradeLevelId: grade10.id,
    schoolYearId: year.id,
    adviserTeacherId: teacher.id,
    capacity: 40,
  })
  log('Created section Grade 10 - St. Matthew')

  const subjectDefs = [
    { code: 'MATH10', name: 'Mathematics', mode: 'ONLINE' as const, teacherId: teacher.id, platform: 'Google Meet' },
    { code: 'SCI10', name: 'Science', mode: 'ONLINE' as const, teacherId: teacher.id, platform: 'Zoom' },
    { code: 'PE10', name: 'Physical Education', mode: 'FACE_TO_FACE' as const, teacherId: peTeacher.id, location: 'School Gym' },
    { code: 'COMP10', name: 'Computer', mode: 'HYBRID' as const, teacherId: teacher.id, platform: 'Google Meet', location: 'Computer Lab' },
  ]

  for (const def of subjectDefs) {
    const subject = await repo<Subject>('subjects').create({
      code: def.code,
      name: def.name,
      gradeLevelId: grade10.id,
      isCore: def.code !== 'COMP10',
    })
    const cls = await repo<SchoolClass>('classes').create({
      subjectId: subject.id,
      teacherId: def.teacherId,
      sectionId: section.id,
      schoolYearId: year.id,
      termId: firstQuarter.id,
      deliveryMode: def.mode,
      defaultPlatform: def.platform,
      defaultLocation: def.location,
      defaultMeetingLink: def.platform ? 'https://meet.google.com/demo-link' : undefined,
      isActive: true,
    })

    // Schedules — PE on Friday, Computer split online/physical, others MWF.
    if (def.code === 'PE10') {
      await repo('classSchedules').create({
        classId: cls.id, dayOfWeek: 'FRIDAY', startTime: '08:00', endTime: '10:00',
        deliveryMode: 'FACE_TO_FACE', location: 'School Gym', notes: 'Wear PE uniform',
      })
    } else if (def.code === 'COMP10') {
      await repo('classSchedules').create({
        classId: cls.id, dayOfWeek: 'MONDAY', startTime: '13:00', endTime: '14:00',
        deliveryMode: 'ONLINE', platform: 'Google Meet', meetingLink: 'https://meet.google.com/demo-link',
      })
      await repo('classSchedules').create({
        classId: cls.id, dayOfWeek: 'FRIDAY', startTime: '13:00', endTime: '15:00',
        deliveryMode: 'FACE_TO_FACE', location: 'Computer Lab', notes: 'Laboratory activity',
      })
    } else {
      await repo('classSchedules').create({
        classId: cls.id, dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:00',
        deliveryMode: 'ONLINE', platform: def.platform, meetingLink: 'https://meet.google.com/demo-link',
      })
      await repo('classSchedules').create({
        classId: cls.id, dayOfWeek: 'WEDNESDAY', startTime: '09:00', endTime: '10:00',
        deliveryMode: 'ONLINE', platform: def.platform, meetingLink: 'https://meet.google.com/demo-link',
      })
    }
    log(`Created subject + class + schedule: ${def.code}`)
  }

  log('✅ Seed complete. Now create student/teacher accounts and link their uid in the matching profile.')
}
