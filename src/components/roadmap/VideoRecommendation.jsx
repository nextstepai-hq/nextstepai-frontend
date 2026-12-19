import { motion, useReducedMotion } from 'framer-motion'
import { Award, BadgeCheck, CalendarClock, Eye, MessageSquareQuote, ThumbsUp } from 'lucide-react'

const REASON_ICONS = {
  learners: MessageSquareQuote,
  reach: Eye,
  approval: ThumbsUp,
  channel: BadgeCheck,
  freshness: CalendarClock,
}

/**
 * "Why this lesson" panel for the top-ranked video. Every line comes from real
 * YouTube data or from a summary of the video's real comments.
 */
const VideoRecommendation = ({ video }) => {
  const reduce = useReducedMotion()
  const rec = video?.recommendation
  if (!video?.recommended || !rec) return null

  const reasons = rec.reasons || []

  return (
    <motion.section
      key={video.video_id}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="video-rec"
      aria-label="Why we recommend this lesson"
    >
      <div className="video-rec__head">
        <span className="video-rec__seal" aria-hidden="true"><Award size={20} /></span>
        <div className="min-w-0">
          <p className="video-rec__badge">Recommended</p>
          <h4 className="video-rec__title">{rec.headline || 'Most trusted lesson for this skill'}</h4>
          {rec.compared_videos ? (
            <p className="video-rec__sub">Ranked first out of {rec.compared_videos} YouTube lessons on views, likes, channel and learner feedback.</p>
          ) : null}
        </div>
        {typeof video.quality_score === 'number' ? (
          <div className="video-rec__score" title="Overall score from views, likes, channel, freshness and learner comments">
            <strong>{video.quality_score}</strong>
            <span>/100</span>
          </div>
        ) : null}
      </div>

      {reasons.length ? (
        <ul className="video-rec__reasons">
          {reasons.map((reason) => {
            const Icon = REASON_ICONS[reason.type] || BadgeCheck
            return (
              <li key={reason.type} className={`video-rec__reason video-rec__reason--${reason.type}`}>
                <Icon size={16} aria-hidden="true" />
                <span>
                  {reason.type === 'learners' ? (
                    <>
                      <small>From {rec.analysed_comments || 'top'} learner comments</small>
                      “{reason.text}”
                    </>
                  ) : reason.text}
                </span>
              </li>
            )
          })}
        </ul>
      ) : null}

      {rec.positives?.length || rec.concerns?.length ? (
        <div className="video-rec__chips">
          {rec.positives?.map((p) => <span key={p} className="video-rec__chip is-good">{p}</span>)}
          {rec.concerns?.map((c) => <span key={c} className="video-rec__chip is-warn">Some mention: {c}</span>)}
        </div>
      ) : null}
    </motion.section>
  )
}

export default VideoRecommendation
