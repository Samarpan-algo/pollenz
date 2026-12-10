import { useEffect, useState, useSyncExternalStore } from 'react'

/*
 * Animated honeycomb for the landing page hero.
 *
 * Each "shape" is a text grid that says which honeycomb cells are filled, and in which colour ('.'
 * means empty). One fixed set of hexagon tiles, as many as the largest shape needs, is shared by
 * every shape. When the shape changes, each tile travels to its new cell and takes its new colour
 * through a CSS transition on transform and fill. No animation library is used.
 */

// Each letter in a shape grid maps to a theme colour (see @theme in index.css).
const COLORS = {
  M: 'var(--color-marigold)',
  D: 'var(--color-marigold-dark)',
  L: 'var(--color-marigold-light)',
  G: 'var(--color-paid-mid)',
}

/*
 * Shape grids: 11 rows. Even rows (0, 2, ...) have 11 tiles; odd rows have 10 tiles and are shifted
 * right by half a tile, so the rows interlock like a honeycomb. Edit a letter to recolour a tile.
 */
const SHAPES = [
  {
    caption: 'Order together',
    // Shopping bag: a handle on top and a body with a darker rim and one light tag.
    grid: [
      '....DDD....',
      '...D..D...',
      '...D...D...',
      '.DDDDDDDD.',
      '.MMMMMMMMM.',
      '.MMMMMMMM.',
      '.MMMMLMMMM.',
      '.MMMMMMMM.',
      '.MMMMMMMMM.',
      '.MMMMMMMM.',
      '.DDDDDDDDD.',
    ],
  },
  {
    caption: 'With your hostel',
    // Hostel building: a pointed roof, rows of light windows and a door at the bottom.
    grid: [
      '.....D.....',
      '....DD....',
      '...DDDDD...',
      '..DDDDDD..',
      '.MLMMLMMLM.',
      '.MMMMMMMM.',
      '.MLMMLMMLM.',
      '.MMMMMMMM.',
      '.MLMMLMMLM.',
      '.MMMDDMMM.',
      '.MMMMDMMMM.',
    ],
  },
  {
    caption: 'Split the bill',
    // A disc cut into three slices, one shade per slice.
    grid: [
      '...LLMMM...',
      '.LLLLMMMM.',
      '.LLLLMMMMM.',
      'LLLLLMMMMM',
      'LLLLLMMMMMM',
      'LLLLLMMMMM',
      'LLLLDDDMMMM',
      'LLDDDDDDMM',
      '.DDDDDDDDD.',
      '.DDDDDDDD.',
      '...DDDDD...',
    ],
  },
  {
    caption: 'All settled',
    // A green tick.
    grid: [
      '...........',
      '..........',
      '........GG.',
      '.......GGG',
      '.GG....GGG.',
      'GGG...GG..',
      '.GGG.GGG...',
      '.GGGGGG...',
      '..GGGG.....',
      '...GG.....',
      '...........',
    ],
  },
]

const STEP_MS = 3000 // time each shape stays on screen
const MOVE_MS = 900 // how long one tile takes to travel to its new cell
const STAGGER_MS = 4 // extra delay per tile; the last of 96 tiles starts about 380 ms after the first
const RADIUS = 10 // hexagon centre-to-corner distance, in SVG units
const TILE_W = Math.sqrt(3) * RADIUS // width of a pointy-top hexagon
const ROW_H = 1.5 * RADIUS // vertical distance between row centres
const ROWS = 11
const WIDTH = 11 * TILE_W
const HEIGHT = (ROWS - 1) * ROW_H + 2 * RADIUS

