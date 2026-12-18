import { ArrowRight, Database, LineChart, Mail, Plug, UserCog } from 'lucide-react'
import { Link } from 'react-router-dom'
import { InfoHero, InfoTopBar, PolicySections, Reveal } from '../components/info/InfoPageKit'
import { PrivacyArt } from '../components/info/InfoArt'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

const sections = [
  {
    id: 'information-we-use',
    icon: Database,
    title: 'Information we use',
    text: 'NextStep AI stores account details, roadmap progress, quiz outcomes, and certificate records so learners can continue their journey and verify completed work.',
    points: ['Account details', 'Roadmap progress', 'Quiz outcomes', 'Certificate records'],
  },
  {
    id: 'how-data-is-used',
    icon: LineChart,
    title: 'How learner data is used',
    text: 'Data supports account login, roadmap generation, progress tracking, leaderboard activity, and certificate issuance. Resume files and goal descriptions are used only to generate learning analysis.',
    points: ['Sign-in', 'Roadmap generation', 'Progress tracking', 'Leaderboard', 'Certificates'],
  },
  {
    id: 'third-party-services',
    icon: Plug,
    title: 'Third-party services',
    text: 'The platform may connect with Google authentication, AI services, analytics tools, and video platforms to deliver roadmap and learning content.',
    points: ['Google sign-in', 'AI services', 'Analytics', 'Video platforms'],
  },
  {
    id: 'user-control',
    icon: UserCog,
    title: 'User control',
    text: 'Learners can request updates to their profile information and should contact support for data correction or account-related issues.',
  },
]

const PrivacyPage = () => {
  useDocumentMeta({
    title: 'Privacy Policy | NextStep AI',
    description: 'Learn how NextStep AI handles learner data, progress information, and certificate records.',
  })

  return (
    <div className="info-page">
      <InfoTopBar />
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-6 sm:px-6 lg:pt-10">
        <InfoHero
          eyebrow="Privacy policy"
          title="Your learning data, handled with care"
          description="A clear summary of what NextStep AI stores, why it is needed, and how learners and institutes stay in control of their information."
          art={<PrivacyArt />}
        />

        <div className="mt-10">
          <PolicySections sections={sections} label="Privacy policy sections" />
        </div>

        <Reveal className="info-cta mt-10">
          <div>
            <h2 className="info-h3">Questions about your data?</h2>
            <p className="info-muted mt-2">Ask for a correction or an update to your account information and the support team will help.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn-secondary">Contact page <ArrowRight size={16} aria-hidden="true" /></Link>
            <a href="mailto:support@nextstepai.app?subject=NextStep%20AI%20%E2%80%93%20Privacy%20request" className="btn-primary">
              <Mail size={16} aria-hidden="true" /> Email support
            </a>
          </div>
        </Reveal>
      </div>
    </div>
  )
}

export default PrivacyPage
