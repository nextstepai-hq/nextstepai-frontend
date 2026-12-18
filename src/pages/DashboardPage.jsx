import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Map, Zap, Calendar, ArrowRight, Sparkles, Compass, Play, Bell, HelpCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import useAuthStore from '../store/authStore'
import { announcementsAPI, gamificationAPI, roadmapAPI } from '../services/api'
import { EmptyState, PageContainer } from '../components/AppShell'
import { AnnouncementsSkeleton, DashboardSkeleton } from '../components/Skeleton'
import AnimatedNumber from '../components/AnimatedNumber'
import AdaptiveImage from '../components/AdaptiveImage'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useLearningLanguage } from '../components/LanguageProvider'

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
}

const cardVariant = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: "easeOut" } }
}

const DashboardPage = () => {
  const { language } = useLearningLanguage()

  useDocumentMeta({
    title: 'Dashboard | NextStep AI',
    description: 'Review your education progress, active roadmaps, XP, and quick actions in one dashboard.',
    robots: 'noindex, follow',
  })

  const { user } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [roadmaps, setRoadmaps] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [announcementsLoading, setAnnouncementsLoading] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let timer
    if (!loading && user) {
      timer = window.setTimeout(() => {
        window.dispatchEvent(new Event('nextstep:dashboard-ready'))
      }, 0)
    }
    return () => window.clearTimeout(timer)
  }, [loading, user])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsResponse, roadmapsResponse] = await Promise.all([
          gamificationAPI.getStats(),
          roadmapAPI.getAll(),
        ])
        setStats(statsResponse.data)
        setRoadmaps(roadmapsResponse.data)
      } catch (error) {
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    announcementsAPI.getAll()
      .then((response) => setAnnouncements(response.data.data || []))
      .catch(() => toast.error('Failed to load announcements'))
      .finally(() => setAnnouncementsLoading(false))
  }, [])

  const primaryNextAction = useMemo(() => {
    if (roadmaps.length > 0) {
      return { label: 'Continue roadmap', link: `/roadmap/${roadmaps[0].id}` }
    }
    return { label: 'Start with skill analysis', link: '/analyze' }
  }, [roadmaps])

  if (loading) {
    return (
      <PageContainer>
        <DashboardSkeleton />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="space-y-8">
        
        {/* Hero Welcome Banner */}
        <motion.div variants={fadeUp}>
          <div data-tour="dashboard-welcome" className="relative overflow-hidden rounded-[2rem] bg-[var(--brand-charcoal)] p-8 text-white shadow-2xl ring-1 ring-white/10 md:p-12">
            <AdaptiveImage
              src="/dashboardimages/dashboard1.png"
              alt=""
              priority
              fill
              sizes="(max-width: 1280px) 100vw, 1280px"
              imgClassName="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#14171b]/95 via-[#14171b]/75 to-[#14171b]/25"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#14171b]/60 via-transparent to-transparent"></div>
            <div className="pointer-events-none absolute top-0 right-0 z-[1] h-full w-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
            <div className="pointer-events-none absolute -top-32 -right-32 z-[1] h-96 w-96 rounded-full bg-[var(--brand-blue)] opacity-20 mix-blend-screen blur-[100px] filter animate-pulse"></div>
            
            <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--brand-sky)] backdrop-blur-md border border-white/10">
                  <Sparkles size={14} /> Learner dashboard
                </div>
                <h1 className="text-4xl font-extrabold sm:text-5xl tracking-tight mb-4">
                  Welcome , {user?.name?.split(' ')[0] || 'Learner'}
                </h1>
                <p className="text-lg leading-relaxed text-white/80 mb-8 max-w-xl">
                  Ready to level up? Your learning language is set to <span className="text-white font-semibold">{language.label}</span>. Jump back into your path.
                </p>
                <div data-tour="dashboard-primary-action" className="flex flex-wrap gap-4">
                  <Link to={primaryNextAction.link} className="btn-primary shadow-lg shadow-[var(--brand-orange)]/30 hover:scale-105 transition-transform">
                    {primaryNextAction.label} <ArrowRight size={16} />
                  </Link>
                  <Link to="/roadmaps" className="btn-secondary !text-white border-white/20 hover:bg-white/10 hover:border-white transition-all">
                    View Library
                  </Link>
                  <button type="button" onClick={() => window.dispatchEvent(new Event('nextstep:start-tour'))} className="btn-secondary !text-white border-white/20 hover:bg-white/10 hover:border-white transition-all">
                    <HelpCircle size={17} /> How it works
                  </button>
                </div>
              </div>

              {/* Mini Stats in Banner */}
              <div className="grid grid-cols-2 gap-3 w-full md:w-auto mt-6 md:mt-0">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/20 bg-black/35 p-4 shadow-lg backdrop-blur-md transition-transform hover:scale-105">
                <Zap className="text-[var(--brand-orange)] mb-2" size={24} />
                <AnimatedNumber value={stats?.xp || 0} className="text-2xl font-black" />
                <span className="text-xs font-semibold text-white/70 uppercase tracking-wider">Total XP</span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/20 bg-black/35 p-4 shadow-lg backdrop-blur-md transition-transform hover:scale-105">
                <Calendar className="text-[var(--brand-lilac)] mb-2" size={24} />
                <AnimatedNumber value={stats?.streak || 0} duration={0.6} className="text-2xl font-black" />
                <span className="text-xs font-semibold text-white/70 uppercase tracking-wider">Day Streak</span>
              </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.section variants={fadeUp} aria-labelledby="announcements-heading" className="rounded-[1.8rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-[var(--surface)] p-3 text-[var(--brand-blue)]"><Bell size={20} /></div>
            <div>
              <h2 id="announcements-heading" className="text-xl font-bold">Announcements</h2>
              <p className="text-sm text-[var(--text-secondary)]">Updates from the NextStep AI team.</p>
            </div>
          </div>
          {announcementsLoading ? (
            <AnnouncementsSkeleton rows={1} />
          ) : announcements.length ? (
            <ul className="divide-y divide-[var(--border-soft)]">
              {announcements.map((announcement) => (
                <li key={announcement._id || announcement.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-bold">{announcement.title}</h3>
                    <time className="text-xs text-[var(--text-muted)]">
                      {announcement.published_at ? new Date(announcement.published_at).toLocaleDateString() : ''}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{announcement.message}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-[var(--text-muted)]">There are no new announcements.</p>}
        </motion.section>

        {/* Quick Actions Grid */}
        <motion.div data-tour="dashboard-actions" variants={staggerContainer} className="grid grid-cols-2 gap-4 md:grid-cols-4 sm:gap-5">
          {[
            { label: 'Analyze Skills', description: 'Find your skill gaps', link: '/analyze', image: '/dashboardimages/analyzeskills.png', tour: 'analyze', tint: 'from-blue-500/15 via-blue-400/5 to-transparent', accent: 'from-blue-500 to-sky-400', hover: 'hover:border-blue-400/60 hover:shadow-blue-500/20' },
            { label: 'Roadmaps', description: 'Guided learning paths', link: '/roadmaps', image: '/dashboardimages/roadmaps.jpeg', tour: 'roadmaps', tint: 'from-emerald-500/15 via-emerald-400/5 to-transparent', accent: 'from-emerald-500 to-teal-400', hover: 'hover:border-emerald-400/60 hover:shadow-emerald-500/20' },
            { label: 'Resume', description: 'ATS-friendly builder', link: '/resume-builder', image: '/dashboardimages/resumebuilder.png', tour: 'resume', tint: 'from-orange-500/15 via-orange-400/5 to-transparent', accent: 'from-orange-500 to-amber-400', hover: 'hover:border-orange-400/60 hover:shadow-orange-500/20' },
            { label: 'Certificates', description: 'Credentials you earned', link: '/certificates', image: '/dashboardimages/certificates.png', tour: 'certificates', tint: 'from-violet-500/15 via-violet-400/5 to-transparent', accent: 'from-violet-500 to-purple-400', hover: 'hover:border-violet-400/60 hover:shadow-violet-500/20' },
          ].map((item) => (
            <motion.div key={item.label} variants={cardVariant} whileHover={{ y: -6 }} whileTap={{ scale: 0.98 }} className="h-full">
              <Link
                to={item.link}
                data-tour={`dashboard-${item.tour}`}
                className={`group relative flex h-56 w-full flex-col overflow-hidden rounded-[1.5rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] shadow-sm transition-shadow duration-300 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)] sm:h-64 ${item.hover}`}
              >
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r ${item.accent}`}></span>
                <div className={`relative flex h-36 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br sm:h-44 ${item.tint}`}>
                  <AdaptiveImage
                    src={item.image}
                    alt=""
                    sizes="(max-width: 767px) 50vw, 25vw"
                    className="h-full w-full"
                    imgClassName="h-full w-full object-contain p-3 group-hover:scale-105"
                  />
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"></span>
                </div>
                <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-[var(--text-primary)] sm:text-base">{item.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] font-medium text-[var(--text-secondary)] sm:text-xs">{item.description}</span>
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-[var(--text-secondary)] transition-all duration-300 group-hover:border-transparent group-hover:bg-[var(--brand-blue)] group-hover:text-white">
                    <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>

        {/* Recent Roadmaps */}
        <motion.div variants={fadeUp}>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Active Paths</h2>
            <Link to="/roadmaps" className="text-sm font-semibold text-[var(--brand-blue)] hover:underline">
              View all
            </Link>
          </div>

          {roadmaps.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No active paths"
              description="Start by analyzing your skills to generate your very first roadmap."
              action={
                <Link to="/analyze" className="btn-primary">
                  Start Analysis
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {roadmaps.slice(0, 3).map((roadmap, index) => (
                <motion.div
                  key={roadmap.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + (index * 0.1) }}
                  whileHover={{ y: -6 }}
                  className="h-full"
                >
                  <Link to={`/roadmap/${roadmap.id}`} className="group flex h-full flex-col overflow-hidden rounded-[1.8rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-[var(--brand-blue)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]">
                    <div className="relative h-40 shrink-0 overflow-hidden sm:h-44">
                      <AdaptiveImage
                        src="/dashboardimages/active%20path.png"
                        alt=""
                        sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover group-hover:scale-105"
                      />
                      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"></span>
                      <span className="absolute right-4 top-4 rounded-full bg-black/45 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
                        {roadmap.nodes?.length || 0} Skills
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-[var(--surface-strong)] flex items-center justify-center text-[var(--text-primary)] shadow-sm group-hover:bg-[var(--brand-blue)] group-hover:text-white transition-colors">
                          <Map size={20} />
                        </div>
                      </div>

                      <h3 className="text-xl font-bold mb-2 line-clamp-1 group-hover:text-[var(--brand-blue)] transition-colors">{roadmap.target_role}</h3>
                      <p className="text-sm text-[var(--text-secondary)] mb-6">
                        Last active: {new Date(roadmap.updated_at || roadmap.created_at).toLocaleDateString()}
                      </p>

                      <div className="flex items-center justify-between border-t border-[var(--border-soft)] pt-4 mt-auto">
                         <span className="text-sm font-semibold text-[var(--text-primary)]">Continue learning</span>
                         <div className="w-8 h-8 rounded-full bg-[var(--brand-blue)]/10 text-[var(--brand-blue)] flex items-center justify-center group-hover:bg-[var(--brand-blue)] group-hover:text-white transition-all group-hover:scale-110">
                           <Play size={14} className="ml-0.5" />
                         </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

      </motion.div>
    </PageContainer>
  )
}

export default DashboardPage
