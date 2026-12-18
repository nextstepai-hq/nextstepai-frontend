import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { BookOpen, Inbox, Map, TrendingUp } from 'lucide-react'
import BrandLockup from './BrandLockup'

export const pageTransition = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
}

export const PageContainer = ({ children, narrow = false }) => (
  <div className={`mx-auto w-full px-4 py-6 sm:px-5 lg:px-6 lg:py-8 ${narrow ? 'max-w-5xl' : 'max-w-7xl'}`}>
    {children}
  </div>
)

export const PageIntro = ({ eyebrow, title, description, actions }) => (
  <motion.div {...pageTransition} className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
    <div className="space-y-3">
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <div className="space-y-2">
        <h1 className="text-4xl font-extrabold sm:text-5xl tracking-tight">{title}</h1>
        {description ? <p className="max-w-3xl text-lg leading-relaxed text-[var(--text-secondary)]">{description}</p> : null}
      </div>
    </div>
    {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
  </motion.div>
)

export const SectionCard = ({ children, className = '' }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: 'easeOut' }}
    className={`glass-card ${className}`.trim()}
  >
    {children}
  </motion.div>
)

export const StatCard = ({ icon: Icon, label, value, tone = 'blue', detail }) => {
  const tones = {
    blue: 'bg-[var(--brand-blue)]/12 text-[var(--brand-blue)]',
    orange: 'bg-[var(--brand-orange)]/12 text-[var(--brand-orange)]',
    green: 'bg-[var(--brand-green)]/12 text-[var(--brand-green)]',
    lilac: 'bg-[var(--brand-lilac)]/14 text-[var(--brand-lilac)]',
    charcoal: 'bg-[var(--brand-charcoal)]/12 text-[var(--text-primary)]',
  }

  return (
    <SectionCard>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--text-muted)]">{label}</p>
          <p className="mt-3 text-3xl font-extrabold">{value}</p>
          {detail ? <p className="mt-2 text-sm text-[var(--text-secondary)]">{detail}</p> : null}
        </div>
        <div className={`rounded-2xl p-3 ${tones[tone] || tones.blue}`}>
          <Icon size={22} />
        </div>
      </div>
    </SectionCard>
  )
}

// `icon` falls back to a default: rendering an undefined component crashes the whole app.
export const EmptyState = ({ icon: Icon = Inbox, title, description, action }) => (
  <SectionCard className="py-14 text-center">
    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-strong)] text-[var(--brand-blue)]">
      <Icon size={28} />
    </div>
    <h2 className="text-2xl font-bold">{title}</h2>
    <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-[var(--text-secondary)]">{description}</p>
    {action ? <div className="mt-6">{action}</div> : null}
  </SectionCard>
)

export const LoadingScreen = ({ label = 'Loading content...' }) => (
  <div className="flex min-h-[70vh] items-center justify-center px-4" role="status" aria-live="polite">
    <div className="text-center animate-fade-in">
      <div className="ns-loader mx-auto" aria-hidden="true">
        <span className="ns-loader__ring" />
        <span className="ns-loader__ring ns-loader__ring--inner" />
        <span className="ns-loader__core" />
      </div>
      <p className="mt-4 text-sm font-semibold text-[var(--text-secondary)]">{label}</p>
    </div>
  </div>
)

export const AuthShell = ({ title, subtitle, children, footer, headerActions, promo = false }) => {
  const brand = (
    <Link to="/" className="inline-flex items-center gap-3 rounded-full transition-transform hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]/40" aria-label="Go to home page">
      <BrandLockup logoClassName="h-12 w-auto object-contain drop-shadow-sm sm:h-14" />
    </Link>
  )

  const formCard = (
    <motion.div {...pageTransition} className={`relative w-full ${promo ? 'h-full max-w-[460px] justify-self-center lg:justify-self-end' : 'max-w-[400px]'}`}>
      <div className={`surface-panel rounded-2xl p-6 sm:p-7 ${promo ? 'h-full' : 'sm:p-9'}`}>
        <header className={`flex items-start justify-between gap-4 ${promo ? 'mb-5' : 'mb-8'}`}>
          {promo ? <p className="text-sm font-semibold text-[var(--brand-blue)]">Welcome to NextStep AI</p> : brand}
          {headerActions ? <div className="flex shrink-0 items-center gap-2">{headerActions}</div> : null}
        </header>

        <div className={promo ? 'mb-5' : 'mb-8'}>
          <h1 className="font-[family-name:var(--font-heading)] text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[1.625rem]">
            {title}
          </h1>
          {subtitle ? <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{subtitle}</p> : null}
        </div>

        {children}

        {footer ? <div className={`border-t border-[var(--border-soft)] ${promo ? 'mt-5 pt-4' : 'mt-8 pt-6'}`}>{footer}</div> : null}
      </div>
    </motion.div>
  )

  return (
    <div className={`relative min-h-screen overflow-hidden px-4 sm:px-6 ${promo ? 'flex flex-col py-3 sm:py-4' : 'flex flex-col items-center justify-center py-10'}`}>
      <div className="pointer-events-none absolute left-1/4 top-24 h-48 w-48 -translate-x-1/2 rounded-full bg-[var(--brand-blue)]/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-32 right-1/4 h-40 w-40 rounded-full bg-[var(--brand-lilac)]/15 blur-3xl" />

      {promo ? (
        <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col">
          <motion.header
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="py-1"
          >
            {brand}
          </motion.header>
          <main className="grid flex-1 items-stretch gap-6 py-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(400px,0.85fr)] lg:gap-12 lg:py-6">
            <motion.section
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: 'easeOut' }}
              className="hidden max-w-2xl flex-col justify-center lg:flex"
            >
              <span className="inline-flex items-center rounded-full border border-[var(--brand-blue)]/20 bg-[var(--brand-blue)]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-blue)]">
                Learn · Build · Grow
              </span>
              <motion.h2
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.25, ease: 'easeOut' }}
                className="mt-6 max-w-xl font-[family-name:var(--font-heading)] text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
              >
                <span className="block bg-gradient-to-br from-[var(--brand-orange)] to-[#ff945c] bg-clip-text text-transparent">
                  Make your next career move
                </span>
                <span className="mt-2 block text-[var(--text-primary)]">with confidence.</span>
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
                className="mt-5 max-w-xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg"
              >
                Build practical skills with guided courses, follow a roadmap tailored to your goals, and track your progress as you grow.
              </motion.p>

              <div className="mt-9 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: BookOpen, title: 'Learn by doing', description: 'Practical courses and quizzes' },
                  { icon: Map, title: 'Find your path', description: 'Guided career roadmaps' },
                  { icon: TrendingUp, title: 'See your progress', description: 'Milestones that keep you moving' },
                ].map(({ icon: Icon, title, description }, index) => (
                  <motion.div
                    key={title}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.3 + index * 0.1, ease: 'easeOut' }}
                    className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-elevated)]/80 p-4 shadow-sm transition-transform duration-200 hover:-translate-y-1"
                  >
                    <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-orange)]/10 text-[var(--brand-orange)]">
                      <Icon size={18} />
                    </span>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{title}</p>
                    <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">{description}</p>
                  </motion.div>
                ))}
              </div>
            </motion.section>

            {formCard}
          </main>
        </div>
      ) : (
        <>{formCard}</>
      )}
    </div>
  )
}
