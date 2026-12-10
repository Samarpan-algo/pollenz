/*
 * Shared building blocks. Pages compose these instead of styling elements themselves, so the look
 * stays consistent and every colour comes from the @theme tokens in index.css.
 */

/** Pollenz mark: a marigold hexagon with three dots (people pooling), plus the wordmark. */
export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-ink ${className}`}>
      <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
        <polygon points="12,1 22,6.5 22,17.5 12,23 2,17.5 2,6.5" fill="var(--color-marigold)" />
        <circle cx="12" cy="8.5" r="2.2" fill="var(--color-ink)" />
        <circle cx="8.2" cy="14.5" r="2.2" fill="var(--color-ink)" />
        <circle cx="15.8" cy="14.5" r="2.2" fill="var(--color-ink)" />
      </svg>
      Pollenz
    </span>
  )
}

const BUTTON_STYLES = {
  primary: 'bg-marigold text-ink hover:bg-marigold-dark border-transparent',
  brand: 'bg-marigold text-ink hover:bg-marigold-dark border-transparent',
  secondary: 'bg-surface text-ink hover:bg-marigold-soft border-line',
  ghost: 'bg-transparent text-ink hover:bg-marigold-soft border-transparent',
  danger: 'bg-surface text-danger hover:bg-danger-soft border-danger/40',
}

const BUTTON_BASE =
  'inline-flex items-center justify-center rounded-full border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

export function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return <button type={type} className={`${BUTTON_BASE} px-4 py-2 text-sm ${BUTTON_STYLES[variant]} ${className}`} {...props} />
}

/** Link styled as a button, for navigation actions. Pass `as={Link}` for router links. */
export function ButtonLink({ variant = 'primary', className = '', as: Component = 'a', ...props }) {
  return <Component className={`${BUTTON_BASE} px-5 py-2.5 text-sm ${BUTTON_STYLES[variant]} ${className}`} {...props} />
}

const INPUT_CLASS =
  'block w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-muted/70 focus:border-ink'

export function Input(props) {
  return <input className={INPUT_CLASS} {...props} />
}

export function Select({ children, ...props }) {
  return (
    <select className={INPUT_CLASS} {...props}>
      {children}
    </select>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  )
}

export function ErrorText({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
      {children}
    </p>
  )
}

export function Card({ className = '', ...props }) {
  return <div className={`rounded-2xl border border-line bg-surface p-4 ${className}`} {...props} />
}

export function Section({ title, children, action, id }) {
  return (
    <section className="space-y-3" id={id}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Loading({ children = 'Loading...' }) {
  return <p className="py-8 text-center text-sm text-ink-muted">{children}</p>
}

export function Empty({ children }) {
  return (
    <p className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-sm text-ink-muted">{children}</p>
  )
}

/** Tinted panel for short explanations. `tone`: info (marigold), paid, owe, danger. */
export function Callout({ tone = 'info', title, children, className = '' }) {
  const tones = {
    info: 'bg-marigold-soft border-marigold/40',
    paid: 'bg-paid-soft border-paid/30',
    owe: 'bg-owe-soft border-owe/30',
    danger: 'bg-danger-soft border-danger/30',
  }
  return (
    <div className={`rounded-2xl border p-4 ${tones[tone]} ${className}`}>
      {title && <p className="font-bold">{title}</p>}
      <div className="text-sm">{children}</div>
    </div>
  )
}

/** Up to two initials from a name, e.g. "Asha Rao" -> "AR". */
function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/** Initials avatar. Decorative: the name is always shown next to it. */
export function Avatar({ name, size = 'md' }) {
  const sizes = { sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base' }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-marigold-soft font-bold text-marigold-ink ring-1 ring-marigold/40 ${sizes[size]}`}
    >
      {initials(name)}
    </span>
  )
}

/** Marks the pool host in member lists. */
export function HostTag() {
  return <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold tracking-wide text-paper">HOST</span>
}

/** Small "Paid" / "Unpaid" label. Colour is backed by a symbol and the word itself. */
export function PaidTag({ paid, children }) {
  return paid ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-paid-soft px-2 py-0.5 text-xs font-semibold text-paid">
      <span aria-hidden="true">✓</span>
      {children ?? 'Paid'}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-owe-soft px-2 py-0.5 text-xs font-semibold text-owe">
      <span aria-hidden="true">!</span>
      {children ?? 'Unpaid'}
    </span>
  )
}

export function ProgressBar({ current, target }) {
  const pct = target > 0 ? Math.min(100, Math.floor((current * 100) / target)) : 0
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-2.5 w-full overflow-hidden rounded-full bg-marigold-soft"
    >
      <div className="h-full rounded-full bg-marigold" style={{ width: `${pct}%` }} />
    </div>
  )
}

const STATUS_STYLES = {
  OPEN: 'bg-marigold-soft text-marigold-ink',
  LOCKED: 'bg-ink text-paper',
  ORDERED: 'bg-line text-ink',
  DELIVERED: 'bg-line text-ink',
  SETTLED: 'bg-paid-soft text-paid',
  CANCELLED: 'bg-danger-soft text-danger',
  EXPIRED: 'bg-danger-soft text-danger',
}

function statusLabel(status) {
  return status ? status.charAt(0) + status.slice(1).toLowerCase() : ''
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLES[status] ?? 'bg-line text-ink'}`}
    >
      {statusLabel(status)}
    </span>
  )
}

export const PLATFORMS = ['BLINKIT', 'INSTAMART', 'ZEPTO', 'BIGBASKET', 'OTHER']
export const POOL_STATUSES = ['OPEN', 'LOCKED', 'ORDERED', 'DELIVERED', 'SETTLED', 'CANCELLED', 'EXPIRED']

export function platformLabel(p) {
  return p ? p.charAt(0) + p.slice(1).toLowerCase() : ''
}
