import { useEffect, useRef, useState } from 'react'
import { useInView, usePrefersReducedMotion } from '../hooks/useInView.js'
import {
  BagIcon,
  BiscuitIcon,
  FruitIcon,
  LockIcon,
  MilkIcon,
  PeopleIcon,
  PersonIcon,
  ReceiptIcon,
  RupeeIcon,
  ScooterIcon,
  TickIcon,
} from './icons.jsx'

/*
 * "How it works": four marigold hexagons. When the section scrolls into view they slide in from the
 * left one after another; as each one lands, small round icons pop out from behind it. Hovering or
 * tapping a step replays its pop-out. Only transform and opacity animate.
 */

const STEP_GAP_MS = 650 // time between one step sliding in and the next
const SLIDE_MS = 550 // how long a step takes to slide in
const POP_MS = 520 // how long a small icon takes to pop out

const STEPS = [
  {
    label: 'Join',
    sentence: "Join your hostel's community with its invite code.",
    Icon: PeopleIcon,
    extras: [{ Icon: PersonIcon }, { Icon: PersonIcon }, { Icon: PersonIcon }],
  },
  {
    label: 'Add items',
    sentence: 'Join a pool and add the items you want.',
    Icon: BagIcon,
    extras: [{ Icon: MilkIcon }, { Icon: BiscuitIcon }, { Icon: FruitIcon }],
  },
  {
    label: 'Host orders',
    sentence: 'The host locks the pool and places one order in the delivery app.',
    Icon: LockIcon,
    extras: [{ Icon: ReceiptIcon }, { Icon: ScooterIcon }],
  },
  {
    label: 'Pay by UPI',
    sentence: 'Everyone pays the host their exact share by UPI.',
    Icon: RupeeIcon,
    extras: [{ Icon: TickIcon, tone: 'paid' }],
  },
]

// Where the small icons end up, relative to the hexagon centre (px), for 1, 2 or 3 icons.
const SPOTS = {
  1: [{ x: 50, y: -46 }],
  2: [
    { x: -52, y: -42 },
    { x: 52, y: -42 },
  ],
  3: [
    { x: -56, y: -36 },
    { x: 0, y: -66 },
    { x: 56, y: -36 },
  ],
}

// Hexagon outline (pointy top) in a 100 x 100 box.
const HEX = '50,3 92,27 92,73 50,97 8,73 8,27'

function Step({ step, index, shown, reducedMotion }) {
  // `replay` hides the small icons for a moment so they can pop out again.
  const [hidden, setHidden] = useState(false)
  const [replayed, setReplayed] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const replay = () => {
    if (reducedMotion || !shown || hidden) return
    setReplayed(true)
    setHidden(true)
    timer.current = setTimeout(() => setHidden(false), 220)
  }

  const slideDelay = index * STEP_GAP_MS
  // The first pop-out waits for the step to land; replays start straight away.
  const popDelay = replayed ? 0 : slideDelay + SLIDE_MS - 80
  const out = shown && !hidden
  const spots = SPOTS[step.extras.length]

  return (
    <li
      className="flex flex-col items-center pt-16 text-center"
      onMouseEnter={replay}
      onClick={replay}
      style={{
        transform: shown ? 'none' : 'translateX(-48px)',
        opacity: shown ? 1 : 0,
        transition: reducedMotion ? 'none' : `transform ${SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) ${slideDelay}ms, opacity ${SLIDE_MS}ms ease ${slideDelay}ms`,
      }}
    >
      <div className="relative h-28 w-28 sm:h-32 sm:w-32">
        {/* Small icons sit behind the hexagon and travel out from its centre. */}
        {step.extras.map((extra, j) => {
          const spot = spots[j]
          return (
            <span
              key={j}
              aria-hidden="true"
              className={`absolute top-1/2 left-1/2 -mt-[18px] -ml-[18px] flex h-9 w-9 items-center justify-center rounded-full shadow-sm ring-2 ${
                extra.tone === 'paid' ? 'bg-paid-mid text-white ring-paid-soft' : 'bg-surface text-ink ring-marigold-light'
              }`}
              style={{
                transform: out ? `translate(${spot.x}px, ${spot.y}px) scale(1)` : 'translate(0, 0) scale(0.3)',
                opacity: out ? 1 : 0,
                transition: reducedMotion
                  ? 'none'
                  : out
                    ? `transform ${POP_MS}ms cubic-bezier(0.34, 1.7, 0.64, 1) ${popDelay + j * 90}ms, opacity 160ms ease ${popDelay + j * 90}ms`
                    : 'transform 180ms ease-in, opacity 180ms ease-in',
              }}
            >
              <extra.Icon className="h-5 w-5" />
            </span>
          )
        })}
        <svg viewBox="0 0 100 100" className="relative h-full w-full drop-shadow-sm" aria-hidden="true">
          <polygon points={HEX} fill="var(--color-marigold)" stroke="var(--color-marigold-dark)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-ink" aria-hidden="true">
          <step.Icon className="h-11 w-11 sm:h-12 sm:w-12" strokeWidth={2.2} />
        </span>
      </div>
      <h3 className="mt-3 text-lg font-bold">{step.label}</h3>
      <p className="sr-only">{step.sentence}</p>
    </li>
  )
}

export default function HowItWorks() {
  const [ref, inView] = useInView({ threshold: 0.35 })
  const reducedMotion = usePrefersReducedMotion()

  return (
    <section id="how-it-works" aria-labelledby="how-title" className="overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h2 id="how-title" className="text-2xl font-extrabold tracking-tight">
          How it works
        </h2>
        <ol ref={ref} className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
          {STEPS.map((step, i) => (
            <Step key={step.label} step={step} index={i} shown={inView} reducedMotion={reducedMotion} />
          ))}
        </ol>
        <p className="mt-8 text-center text-sm text-ink-muted">
          Order in the delivery app. Pay the host by UPI. Pollenz does the maths.
        </p>
      </div>
    </section>
  )
}
