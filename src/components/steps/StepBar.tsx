import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** The element inside a step card's sticky bar where a step puts its own buttons; null until the card has rendered it. */
export const StepBarSlot = createContext<HTMLElement | null>(null)

/** Shows its children in the sticky bar of the step card it is rendered in, next to the navigation buttons the card adds itself. */
export function StepActions({ children }: { children: ReactNode }) {
  const slot = useContext(StepBarSlot)
  return slot ? createPortal(children, slot) : null
}
