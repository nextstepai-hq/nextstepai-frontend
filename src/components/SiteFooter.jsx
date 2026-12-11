import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Facebook, Github, Globe, Instagram, Link as LinkIcon, Linkedin, Mail, Music2, Twitter, Youtube } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { socialLinksAPI } from '../services/api'
import BrandLockup from './BrandLockup'

const defaultSocialPlatforms = ['YouTube', 'Instagram', 'TikTok', 'LinkedIn', 'Facebook']

const getSocialBrandColor = (label) => {
  const name = label.toLowerCase()
  if (name.includes('youtube')) return '#FF0000'
  if (name.includes('instagram')) return '#E4405F'
  if (name.includes('tiktok')) return '#25F4EE'
  if (name.includes('linkedin')) return '#0A66C2'
  if (name.includes('facebook')) return '#1877F2'
  if (name.includes('twitter') || name === 'x') return '#000000'
  if (name.includes('github')) return '#181717'
  return '#2563EB'
}

const getSocialIcon = (label) => {
  const name = label.toLowerCase()
  if (name.includes('instagram')) return Instagram
  if (name.includes('tiktok')) return Music2
  if (name.includes('facebook')) return Facebook
  if (name.includes('linkedin')) return Linkedin
  if (name.includes('youtube')) return Youtube
  if (name.includes('twitter') || name === 'x') return Twitter
  if (name.includes('github')) return Github
  if (name.includes('website') || name.includes('web')) return Globe
  return LinkIcon
}

const SiteFooter = () => {
  const { pathname } = useLocation()
  const isLandingPage = pathname === '/'
  const [socialLinks, setSocialLinks] = useState(defaultSocialPlatforms.map((label) => ({ label, url: '' })))

  useEffect(() => {
    let active = true
    socialLinksAPI.getAll()
      .then(({ data }) => {
        if (!active) return

        const configuredLinks = data.data || []
        const defaultLinks = defaultSocialPlatforms.map((label) => {
          const configuredLink = configuredLinks.find((link) => link.label.toLowerCase() === label.toLowerCase())
          return { label, url: configuredLink?.url || '' }
        })
        const customLinks = configuredLinks.filter((link) =>
          !defaultSocialPlatforms.some((label) => label.toLowerCase() === link.label.toLowerCase())
        )
        setSocialLinks([...defaultLinks, ...customLinks])
      })
      .catch((error) => {
        console.error('Failed to load footer social links', error)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <footer className={`border-t border-[var(--border-soft)] bg-[var(--surface)]${isLandingPage ? ' conversion-footer' : ''}`}>
      <div className="page-shell px-4 py-10 sm:px-6 lg:py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex rounded-lg transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]/50" aria-label="NextStep AI home">
              <BrandLockup />
            </Link>
            <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
              Learn with focus, build practical skills, and make your next career step with confidence.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">Explore</h2>
            <nav aria-label="Footer explore links" className="mt-4 grid gap-3 text-sm text-[var(--text-secondary)]">
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/">Home</Link>
              {isLandingPage ? (
                <>
                  <a className="transition-colors hover:text-[var(--brand-blue)]" href="#how-it-works">How it works</a>
                  <a className="transition-colors hover:text-[var(--brand-blue)]" href="#roadmap">Your roadmap</a>
                  <a className="transition-colors hover:text-[var(--brand-blue)]" href="#questions">FAQs</a>
                </>
              ) : null}
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/roadmaps">Roadmaps</Link>
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/courses">Courses</Link>
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/register">Create an account</Link>
              {isLandingPage ? <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/login">Sign in</Link> : null}
            </nav>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">Resources</h2>
            <nav aria-label="Footer resource links" className="mt-4 grid gap-3 text-sm text-[var(--text-secondary)]">
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/contact">Contact</Link>
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/privacy">Privacy policy</Link>
              <Link className="transition-colors hover:text-[var(--brand-blue)]" to="/terms">Terms of use</Link>
              <a className="inline-flex items-center gap-2 transition-colors hover:text-[var(--brand-blue)]" href="mailto:support@nextstepai.app">
                <Mail size={15} /> Email support <ArrowUpRight size={14} />
              </a>
            </nav>
          </div>
        </div>

        <nav aria-label="Social media links" className="mt-8 flex flex-wrap items-center gap-3">
          <span className="w-full text-sm font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">Follow us</span>
            {socialLinks.map(({ label, url }) => {
              const Icon = getSocialIcon(label)
              const className = 'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--surface-elevated)] px-3 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--social-brand-color)] hover:text-[var(--social-brand-color)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]/50'
              const style = { '--social-brand-color': getSocialBrandColor(label) }
              const linkClassName = `${className} ${
                url
                  ? ''
                  : 'cursor-not-allowed opacity-60'
              }`
              const content = <><Icon size={18} aria-hidden="true" /><span>{label}</span></>

              if (!url) {
                return <span key={label} aria-disabled="true" title={`${label} profile URL not configured`} className={linkClassName} style={style}>{content}</span>
              }

              return (
                <motion.a
                  key={`${label}-${url}`}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  whileHover={{ y: -3, scale: 1.08, rotate: 4 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className={linkClassName}
                  style={style}
                >
                  {content}
                </motion.a>
              )
            })}
        </nav>

        <div className="mt-9 flex flex-col gap-3 border-t border-[var(--border-soft)] pt-5 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NextStep AI. All rights reserved.</p>
          <p>Learn · Build · Grow</p>
        </div>
      </div>
    </footer>
  )
}

export default SiteFooter
