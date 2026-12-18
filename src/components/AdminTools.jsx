import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BarChart3, Briefcase, ClipboardList, FileSearch, FolderOpen, History, Lock, Megaphone, Route, Settings, Share2, Sparkles } from 'lucide-react'
import { EmptyState } from './AppShell'
import CatalogManager from './admin/CatalogManager'
import MediaLibrary from './admin/MediaLibrary'
import Communications from './admin/Communications'
import { PlatformSettings, SocialLinksSettings } from './admin/SettingsPanels'
import ReportsPanel from './admin/ReportsPanel'
import ActivityTable from './admin/ActivityTables'

/*
 * CMS / reports workspace. Props are unchanged from the previous version:
 * `role` filters modules, `allowedModules` scopes a tab, `initialModule` preselects one.
 * Permissions are still enforced by the API; this only hides what a role can't use.
 */
const moduleOptions = [
  { id: 'career-roles', label: 'Career roles', icon: Briefcase, roles: ['admin', 'super_admin', 'content_manager'] },
  { id: 'skills', label: 'Skills', icon: Sparkles, roles: ['admin', 'super_admin', 'content_manager'] },
  { id: 'roadmap-templates', label: 'Roadmap templates', icon: Route, roles: ['admin', 'super_admin', 'content_manager'] },
  { id: 'media', label: 'Media library', icon: FolderOpen, roles: ['admin', 'super_admin', 'content_manager'] },
  { id: 'communications', label: 'Announcements', icon: Megaphone, roles: ['admin', 'super_admin'] },
  { id: 'settings', label: 'Platform settings', icon: Settings, roles: ['admin', 'super_admin'] },
  { id: 'social-links', label: 'Footer social links', icon: Share2, roles: ['admin', 'super_admin'] },
  { id: 'reports', label: 'Reports', icon: BarChart3, roles: ['admin', 'super_admin', 'content_manager', 'instructor'] },
  { id: 'resume-analyses', label: 'Resume analyses', icon: FileSearch, roles: ['admin', 'super_admin'] },
  { id: 'quiz-attempts', label: 'Quiz attempts', icon: ClipboardList, roles: ['admin', 'super_admin', 'content_manager', 'instructor'] },
  { id: 'audit-logs', label: 'Audit log', icon: History, roles: ['admin', 'super_admin'] },
]

const renderModule = (id) => {
  switch (id) {
    case 'career-roles':
    case 'skills':
    case 'roadmap-templates':
      return <CatalogManager key={id} kind={id} />
    case 'media': return <MediaLibrary />
    case 'communications': return <Communications />
    case 'settings': return <PlatformSettings />
    case 'social-links': return <SocialLinksSettings />
    case 'reports': return <ReportsPanel />
    case 'resume-analyses':
    case 'quiz-attempts':
    case 'audit-logs':
      return <ActivityTable key={id} kind={id} />
    default: return null
  }
}

const AdminTools = ({ role, initialModule, allowedModules }) => {
  const reduceMotion = useReducedMotion()
  const options = moduleOptions.filter((item) =>
    item.roles.includes(role) && (!allowedModules || allowedModules.includes(item.id))
  )
  const startModule = options.some((item) => item.id === initialModule) ? initialModule : options[0]?.id
  const [module, setModule] = useState(startModule || '')
  const layoutGroup = `admin-tools-${(allowedModules || ['all']).join('-')}`

  if (!options.length) {
    return (
      <div className="admin-panel">
        <EmptyState icon={Lock} title="No sections available" description="Your account role does not have access to any sections in this area." />
      </div>
    )
  }

  return (
    <div className="admin-panel">
      {options.length > 1 ? (
        <nav className="admin-segment mb-7" aria-label="Sections">
          {options.map((item) => {
            const Icon = item.icon
            const active = module === item.id
            return (
              <button key={item.id} type="button" aria-pressed={active} className="admin-segment__btn" onClick={() => setModule(item.id)}>
                {active ? <motion.span layoutId={`${layoutGroup}-pill`} className="admin-segment__pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
                <Icon size={15} />
                {item.label}
              </button>
            )
          })}
        </nav>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={module}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {renderModule(module)}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default AdminTools
