import { useEffect, useState } from 'react'

const format = (totalSeconds) => {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/**
 * Real wall-clock time since `startedAt`. Isolated so its 1s tick only
 * re-renders this text node. Freezes when `running` turns false.
 */
const ElapsedTime = ({ startedAt, running = true, className = '' }) => {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!running) return undefined
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [running])

  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000))

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      {format(seconds)}
    </span>
  )
}

export default ElapsedTime
