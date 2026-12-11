import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, CrossIcon } from './BarIcons'

/** The two places in a step card's sticky bar where a step puts its buttons; each is null until the card has rendered it. */
export interface StepBarSlots {
  /** Holds the button that completes the step, which comes first in the bar. */
  main: HTMLElement | null
  /** Holds the other buttons of the step, which come last. */
  rest: HTMLElement | null
}

export const StepBarSlot = createContext<StepBarSlots>({ main: null, rest: null })

/** Memoizes the slots so the steps below the card only render again when one of the slots changes. */
export function useStepBarSlots(main: HTMLElement | null, rest: HTMLElement | null) {
  return useMemo(() => ({ main, rest }), [main, rest])
}

interface ActionsProps {
  /** The button that completes the step (done, accept, start translating) and any button grouped with it; on small screens the save icon follows. */
  main?: ReactNode
  /** The step's other buttons. */
  children?: ReactNode
}

/** Shows its content in the sticky bar of the step card it is rendered in, next to the navigation buttons the card adds itself. */
export function StepActions({ main, children }: ActionsProps) {
  const slots = useContext(StepBarSlot)
  return (
    <>
      {slots.main && main ? createPortal(main, slots.main) : null}
      {slots.rest && children ? createPortal(children, slots.rest) : null}
    </>
  )
}

interface BarButtonProps {
  /** The text shown on large screens, and the tooltip and accessible name on small screens, where only the icon is shown. */
  label: string
  icon: ReactNode
  onClick: () => void
  disabled?: boolean
  /** `primary` completes or accepts; `step` is for a button that belongs to the step itself; `secondary` is the default look. */
  variant?: 'primary' | 'step' | 'secondary'
  /** For a toggle button: whether it is switched on, which makes it look pushed in, and on large screens adds a check mark (a cross when off). Leave out for a plain button. */
  pressed?: boolean
}

/** A button for the sticky bar: text on large screens, an icon on small ones, and it never shrinks, so a crowded bar scrolls instead. */
export function BarButton({ label, icon, onClick, disabled, variant = 'secondary', pressed }: BarButtonProps) {
  const colors =
    variant === 'primary'
      ? 'bg-(--accent) font-medium text-(--accent-ink)'
      : variant === 'step'
        ? `border border-(--tone-green) ${pressed ? 'bg-(--tone-green)/30' : 'bg-(--tone-green)/15 hover:bg-(--tone-green)/25'}`
        : 'border border-(--line) hover:border-(--muted)'
  // The inner shadow makes a switched-on toggle look pushed in.
  const look = pressed ? `${colors} shadow-[inset_0_2px_5px_rgb(0_0_0/0.45)]` : colors
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      className={`grid shrink-0 place-items-center rounded-md text-sm disabled:opacity-40 max-md:size-9 md:px-4 md:py-2 ${look}`}
    >
      <span className="md:hidden">{icon}</span>
      <span className="flex items-center gap-1.5 max-md:hidden">
        {pressed !== undefined && (pressed ? <CheckIcon /> : <CrossIcon />)}
        {label}
      </span>
    </button>
  )
}
