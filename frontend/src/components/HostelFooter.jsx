import { Link } from 'react-router'
import { useInView, usePrefersReducedMotion } from '../hooks/useInView.js'
import { Logo } from './ui.jsx'

/*
 * Landing page footer: link columns, then a decorative street of hostel buildings. When the footer
 * scrolls into view, a delivery scooter rides in once from the left and parks at a hostel door.
 * The whole scene is hidden from screen readers.
 */

const GROUND = 110 // y of the road surface in the scene's SVG units
const RIDE_MS = 3000

const FILLS = {
  M: { wall: 'var(--color-marigold)', lit: 'var(--color-marigold-soft)', dim: 'var(--color-marigold-dark)' },
  L: { wall: 'var(--color-marigold-light)', lit: 'var(--color-surface)', dim: 'var(--color-marigold)' },
  B: { wall: 'var(--color-cocoa)', lit: 'var(--color-marigold-light)', dim: 'var(--color-cocoa-light)' },
}

/*
 * Buildings: x, width, height, colour (M marigold, L light marigold, B dark brown) and whether it has
 * a rooftop water tank. `park` is the x where the scooter stops, just left of one building's door.
 */
const DESKTOP = {
  width: 1200,
  park: 500,
  buildings: [
    { x: 20, w: 120, h: 64, c: 'M', tank: true },
    { x: 160, w: 150, h: 84, c: 'B' },
    { x: 330, w: 120, h: 56, c: 'L', tank: true },
    { x: 470, w: 170, h: 76, c: 'M' },
    { x: 660, w: 130, h: 86, c: 'B', tank: true },
    { x: 810, w: 150, h: 60, c: 'L' },
    { x: 980, w: 190, h: 80, c: 'M', tank: true },
  ],
}

// Mobile shows fewer buildings at a readable size instead of squeezing all seven.
const MOBILE = {
  width: 400,
  park: 8,
  buildings: [
    { x: 10, w: 110, h: 64, c: 'M', tank: true },
    { x: 140, w: 130, h: 84, c: 'B' },
    { x: 290, w: 100, h: 58, c: 'L', tank: true },
  ],
}

/** Small pointy-top hexagon centred on (cx, cy). */
function hexPoints(cx, cy, r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90)
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')
}

function Building({ b, index }) {
  const fill = FILLS[b.c]
  const top = GROUND - b.h
  const doorX = b.x + b.w / 2
  // A grid of hexagon windows above the door; a fixed pattern leaves some of them dimmer.
  const cols = Math.floor((b.w - 16) / 20)
  const rows = Math.floor((b.h - 30) / 18)
  const left = b.x + (b.w - (cols - 1) * 20) / 2
  const windows = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dim = (r * 3 + c * 5 + index) % 4 === 0
      windows.push(<polygon key={`${r}-${c}`} points={hexPoints(left + c * 20, top + 14 + r * 18, 5.5)} fill={dim ? fill.dim : fill.lit} />)
    }
  }
  return (
    <g>
      {b.tank && (
        <g>
          <path d={`M${b.x + 18} ${top} v-4 M${b.x + 34} ${top} v-4`} stroke="var(--color-cocoa)" strokeWidth="2" />
          <rect x={b.x + 14} y={top - 15} width="24" height="11" rx="2" fill="var(--color-cocoa-light)" />
          <ellipse cx={b.x + 26} cy={top - 15} rx="12" ry="3" fill="var(--color-cocoa)" />
        </g>
      )}
      <rect x={b.x} y={top} width={b.w} height={b.h} rx="3" fill={fill.wall} />
      {windows}
      <path d={`M${doorX - 7} ${GROUND} v-15 a7 7 0 0 1 14 0 v15 z`} fill={b.c === 'B' ? 'var(--color-marigold)' : 'var(--color-cocoa)'} />
    </g>
  )
}

