import { ArrowRight, Award, KeyRound, Lightbulb, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { InfoHero, InfoTopBar, PolicySections, Reveal } from '../components/info/InfoPageKit'
import { TermsArt } from '../components/info/InfoArt'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

const sections = [
  {
    id: 'platform-purpose',
    icon: Target,
    title: 'Platform purpose',
    text: 'NextStep AI helps learners understand skill gaps, follow role-based roadmaps, track progress, and generate certificates from completed learning activity.',
    points: ['Skill gaps', 'Role-based roadmaps', 'Progress tracking', 'Certificates'],
  },
  {
    id: 'account-responsibility',
    icon: KeyRound,
    title: 'Account responsibility',
    text: 'Users are responsible for maintaining accurate profile details, protecting their login credentials, and using the platform for lawful educational activity.',
    points: ['Accurate profile', 'Protected credentials', 'Lawful, educational use'],
  },
  {
    id: 'learning-recommendations',
    icon: Lightbulb,
    title: 'Learning recommendations',
    text: 'Roadmaps, video suggestions, and AI guidance are educational recommendations. Users should still evaluate job requirements, institute standards, and hiring expectations independently.',
  },
  {
    id: 'certificates',
    icon: Award,
    title: 'Certificates and verification',
    text: 'Certificates reflect progress completed inside the platform. Sharing or verifying a certificate does not guarantee employment, admission, or third-party accreditation.',
  },
]

const TermsPage = () => {
  useDocumentMeta({
    title: 'Terms of Use | NextStep AI',
    description: 'Terms governing the use of NextStep AI roadmaps, progress tracking, and certificate tools.',
  })

  return (
    <div className="info-page">
      <InfoTopBar />
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-6 sm:px-6 lg:pt-10">
        <InfoHero
          eyebrow="Terms of use"
          title="The ground rules for learning with NextStep AI"
          description="What the platform is for, what we expect from every account, and what roadmaps, recommendations and certificates do and do not promise."
          art={<TermsArt />}
        />

        <div className="mt-10">
          <PolicySections sections={sections} label="Terms of use sections" />
        </div>

        <Reveal className="info-cta mt-10">
          <div>
            <h2 className="info-h3">Something unclear?</h2>
            <p className="info-muted mt-2">If a part of these terms needs explaining, the support team is happy to help.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/privacy" className="btn-secondary">Privacy policy</Link>
            <Link to="/contact" className="btn-primary">Contact us <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </Reveal>
      </div>
    </div>
  )
}

export default TermsPage
