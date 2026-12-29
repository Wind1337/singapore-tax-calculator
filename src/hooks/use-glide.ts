import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '@mantine/hooks'

const GLIDE_MS = 220

const easeOut = (t: number) => 1 - (1 - t) ** 3

/**
 * A number that eases towards `target` instead of jumping to it. Under `prefers-reduced-motion`
 * it is `target` itself, with no animation. The in-between values are real numbers on the way
 * from the old target to the new one, so a caller can look each one up on a curve and keep a
 * marker on the line the whole way.
 */
export function useGlide(target: number): number {
  const reduced = useReducedMotion()
  const [glided, setGlided] = useState(target)
  const [prevReduced, setPrevReduced] = useState(reduced)
  const shown = useRef(target)

  if (reduced !== prevReduced) {
    setPrevReduced(reduced)
    if (!reduced && glided !== target) setGlided(target)
  }

  useEffect(() => {
    if (reduced) {
      shown.current = target
      return
    }
    const origin = shown.current
    if (origin === target) return
    let start: number | null = null
    let frame = requestAnimationFrame(function step(now) {
      start ??= now
      const t = Math.min(1, (now - start) / GLIDE_MS)
      shown.current = t === 1 ? target : origin + (target - origin) * easeOut(t)
      setGlided(shown.current)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, reduced])

  return reduced ? target : glided
}
