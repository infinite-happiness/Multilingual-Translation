import { useEffect, useState, type RefObject } from 'react'

/** How close to an end, in pixels, the page counts as being at that end. */
const EDGE = 8

/**
 * Tells whether part of the page is above and whether part of it is below the visible part of the area that scrolls
 * (the main element the element is in). Give it the element whose height is the length of the content, so it is checked
 * again when the content gets taller or shorter.
 */
export function useScrollEdges(content: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ above: false, below: false })

  useEffect(() => {
    const element = content.current
    const scroller = element?.closest('main')
    if (!element || !scroller) return
    const check = () => {
      const above = scroller.scrollTop > EDGE
      const below = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - EDGE
      setEdges((current) => (current.above === above && current.below === below ? current : { above, below }))
    }
    check()
    scroller.addEventListener('scroll', check, { passive: true })
    // The content gets taller or shorter when words are searched, added or deleted, or when the text is wrapped or cut off.
    const observer = new ResizeObserver(check)
    observer.observe(element)
    observer.observe(scroller)
    return () => {
      scroller.removeEventListener('scroll', check)
      observer.disconnect()
    }
  }, [content])

  return edges
}
