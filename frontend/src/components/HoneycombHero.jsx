import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../hooks/useInView.js'

/*
 * Animated honeycomb for the landing page hero.
 *
 * Each "shape" is a text grid that says which honeycomb cells are filled ('.' means empty), plus a
 * palette from @theme in index.css. One fixed set of hexagon tiles, as many as the largest shape
 * needs, is shared by every shape. Every STEP_MS the next shape takes over: each tile travels to its
 * new cell and takes its new colour through a CSS transition on transform and fill. The shapes loop
 * without stopping. Visitors who ask for reduced motion see the first shape as a still image. No
 * animation library is used.
 */

// One palette per shape. `ink` colours the caption: a shade dark enough to read as text.
const PALETTES = {
  marigold: {
    main: 'var(--color-marigold)',
    dark: 'var(--color-marigold-dark)',
    light: 'var(--color-marigold-light)',
    ink: 'var(--color-marigold-ink)',
  },
  blue: {
    main: 'var(--color-blue)',
    dark: 'var(--color-blue-dark)',
    light: 'var(--color-blue-light)',
    ink: 'var(--color-blue-dark)',
  },
  violet: {
    main: 'var(--color-violet)',
    dark: 'var(--color-violet-dark)',
    light: 'var(--color-violet-light)',
    ink: 'var(--color-violet-dark)',
  },
  leaf: {
    main: 'var(--color-leaf)',
    dark: 'var(--color-leaf-dark)',
    light: 'var(--color-leaf-light)',
    ink: 'var(--color-leaf-dark)',
  },
}

/*
 * Shape grids: 11 rows. Even rows (0, 2, ...) have 11 tiles; odd rows have 10 tiles and are shifted
 * right by half a tile, so the rows interlock like a honeycomb.
 *   X  main tile: drawn in the mosaic mix of the palette's main, dark and light shades
 *   W  light tile: always the palette's light shade, for details such as a tag or dots
 *   .  empty cell
 */
const SHAPES = [
  {
    caption: 'Order together',
    palette: PALETTES.marigold,
    // Shopping bag: a handle on top and a body with a light tag in the middle.
    grid: [
      '....XXX....',
      '...X..X...',
      '...X...X...',
      '.XXXXXXXX.',
      '.XXXXXXXXX.',
      '.XXXXXXXX.',
      '.XXXWWWXXX.',
      '.XXXWWXXX.',
      '.XXXWWWXXX.',
      '.XXXXXXXX.',
      '.XXXXXXXXX.',
    ],
  },
  {
    caption: 'Chat live',
    palette: PALETTES.blue,
    // Speech bubble: a rounded body with three light dots and a tail at the bottom left.
    grid: [
      '..XXXXXXX..',
      '.XXXXXXXX.',
      '.XXXXXXXXX.',
      'XXXXXXXXXX',
      '.XXWXWXWXX.',
      'XXXXXXXXXX',
      '.XXXXXXXXX.',
      '.XXXXXXXX.',
      '..XXX......',
      '.XX.......',
      '.X.........',
    ],
  },
  {
    caption: 'Split the bill',
    palette: PALETTES.violet,
    // Rupee sign: two bars on top and a stroke that bends down to the bottom right.
    grid: [
      '.XXXXXXXXX.',
      '....XXX...',
      '......XX...',
      '.XXXXXXXX.',
      '......XX...',
      '.....XX...',
      '.XXXXXX....',
      '..XXX.....',
      '....XXX....',
      '.....XX...',
      '......XXX..',
    ],
  },
  {
    caption: 'All settled',
    palette: PALETTES.leaf,
    // A tick.
    grid: [
      '...........',
      '..........',
      '........XX.',
      '.......XXX',
      '.XX....XXX.',
      'XXX...XX..',
      '.XXX.XXX...',
      '.XXXXXX...',
      '..XXXX.....',
      '...XX.....',
      '...........',
    ],
  },
]

/** Cells that touch (row, col) in the honeycomb. Odd rows sit half a tile to the right. */
function neighbours(row, col) {
  const shift = row % 2 ? 0 : -1
  return [
    [row, col - 1],
    [row, col + 1],
    [row - 1, col + shift],
    [row - 1, col + shift + 1],
    [row + 1, col + shift],
    [row + 1, col + shift + 1],
  ]
}

/*
 * Which shade an X tile at (row, col) gets. A fixed integer hash of the cell position scatters the
 * shades the same way on every render, so each shape looks like a mosaic rather than one flat
 * colour: mostly main, some dark and a few light. An X tile next to a W tile never turns light, so
 * details drawn with W (the bag's tag, the bubble's dots) stay easy to see.
 */
