import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { usePoolDetail } from '../hooks/usePoolDetail.js'
import { formatPaise } from '../lib/money.js'
import { formatDateTime, timeLeft } from '../lib/time.js'
import ChatPanel from '../components/pool/ChatPanel.jsx'
import FinalBillForm from '../components/pool/FinalBillForm.jsx'
import MemberList from '../components/pool/MemberList.jsx'
import NextStep from '../components/pool/NextStep.jsx'
import Payments from '../components/pool/Payments.jsx'
import PoolTimeline from '../components/pool/PoolTimeline.jsx'
import { Callout, ErrorText, Loading, ProgressBar, Section, StatusBadge, platformLabel } from '../components/ui.jsx'

const BILLED = ['ORDERED', 'DELIVERED', 'SETTLED']

export default function PoolPage() {
  const { id } = useParams()
  // key resets the realtime state when navigating between pools
  return <PoolView key={id} id={id} />
}

/**
 * Title, status and money. Before billing: time left and the estimate against the target. After
 * billing: only the final bill, which is the sum of every member's share (integer paise).
 */
function PoolHeader({ pool }) {
  const billed = BILLED.includes(pool.status)
  const finalBillPaise = billed ? pool.members.reduce((sum, m) => sum + (m.sharePaise ?? 0), 0) : null
  return (
    <header className="space-y-3">
      <Link to={`/communities/${pool.communityId}`} className="mb-2 inline-block text-sm font-semibold text-marigold-ink underline">
        Back to community
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wide text-marigold-ink uppercase">{platformLabel(pool.platform)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight break-words sm:text-3xl">{pool.title}</h1>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StatusBadge status={pool.status} />
          {pool.status === 'OPEN' && <span className="text-sm font-semibold">{timeLeft(pool.closesAt)}</span>}
        </div>
      </div>
      {billed ? (
        <p className="text-lg">
          Final bill <span className="font-extrabold">{formatPaise(finalBillPaise)}</span>
        </p>
      ) : (
        <div className="space-y-1">
          <ProgressBar current={pool.currentAmountPaise} target={pool.targetAmountPaise} />
          <p className="text-sm">
            <span className="font-bold">{formatPaise(pool.currentAmountPaise)}</span>
            <span className="text-ink-muted"> of {formatPaise(pool.targetAmountPaise)}</span>
          </p>
        </div>
      )}
      <p className="text-sm text-ink-muted">
        Host {pool.hostName} · pickup {pool.pickupSpot}
        {pool.status === 'OPEN' && ` · closes ${formatDateTime(pool.closesAt)}`}
      </p>
    </header>
  )
}

function PoolView({ id }) {
  const { user } = useAuth()
  const { pool, error, loading, refresh, realtime } = usePoolDetail(id)

  if (loading && !pool) return <Loading />
  if (!pool) return <ErrorText>{error?.message || 'Pool not found.'}</ErrorText>

  const isHost = pool.hostId === user.id
  const isMember = pool.members.some((m) => m.userId === user.id)
  const showShares = BILLED.includes(pool.status) || (pool.status === 'CANCELLED' && pool.members.some((m) => m.sharePaise != null))
  const chatAside = isMember || pool.status === 'OPEN'

  return (
    <div className="space-y-6">
      <PoolHeader pool={pool} />
      <PoolTimeline status={pool.status} hostName={pool.hostName} />

      {error && <ErrorText>Could not refresh: {error.message}</ErrorText>}

      <NextStep pool={pool} user={user} isHost={isHost} isMember={isMember} refresh={refresh} />

      {/* Desktop: details on the left, chat on the right. Mobile: chat after the details. */}
      <div className={chatAside ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]' : ''}>
        <div className="space-y-6">
          {isHost && pool.status === 'LOCKED' && <FinalBillForm pool={pool} refresh={refresh} />}
          {showShares && isMember && <Payments pool={pool} isHost={isHost} refresh={refresh} />}
          <Section title={`Members and items (${pool.members.length})`}>
            <MemberList pool={pool} user={user} refresh={refresh} />
          </Section>
        </div>
        {chatAside && (
          <aside className="lg:sticky lg:top-4">
            {isMember ? (
              <ChatPanel poolId={pool.id} user={user} realtime={realtime} />
            ) : (
              <Section title="Chat">
                <Callout>Join this pool to read and send messages.</Callout>
              </Section>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