// Hexagon outline centred on (0, 0), drawn slightly smaller than the cell to leave a gap.
const HEX_POINTS = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 90)
  const r = RADIUS * 0.9
  return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`
}).join(' ')

/** Centre of the grid cell at (row, col), in SVG units. Odd rows sit half a tile to the right. */
function cellCentre(row, col) {
  return { x: (col + (row % 2 ? 1 : 0.5)) * TILE_W, y: row * ROW_H + RADIUS }
}

/*
 * Turn each text grid into a list of target positions for the tiles. The filled cells are read in
 * reading order (top row first, left to right), so tile 0 always goes to the top-left filled cell,
 * tile 1 to the next, and so on. Because every shape is read the same way, each tile travels a
 * fairly short path between shapes instead of jumping across the picture.
 */
const TARGETS = SHAPES.map(({ grid }) =>
  grid.flatMap((line, row) =>
    [...line].flatMap((letter, col) => (COLORS[letter] ? [{ ...cellCentre(row, col), fill: COLORS[letter] }] : [])),
  ),
)

// One fixed set of tiles: exactly as many as the largest shape needs.
const TILE_COUNT = Math.max(...TARGETS.map((t) => t.length))

/**
 * Where tile `i` should be in shape `s`. Tiles beyond the shape's own cells shrink to zero on top
 * of a cell the shape already uses, so they vanish into the picture rather than into empty space.
 */
function tileTarget(s, i) {
  const cells = TARGETS[s]
  if (i < cells.length) return { ...cells[i], scale: 1 }
  return { ...cells[i % cells.length], scale: 0 }
}

// Fail fast in development if a grid row has the wrong length.
if (import.meta.env.DEV) {
  SHAPES.forEach(({ caption, grid }) =>
    grid.forEach((line, row) => {
      const expected = row % 2 ? 10 : 11
      if (grid.length !== ROWS || line.length !== expected) {
        console.error(`HoneycombHero: shape "${caption}" row ${row} should have ${expected} tiles`)
      }
    }),
  )
}

/** True when the visitor asked the OS to reduce motion. Updates live if the setting changes. */
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)')
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  )
}

export default function HoneycombHero({ className = '' }) {
  const reducedMotion = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const animating = !reducedMotion && !paused

  // Advance to the next shape every STEP_MS. The cleanup clears the timer on pause and on unmount.
  useEffect(() => {
    if (!animating) return undefined
    const timer = setInterval(() => setIndex((i) => (i + 1) % SHAPES.length), STEP_MS)
    return () => clearInterval(timer)
  }, [animating])

  // With reduced motion, show the first shape as a still image.
  const shapeIndex = reducedMotion ? 0 : index
  const shape = SHAPES[shapeIndex]

  return (
    <figure className={`flex flex-col items-center gap-2 ${className}`}>
      <svg
        viewBox={`0 0 ${WIDTH.toFixed(1)} ${HEIGHT}`}
        className="h-auto w-full"
        role="img"
        aria-label="Honeycomb tiles forming a shopping bag, a hostel, a bill split three ways and a tick."
      >
        {Array.from({ length: TILE_COUNT }, (_, i) => {
          const t = tileTarget(shapeIndex, i)
          return (
            <polygon
              // The key is the tile's index, so React keeps the same element across shapes and the
              // browser animates it from its old position to its new one.
              key={i}
              points={HEX_POINTS}
              style={{
                fill: t.fill,
                // The hexagon is drawn around (0, 0); this moves it to its cell and sizes it.
                transform: `translate(${t.x.toFixed(2)}px, ${t.y}px) scale(${t.scale})`,
                transformOrigin: '0 0',
                transformBox: 'view-box',
                // Each tile starts a few milliseconds after the previous one, so the shape flows
                // into the next one instead of moving as a single block.
                transition: reducedMotion
                  ? 'none'
                  : `transform ${MOVE_MS}ms cubic-bezier(0.65, 0, 0.35, 1) ${i * STAGGER_MS}ms, fill ${MOVE_MS}ms ease ${i * STAGGER_MS}ms`,
              }}
            />
          )
        })}
      </svg>
      <figcaption className="flex items-center gap-3 whitespace-nowrap">
        <span className="text-base font-bold text-ink sm:text-lg">{shape.caption}</span>
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted hover:bg-marigold-soft"
          >
            {paused ? 'Play animation' : 'Pause animation'}
          </button>
        )}
      </figcaption>
    </figure>
  )
}
