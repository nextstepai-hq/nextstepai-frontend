import { useEffect, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'

/**
 * Counts up to a real value. Updates a single text node, and renders the
 * final number immediately for reduced-motion users.
 */
const AnimatedNumber = ({ value, duration = 0.9, suffix = '', className = '' }) => {
  const reduceMotion = useReducedMotion()
  const target = Number.isFinite(Number(value)) ? Number(value) : 0
  const [display, setDisplay] = useState(reduceMotion ? target : 0)

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(target)
      return undefined
    }
    const controls = animate(0, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [target, duration, reduceMotion])

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      {display}
      {suffix}
    </span>
  )
}

export default AnimatedNumber
