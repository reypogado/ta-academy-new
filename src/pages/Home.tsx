import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { repo } from '../lib/firestore'
import type { Announcement } from '../types'

// All campus photos in src/assets/photos (handles spaces in filenames).
const photoModules = import.meta.glob('../assets/photos/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>
const PHOTOS = Object.keys(photoModules)
  .sort()
  .map((k) => photoModules[k])

const ENROLLMENT_FORM = 'https://forms.gle/sTfUtsncSKYbrN8b7'
const FACEBOOK = 'https://www.facebook.com/'
const EMAIL = 'transformacademy.ph@gmail.com'
const PHONE = '08-2392-7156'

/**
 * Public landing page for Transform Academy. Shows branding, the ongoing
 * online enrollment announcement, programs, school announcements (best-effort
 * from Firestore), and contact details. No auth required.
 */
export function Home() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Best-effort: show published announcements if Firestore allows public read.
    repo<Announcement>('announcements')
      .getAll()
      .then((all) =>
        setAnnouncements(
          all
            .filter((a) => a.publishedAt)
            .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
            .slice(0, 6),
        ),
      )
      .catch(() => setAnnouncements([]))
  }, [])

  // Reveal-on-scroll: add `.is-visible` to [data-reveal] elements as they enter.
  useEffect(() => {
    const els = rootRef.current?.querySelectorAll('[data-reveal]')
    if (!els?.length) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible')
            io.unobserve(e.target)
          }
        })
      },
      { threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [announcements])

  return (
    <div className="home" ref={rootRef}>
      {/* ---- Top navigation ---- */}
      <header className="home-nav">
        <div className="home-nav-inner">
          <Logo variant="dark" height={54} />
          <nav className="home-nav-links">
            <a href="#about">About</a>
            <a href="#programs">Programs</a>
            <a href="#announcements">Announcements</a>
            <a href="#contact">Contact</a>
          </nav>
          <Link to="/login" className="btn btn-light btn-sm">
            Portal Sign in
          </Link>
        </div>
      </header>

      {/* ---- Hero ---- */}
      <section className="home-hero">
        {PHOTOS[PHOTOS.length - 1] && (
          <img className="home-hero-bg" src={PHOTOS[PHOTOS.length - 1]} alt="" aria-hidden />
        )}
        <div className="home-hero-inner">
          <span className="home-eyebrow">Distance Education Academy · Davao City</span>
          <h1 className="home-hero-title">
            Transforming Youth,<br />Transforming Nation!
          </h1>
          <p className="home-hero-text">
            Transform Academy is a non-profit distance education academy in Shrine
            Hills, Matina, Davao City — offering blended learning from Kindergarten
            to Junior High School.
          </p>
          <div className="home-hero-cta">
            <a href={ENROLLMENT_FORM} target="_blank" rel="noreferrer" className="btn btn-accent btn-lg">
              🎒 Enroll Now
            </a>
            <Link to="/login" className="btn btn-light btn-lg">
              Student / Teacher Portal
            </Link>
          </div>
        </div>
      </section>

      {/* ---- Enrollment banner ---- */}
      <section className="home-enroll" id="enroll">
        <div className="home-enroll-card" data-reveal>
          <span className="home-enroll-badge">
            <span className="home-enroll-dot" /> Now ongoing
          </span>
          <h2>Online Enrollment is Open</h2>
          <p className="home-enroll-sub">
            Secure your slot for School Year 2025–2026 — quick online application.
          </p>

          <div className="home-enroll-grid">
            <div className="home-enroll-item">
              <span className="home-enroll-icon">🎒</span>
              <span className="home-enroll-k">Levels</span>
              <span className="home-enroll-v">Kindergarten – Junior High</span>
            </div>
            <div className="home-enroll-item">
              <span className="home-enroll-icon">🎓</span>
              <span className="home-enroll-k">Curriculum</span>
              <span className="home-enroll-v">K–10 · Blended (Modular + Online)</span>
            </div>
            <div className="home-enroll-item">
              <span className="home-enroll-icon">📅</span>
              <span className="home-enroll-k">Classes start</span>
              <span className="home-enroll-v">August 4, 2025</span>
            </div>
          </div>

          <a href={ENROLLMENT_FORM} target="_blank" rel="noreferrer" className="btn btn-accent btn-lg">
            Open Enrollment Form →
          </a>
          <p className="home-enroll-note">
            Or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> · Call {PHONE}
          </p>
        </div>
      </section>

      {/* ---- About ---- */}
      <section className="home-section" id="about">
        <h2 className="home-section-title" data-reveal>Transforming Education, Transforming Nation ✨</h2>
        <p className="home-section-lead" data-reveal>
          We are a non-profit distance education academy located in Shrine Hills,
          Matina, Davao City, Philippines. Our mission is to make quality,
          values-driven education accessible to every learner through a flexible
          blend of modular and online classes.
        </p>
        <div className="home-stats">
          {[
            { v: 'K–10', l: 'Kindergarten to Junior High' },
            { v: 'Blended', l: 'Modular + Online learning' },
            { v: 'Non-profit', l: 'Education for every youth' },
          ].map((s, i) => (
            <div className="home-stat" data-reveal style={{ transitionDelay: `${i * 90}ms` }} key={s.v}>
              <span className="home-stat-value">{s.v}</span>
              <span className="home-stat-label">{s.l}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ---- Programs ---- */}
      <section className="home-section home-section--alt" id="programs">
        <h2 className="home-section-title" data-reveal>Our Programs</h2>
        <div className="home-cards">
          {[
            { icon: '🧒', title: 'Kindergarten', text: 'Play-based foundations that nurture curiosity, values, and early literacy.' },
            { icon: '📖', title: 'Elementary (Grades 1–6)', text: 'Core academics delivered through guided modules and live online sessions.' },
            { icon: '🎓', title: 'Junior High (Grades 7–10)', text: 'Deeper subject mastery, projects, and PE — preparing learners for senior high.' },
            { icon: '💻', title: 'Blended Learning', text: 'A flexible mix of printed modules and online classes that fits every family.' },
          ].map((c, i) => (
            <article className="home-card" data-reveal style={{ transitionDelay: `${i * 80}ms` }} key={c.title}>
              <span className="home-card-icon">{c.icon}</span>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---- Announcements ---- */}
      <section className="home-section" id="announcements">
        <h2 className="home-section-title" data-reveal>Announcements</h2>
        <div className="home-feed">
          <article className="home-ann home-ann--featured" data-reveal>
            <span className="home-ann-tag">ENROLLMENT</span>
            <h3>🎒 Online Enrollment Now Ongoing</h3>
            <p>
              Enrollment for K–10 (Kindergarten to Junior High School) is open.
              Blended learning — modular + online. Classes start August 4, 2025.
            </p>
            <a href={ENROLLMENT_FORM} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              Enroll here →
            </a>
          </article>

          {announcements.map((a) => (
            <article className="home-ann" data-reveal key={a.id}>
              <span className="home-ann-tag">{a.type}</span>
              <h3>{a.title}</h3>
              <p>{a.content}</p>
              {a.publishedAt && (
                <span className="home-ann-date">
                  {new Date(a.publishedAt).toLocaleDateString()}
                </span>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* ---- Campus life gallery ---- */}
      {PHOTOS.length > 0 && (
        <section className="home-section home-section--alt" id="gallery">
          <h2 className="home-section-title" data-reveal>Life at Transform Academy</h2>
          <p className="home-section-lead" data-reveal>
            Hands-on activities, online classes, PE, and community — moments from
            our learners across Davao.
          </p>
          <div className="home-gallery">
            {PHOTOS.map((src, i) => (
              <figure className="home-gallery-item" data-reveal style={{ transitionDelay: `${(i % 4) * 70}ms` }} key={src}>
                <img src={src} alt={`Transform Academy activity ${i + 1}`} loading="lazy" />
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ---- Contact / footer ---- */}
      <footer className="home-footer" id="contact">
        <div className="home-footer-inner">
          <div className="home-footer-brand">
            <Logo variant="dark" height={64} />
            <p>Transforming Youth, Transforming Nation!</p>
          </div>
          <div className="home-footer-col">
            <h4>Contact</h4>
            <p>📧 <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            <p>📞 {PHONE}</p>
            <p>📘 <a href={FACEBOOK} target="_blank" rel="noreferrer">Transform Academy</a></p>
          </div>
          <div className="home-footer-col">
            <h4>Visit us</h4>
            <p>
              Transform Marketplace Radicals office,<br />
              In front of GMA Tower Davao,<br />
              Shrine Hills, Matina, Davao City
            </p>
          </div>
        </div>
        <div className="home-footer-bottom">
          © {new Date().getFullYear()} Transform Academy · Non-profit Distance Education Academy
        </div>
      </footer>
    </div>
  )
}
