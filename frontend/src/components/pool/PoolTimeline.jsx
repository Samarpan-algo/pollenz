import { Callout } from '../ui.jsx'

const STEPS = [
  { status: 'OPEN', label: 'Open' },
  { status: 'LOCKED', label: 'Locked' },
  { status: 'ORDERED', label: 'Ordered' },
  { status: 'DELIVERED', label: 'Delivered' },
  { status: 'SETTLED', label: 'Settled' },
]

/*
 * The state of each step for a pool in `status`: done, current, upcoming, or optional.
 * Delivered is optional: a pool settles as soon as everyone has paid, whether or not the host
 * marked it delivered. The API does not say which happened, so for an ORDERED or SETTLED pool the
 * Delivered step is shown as optional rather than done or skipped.
 */
function stepStates(status) {
  const current = STEPS.findIndex((s) => s.status === status)
  return STEPS.map((step, i) => {
    if (step.status === 'DELIVERED' && status !== 'DELIVERED' && current >= 2) return 'optional'
    if (status === 'SETTLED' && i === current) return 'done'
    if (i < current) return 'done'
    if (i === current) return 'current'
    return 'upcoming'
  })
}

const DOT = {
  done: 'bg-paid text-white border-paid',
  current: 'bg-marigold text-ink border-marigold ring-4 ring-marigold/30',
  upcoming: 'bg-surface text-ink-muted border-line',
  optional: 'bg-surface text-ink-muted border-ink-muted border-dashed',
}

const STATE_TEXT = { done: 'done', current: 'current step', upcoming: 'not yet', optional: 'optional' }

/** Five-step progress for a pool. CANCELLED and EXPIRED pools get an explanation instead. */
export default function PoolTimeline({ status, hostName }) {
  if (status === 'CANCELLED') {
    return (
      <Callout tone="danger" title="This pool was cancelled">
        {hostName} cancelled it before the order was placed, so nobody owes anything for it.
      </Callout>
    )
  }
  if (status === 'EXPIRED') {
    return (
      <Callout tone="danger" title="This pool expired while open">
        It reached its closing time with fewer than two members, so no order was placed.
      </Callout>
    )
  }

  const states = stepStates(status)
  return (
    <ol className="grid grid-cols-5" aria-label="Pool progress">
      {STEPS.map((step, i) => {
        const state = states[i]
        return (
          <li
            key={step.status}
            aria-current={state === 'current' ? 'step' : undefined}
            className="relative flex flex-col items-center gap-1 text-center"
          >
            {/* Connector line to the previous step. */}
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-3.5 right-1/2 h-0.5 w-full ${states[i - 1] === 'done' || (states[i - 1] === 'optional' && state === 'done') ? 'bg-paid' : 'bg-line'}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold ${DOT[state]}`}
            >
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className={`text-xs sm:text-sm ${state === 'current' ? 'font-bold text-ink' : 'text-ink-muted'}`}>
              {step.label}
            </span>
            {state === 'optional' && <span className="-mt-1 text-[11px] text-ink-muted">optional</span>}
            <span className="sr-only">({STATE_TEXT[state]})</span>
          </li>
        )
      })}
    </ol>
  )
}