/** Delivery scooter with a hexagon box, drawn with its wheels resting on y = 0. */
function Scooter() {
  return (
    <g>
      <polygon points={hexPoints(13, -31, 11)} fill="var(--color-marigold)" stroke="var(--color-ink)" strokeWidth="2" />
      <rect x="3" y="-21" width="24" height="8" rx="4" fill="var(--color-ink)" />
      <rect x="12" y="-13" width="22" height="4" rx="2" fill="var(--color-ink)" />
      <path d="M33 -10 L40 -32 M36 -32 H45" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="42" cy="-24" r="2.5" fill="var(--color-marigold-light)" />
      <circle cx="9" cy="-6" r="6" fill="var(--color-ink)" />
      <circle cx="9" cy="-6" r="2" fill="var(--color-paper)" />
      <circle cx="40" cy="-6" r="6" fill="var(--color-ink)" />
      <circle cx="40" cy="-6" r="2" fill="var(--color-paper)" />
    </g>
  )
}

function Scene({ layout, rideIn, reducedMotion, className }) {
  return (
    <svg viewBox={`0 0 ${layout.width} 124`} preserveAspectRatio="xMidYMax meet" className={className}>
      {layout.buildings.map((b, i) => (
        <Building key={b.x} b={b} index={i} />
      ))}
      {/* Thin road with a dashed centre line. It runs far past both edges so that on screens wider
          than the scene it still spans the full width (the SVG clips to its own box, not the viewBox). */}
      <rect x="-4000" y={GROUND} width="9000" height="10" fill="var(--color-ink)" />
      <path d={`M-4000 ${GROUND + 5} H5000`} stroke="var(--color-marigold-light)" strokeWidth="1.5" strokeDasharray="14 12" />
      <g transform={`translate(0 ${GROUND})`}>
        <g
          style={{
            // Parked unless the ride is still to come. It starts a full scene width to the left so it
            // is off-screen even on very wide windows. px here are SVG units.
            transform: `translateX(${rideIn ? -layout.width : layout.park}px)`,
            transition: reducedMotion ? 'none' : `transform ${RIDE_MS}ms cubic-bezier(0.25, 0.8, 0.3, 1)`,
          }}
        >
          <Scooter />
        </g>
      </g>
    </svg>
  )
}

const COLUMNS = [
  {
    title: 'Pollenz',
    links: [
      { label: 'What it does', href: '#what-it-does' },
      { label: 'How it works', href: '#how-it-works' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Log in', to: '/login' },
      { label: 'Sign up', to: '/register' },
    ],
  },
  { title: 'Project', links: [{ label: 'GitHub', href: 'https://github.com/Samarpan-algo/pollenz' }] },
]

export default function HostelFooter() {
  const [ref, inView] = useInView({ threshold: 0.2 })
  const reducedMotion = usePrefersReducedMotion()
  const rideIn = !inView // before the footer is seen, the scooter waits off-screen to the left

  return (
    <footer ref={ref} className="mt-4 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 pt-10 pb-6 sm:flex-row sm:justify-between">
        <nav aria-label="Footer" className="grid grid-cols-3 gap-6 text-sm">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="font-bold">{col.title}</h2>
              <ul className="mt-2 space-y-1.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link to={l.to} className="text-ink-muted hover:text-ink hover:underline">
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} className="text-ink-muted hover:text-ink hover:underline">
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex flex-col gap-1 sm:items-end">
          <Logo />
          <p className="text-sm text-ink-muted">Made by Samarpan Bera</p>
        </div>
      </div>
      <div aria-hidden="true" className="overflow-hidden">
        <Scene layout={MOBILE} rideIn={rideIn} reducedMotion={reducedMotion} className="block h-[124px] w-full sm:hidden" />
        <Scene layout={DESKTOP} rideIn={rideIn} reducedMotion={reducedMotion} className="hidden h-[124px] w-full sm:block" />
      </div>
    </footer>
  )
}