function mosaicShade(grid, palette, row, col) {
  let n = Math.imul(row * 31 + col, 2654435761) >>> 0
  n ^= n >>> 15
  n = Math.imul(n, 0x2c1b3c6d) >>> 0
  n ^= n >>> 12
  const pick = n % 12
  if (pick < 7) return palette.main
  if (pick < 10) return palette.dark
  const touchesW = neighbours(row, col).some(([r, c]) => grid[r]?.[c] === 'W')
  return touchesW ? palette.dark : palette.light
}

function tileFill(grid, palette, row, col) {
  const letter = grid[row][col]
  if (letter === 'X') return mosaicShade(grid, palette, row, col)
  if (letter === 'W') return palette.light
  return null
}

const STEP_MS = 3000 // time each shape stays on screen
const MOVE_MS = 900 // how long one tile takes to travel to its new cell
const STAGGER_MS = 4 // extra delay per tile; the last of 76 tiles starts about 300 ms after the first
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
const TARGETS = SHAPES.map(({ grid, palette }) =>
  grid.flatMap((line, row) =>
    [...line].flatMap((_, col) => {
      const fill = tileFill(grid, palette, row, col)
      return fill ? [{ ...cellCentre(row, col), fill }] : []
    }),
  ),
)

// One fixed set of tiles: exactly as many as the largest shape needs.
const TILE_COUNT = Math.max(...TARGETS.map((t) => t.length))

// The caption switches halfway through the tile movement (first tile starting to last tile
// arriving), so its name and colour match the shape the tiles are forming.
const CAPTION_DELAY_MS = Math.round((MOVE_MS + (TILE_COUNT - 1) * STAGGER_MS) / 2)

/**
 * Where tile `i` should be in shape `s`. Tiles beyond the shape's own cells shrink to zero on top
 * of a cell the shape already uses, so they vanish into the picture rather than into empty space.
 */
function tileTarget(s, i) {
  const cells = TARGETS[s]
  if (i < cells.length) return { ...cells[i], scale: 1 }
  return { ...cells[i % cells.length], scale: 0 }
}

// Fail fast in development if a grid row has the wrong length or an unknown letter.
if (import.meta.env.DEV) {
  SHAPES.forEach(({ caption, grid }) =>
    grid.forEach((line, row) => {
      const expected = row % 2 ? 10 : 11
      if (grid.length !== ROWS || line.length !== expected) {
        console.error(`HoneycombHero: shape "${caption}" row ${row} should have ${expected} tiles`)
      }
      if (/[^XW.]/.test(line)) {
        console.error(`HoneycombHero: shape "${caption}" row ${row} has a letter other than X, W or .`)
      }
    }),
  )
}

export default function HoneycombHero({ className = '' }) {
  const reducedMotion = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [captionIndex, setCaptionIndex] = useState(0)

  // Advance to the next shape every STEP_MS, looping forever. Skipped with reduced motion; the
  // cleanup clears the timer on unmount and when reduced motion is switched on.
  useEffect(() => {
    if (reducedMotion) return undefined
    const timer = setInterval(() => setIndex((i) => (i + 1) % SHAPES.length), STEP_MS)
    return () => clearInterval(timer)
  }, [reducedMotion])

  // With reduced motion, show the first shape as a still image.
  const shapeIndex = reducedMotion ? 0 : index
  const shape = SHAPES[reducedMotion ? 0 : captionIndex]

  // When the shape changes, update the caption CAPTION_DELAY_MS later. The cleanup clears the
  // pending timer on unmount and when the shape changes again first.
  useEffect(() => {
    if (reducedMotion) return undefined
    const timer = setTimeout(() => setCaptionIndex(index), CAPTION_DELAY_MS)
    return () => clearTimeout(timer)
  }, [index, reducedMotion])

  return (
    <figure className={`flex flex-col items-center gap-2 ${className}`}>
      <svg
        viewBox={`0 0 ${WIDTH.toFixed(1)} ${HEIGHT}`}
        className="h-auto w-full"
        role="img"
        aria-label={
          reducedMotion
            ? 'Honeycomb tiles forming a shopping bag.'
            : 'Honeycomb tiles forming, in turn, a shopping bag, a speech bubble, a rupee sign and a tick.'
        }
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
      {/* Full width and one line, so a longer or shorter caption never moves anything around it.
          The colour follows the shape, using the palette's dark text shade. */}
      <figcaption
        className="w-full text-center text-xl font-bold whitespace-nowrap transition-colors duration-700 sm:text-2xl"
        style={{ color: shape.palette.ink }}
      >
        {shape.caption}
      </figcaption>
    </figure>
  )
}
