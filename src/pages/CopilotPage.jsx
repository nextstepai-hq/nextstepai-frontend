import { useSearchParams } from 'react-router-dom'
import CopilotChat from '../components/copilot/CopilotChat'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

const CopilotPage = () => {
  useDocumentMeta({
    title: 'Career Copilot | NextStep AI',
    description: 'Chat with your personal NextStep AI career and learning mentor.',
    robots: 'noindex, follow',
  })
  // ?c=<id> continues a conversation opened from the floating study helper.
  const [searchParams] = useSearchParams()
  return <CopilotChat variant="page" initialConversationId={searchParams.get('c')} />
}

export default CopilotPage
