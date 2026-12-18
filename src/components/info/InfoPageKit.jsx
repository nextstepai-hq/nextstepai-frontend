import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import BrandLockup from '../BrandLockup'

const infoLinks = [
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
]

/** Slim header for the public info pages, which render outside the learner navbar. */
export const InfoTopBar = () => {
  const signedIn = typeof window !== 'undefined' && Boolean(window.localStorage.getItem('accessToken'))

  return (
    <header className="info-topbar">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="inline-flex shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]/50" aria-label="NextStep AI home">
          <BrandLockup />
        </Link>
        <nav aria-label="Information pages" className="hidden items-center gap-1 sm:flex">
          {infoLinks.map(({ to, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `info-topbar__link${isActive ? ' is-active' : ''}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <Link to={signedIn ? '/dashboard' : '/'} className="btn-secondary info-topbar__back">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{signedIn ? 'Dashboard' : 'Home'}</span>
        </Link>
      </div>
      <nav aria-label="Information pages" className="flex justify-center gap-1 px-4 pb-2 sm:hidden">
        {infoLinks.map(({ to, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `info-topbar__link${isActive ? ' is-active' : ''}`}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

/** Hero with copy on the left and an illustration on the right. */
export const InfoHero = ({ eyebrow, title, description, art, children }) => {
  const reduce = useReducedMotion()
  const rise = (delay) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
  })

  return (
    <section className="info-hero">
      <span className="info-hero__glow info-hero__glow--a" aria-hidden="true" />
      <span className="info-hero__glow info-hero__glow--b" aria-hidden="true" />
      <div className="relative grid items-center gap-8 md:grid-cols-[1.15fr_0.85fr]">
        <div>
          <motion.span {...rise(0)} className="eyebrow inline-flex">{eyebrow}</motion.span>
          <motion.h1 {...rise(0.06)} className="info-hero__title">{title}</motion.h1>
          <motion.p {...rise(0.12)} className="info-hero__lead">{description}</motion.p>
          {children ? <motion.div {...rise(0.18)} className="mt-6">{children}</motion.div> : null}
        </div>
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, rotate: -2 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="info-hero__art"
        >
          {art}
        </motion.div>
      </div>
    </section>
  )
}

/** Card that fades up when it scrolls into view. */
export const Reveal = ({ as = 'div', delay = 0, className = '', children, ...rest }) => {
  const reduce = useReducedMotion()
  const Tag = motion[as] || motion.div
  return (
    <Tag
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </Tag>
  )
}

const tones = ['blue', 'orange', 'green', 'lilac']

/**
 * Numbered policy sections with a sticky table of contents on wide screens.
 * sections: [{ id, title, text, icon, points? }]
 */
export const PolicySections = ({ sections, label }) => (
  <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
    <aside className="hidden lg:block">
      <nav aria-label={label} className="info-toc">
        <p className="info-toc__title">On this page</p>
        <ol>
          {sections.map((section, index) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>
                <span className="info-toc__num">{String(index + 1).padStart(2, '0')}</span>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </aside>

    <div className="space-y-5">
      {sections.map(({ id, title, text, icon: Icon, points }, index) => {
        const tone = tones[index % tones.length]
        return (
          <Reveal as="article" key={id} id={id} delay={Math.min(index * 0.05, 0.2)} className={`info-section info-tone-${tone}`}>
            <span className="info-section__num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <div className="flex items-start gap-4">
              <span className="info-icon"><Icon size={22} aria-hidden="true" /></span>
              <div className="min-w-0">
                <h2 className="info-section__title">{title}</h2>
                <p className="info-section__text">{text}</p>
                {points?.length ? (
                  <ul className="info-chips" aria-label={`${title} at a glance`}>
                    {points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                ) : null}
              </div>
            </div>
          </Reveal>
        )
      })}
    </div>
  </div>
)
