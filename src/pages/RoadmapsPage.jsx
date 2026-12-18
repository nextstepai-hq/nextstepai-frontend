import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Compass } from 'lucide-react'
import toast from 'react-hot-toast'
import { roadmapAPI } from '../services/api'
import { EmptyState, LoadingScreen, PageContainer, PageIntro } from '../components/AppShell'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import RoadmapCard from '../components/art/RoadmapCard'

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

const RoadmapsPage = () => {
  useDocumentMeta({
    title: 'Roadmaps | NextStep AI',
    description: 'Browse, manage, and continue your active learning roadmaps.',
    robots: 'noindex, follow',
  })

  const [roadmaps, setRoadmaps] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRoadmaps()
  }, [])

  const fetchRoadmaps = async () => {
    try {
      const { data } = await roadmapAPI.getAll()
      setRoadmaps(data)
    } catch (error) {
      toast.error('Failed to load roadmaps')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this roadmap?')) return

    try {
      await roadmapAPI.delete(id)
      setRoadmaps((currentRoadmaps) => currentRoadmaps.filter((roadmap) => roadmap.id !== id))
      toast.success('Roadmap deleted')
    } catch (error) {
      toast.error('Failed to delete roadmap')
    }
  }

  if (loading) {
    return <LoadingScreen label="Loading your roadmaps..." />
  }

  return (
    <PageContainer>
      <PageIntro
        eyebrow="Learning Roadmaps"
        title="Manage your active paths"
        description="Open, review, and organize the personalized learning roadmaps you have generated."
        actions={
          <Link to="/analyze" className="btn-primary w-full justify-center shadow-lg shadow-[var(--brand-orange)]/20 transition-transform hover:scale-105 sm:w-auto">
            <Plus size={18} />
            <span>Create New Path</span>
          </Link>
        }
      />

      {roadmaps.length === 0 ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <EmptyState
            icon={Compass}
            title="No roadmaps yet"
            description="Create your first personalized learning roadmap from a resume and target role."
            action={
              <Link to="/analyze" className="btn-primary px-8">
                Get Started
              </Link>
            }
          />
        </motion.div>
      ) : (
        <motion.div 
          initial="hidden" 
          animate="visible" 
          variants={staggerContainer} 
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3"
        >
          {roadmaps.map((roadmap) => (
            <motion.div key={roadmap.id} variants={fadeUp} className="h-full">
              <RoadmapCard roadmap={roadmap} onDelete={handleDelete} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </PageContainer>
  )
}

export default RoadmapsPage
