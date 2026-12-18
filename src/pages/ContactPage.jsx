import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, Award, BookOpen, Building2, Check, Clock, Copy, FileText, LifeBuoy, Mail, Map, ShieldCheck, UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { InfoHero, InfoTopBar, Reveal } from '../components/info/InfoPageKit'
import { ContactArt } from '../components/info/InfoArt'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

const SUPPORT_EMAIL = 'support@nextstepai.app'

const topics = [
  { icon: UserRound, title: 'Account & sign-in', text: 'Trouble logging in, updating your profile or recovering access.', subject: 'Account help', tone: 'blue' },
  { icon: Map, title: 'Roadmaps & progress', text: 'Questions about a generated roadmap, quizzes or saved progress.', subject: 'Roadmap question', tone: 'orange' },
  { icon: Award, title: 'Certificates', text: 'Downloading, sharing or verifying a certificate you earned.', subject: 'Certificate help', tone: 'green' },
  { icon: Building2, title: 'Institutes & partners', text: 'Onboarding a training team or discussing a partnership.', subject: 'Partnership enquiry', tone: 'lilac' },
]

const checklist = [
  'The email address you use to sign in',
  'The roadmap, course or certificate it is about',
  'What you expected and what happened instead',
  'A screenshot, if something looks wrong',
]

const mailto = (subject) => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`NextStep AI – ${subject}`)}`

const CopyEmail = () => {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return (
    <button type="button" onClick={copy} className="info-copy" aria-live="polite">
      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      {copied ? 'Copied' : 'Copy address'}
    </button>
  )
}

const ContactPage = () => {
  const reduce = useReducedMotion()
  useDocumentMeta({
    title: 'Contact | NextStep AI',
    description: 'Contact NextStep AI for learner support, institute onboarding, and partnership questions.',
  })

  return (
    <div className="info-page">
      <InfoTopBar />
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-6 sm:px-6 lg:pt-10">
        <InfoHero
          eyebrow="Contact"
          title="Talk to the team behind your roadmap"
          description="Stuck on a roadmap, a quiz or a certificate? Send us a note and the support team will help you get moving again."
          art={<ContactArt />}
        >
          <div className="flex flex-wrap items-center gap-3">
            <a href={mailto('Support request')} className="btn-primary">
              <Mail size={17} aria-hidden="true" /> Email support
            </a>
            <CopyEmail />
          </div>
        </InfoHero>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Reveal className="info-contact-card info-tone-blue">
            <span className="info-icon"><Mail size={22} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="info-kicker">Email support</p>
              <a href={mailto('Support request')} className="info-contact-card__value">{SUPPORT_EMAIL}</a>
              <p className="info-muted">For learner, account and certificate questions.</p>
            </div>
          </Reveal>
          <Reveal delay={0.06} className="info-contact-card info-tone-orange">
            <span className="info-icon"><Clock size={22} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="info-kicker">Office hours</p>
              <p className="info-contact-card__value">Mon to Fri, 9 AM – 6 PM</p>
              <p className="info-muted">Timezone-aware support for learners and training teams.</p>
            </div>
          </Reveal>
        </div>

        <section className="mt-12" aria-labelledby="contact-topics">
          <Reveal className="mb-5 flex flex-col gap-1">
            <p className="info-kicker">How can we help?</p>
            <h2 id="contact-topics" className="info-h2">Pick a topic to start your email</h2>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {topics.map(({ icon: Icon, title, text, subject, tone }, index) => (
              <Reveal key={title} delay={index * 0.05}>
                <motion.a
                  href={mailto(subject)}
                  whileHover={reduce ? undefined : { y: -6 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  className={`info-topic info-tone-${tone}`}
                >
                  <span className="info-icon"><Icon size={21} aria-hidden="true" /></span>
                  <h3 className="info-topic__title">{title}</h3>
                  <p className="info-muted">{text}</p>
                  <span className="info-topic__cta">Write to us <ArrowRight size={15} aria-hidden="true" /></span>
                </motion.a>
              </Reveal>
            ))}
          </div>
        </section>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal className="info-panel">
            <div className="flex items-center gap-3">
              <span className="info-icon info-tone-green"><LifeBuoy size={21} aria-hidden="true" /></span>
              <h2 className="info-h3">Get a faster answer</h2>
            </div>
            <p className="info-muted mt-3">Including these details lets us look into your question straight away, without asking you again.</p>
            <ol className="info-steps">
              {checklist.map((item, index) => (
                <li key={item}>
                  <span className="info-steps__num">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.08} className="info-panel">
            <div className="flex items-center gap-3">
              <span className="info-icon info-tone-lilac"><BookOpen size={21} aria-hidden="true" /></span>
              <h2 className="info-h3">Read before you write</h2>
            </div>
            <p className="info-muted mt-3">Our policies explain how learner data is handled and what certificates mean.</p>
            <div className="mt-5 grid gap-3">
              <Link to="/privacy" className="info-linkrow">
                <ShieldCheck size={18} aria-hidden="true" />
                <span><strong>Privacy policy</strong><small>How account and progress data is used</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/terms" className="info-linkrow">
                <FileText size={18} aria-hidden="true" />
                <span><strong>Terms of use</strong><small>Recommendations, accounts and certificates</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  )
}

export default ContactPage
