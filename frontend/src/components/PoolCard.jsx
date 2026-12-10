import { Link } from 'react-router'
import { formatPaise } from '../lib/money.js'
import { timeLeft } from '../lib/time.js'
import { Card, ProgressBar, StatusBadge, platformLabel } from './ui.jsx'

export default function PoolCard({ pool }) {
  return (
    <Link to={`/pools/${pool.id}`} className="block rounded-2xl">
      <Card className="h-full space-y-3 transition-colors hover:border-marigold">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-marigold-ink uppercase">{platformLabel(pool.platform)}</p>
            <p className="truncate text-lg font-bold">{pool.title}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge status={pool.status} />
            {pool.status === 'OPEN' && <span className="text-sm font-semibold">{timeLeft(pool.closesAt)}</span>}
          </div>
        </div>
        {/* The estimate only means something before billing; later statuses hide it. */}
        {(pool.status === 'OPEN' || pool.status === 'LOCKED') && (
          <div className="space-y-1">
            <ProgressBar current={pool.currentAmountPaise} target={pool.targetAmountPaise} />
            <p className="text-sm">
              <span className="font-bold">{formatPaise(pool.currentAmountPaise)}</span>
              <span className="text-ink-muted"> of {formatPaise(pool.targetAmountPaise)}</span>
            </p>
          </div>
        )}
        <p className="text-xs text-ink-muted">
          {pool.memberCount} {pool.memberCount === 1 ? 'member' : 'members'} · host {pool.hostName}
        </p>
      </Card>
    </Link>
  )
}
