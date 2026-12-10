import { useNavigate } from 'react-router'
import { cancelPool, deliverPool, joinPool, leavePool, lockPool } from '../../api/pools.js'
import { useAction } from '../../hooks/useAction.js'
import { formatPaise, paiseToInput } from '../../lib/money.js'
import { formatDateTime, timeLeft } from '../../lib/time.js'
import { Button, ButtonLink, ErrorText, PaidTag, platformLabel } from '../ui.jsx'

const BILLED = ['ORDERED', 'DELIVERED', 'SETTLED']

function upiLink({ upiId, hostName, sharePaise }) {
  const e = encodeURIComponent
  return `upi://pay?pa=${e(upiId)}&pn=${e(hostName)}&am=${e(paiseToInput(sharePaise))}&cu=INR`
}

/**
 * After billing: what this member owes, or that they have paid, shown large. An unpaid member also
 * gets the Pay via UPI button here, because paying is their next step.
 */
function ShareCard({ pool, me, isHost }) {
  const payable = pool.status === 'ORDERED' || pool.status === 'DELIVERED'

  if (me.paid) {
    return (
      <div className="rounded-2xl border-2 border-paid/40 bg-paid-soft p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-paid uppercase">
          <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-paid text-white">
            ✓
          </span>
          Paid
        </p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight">{formatPaise(me.sharePaise)}</p>
        <p className="mt-1 text-sm text-ink-muted">
          {isHost ? 'Your own share, marked paid automatically because you are the host.' : 'You have paid your share.'}
          {!isHost && me.paidAt && ` Marked paid ${formatDateTime(me.paidAt)}.`}
        </p>
        {payable && <p className="mt-2 text-sm font-medium">Waiting for the others to pay.</p>}
        {pool.status === 'SETTLED' && <p className="mt-2 text-sm font-medium">Everyone has paid. This pool is settled.</p>}
      </div>
    )
  }

  return (
    <div className="rounded-2xl border-2 border-owe/40 bg-owe-soft p-5">
      <p className="flex items-center gap-2 text-sm font-bold text-owe uppercase">
        <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-owe text-white">
          !
        </span>
        You owe
      </p>
      <p className="mt-1 text-4xl font-extrabold tracking-tight">{formatPaise(me.sharePaise)}</p>
      <p className="mt-1 text-sm text-ink-muted">to {pool.hostName}, your items plus an equal share of the fees.</p>
      {payable && (
        <div className="mt-4 space-y-2">
          {pool.hostUpiId ? (
            <ButtonLink
              href={upiLink({ upiId: pool.hostUpiId, hostName: pool.hostName, sharePaise: me.sharePaise })}
              className="w-full px-6 py-3 text-base sm:w-auto"
            >
              Pay via UPI
            </ButtonLink>
          ) : (
            <p className="text-sm">
              {pool.hostName} has not set a UPI id. Ask them to add one in their profile, or pay them directly.
            </p>
          )}
          <p className="text-xs text-ink-muted">After paying, the host marks you as paid.</p>
        </div>
      )}
    </div>
  )
}

/**
 * The one thing this user should do next, which depends on the pool status and on whether they
 * are the host, a member or a visitor. Holds every pool action except item edits, the final bill
 * and marking members paid, which live next to the data they change.
 */
export default function NextStep({ pool, user, isHost, isMember, refresh }) {
  const navigate = useNavigate()
  const { busy, error, run } = useAction(refresh)
  const act = (fn) =>
    run(async () => {
      await fn()
      await refresh()
    })
  const confirmCancel = () => {
    if (window.confirm('Cancel this pool for everyone?')) act(() => cancelPool(pool.id))
  }

  const { status } = pool
  const me = pool.members.find((m) => m.userId === user.id)
  const host = pool.hostName
  const app = platformLabel(pool.platform)
  const showShare = BILLED.includes(status) && me && me.sharePaise != null

  // Build the action card: a title, a sentence, a main action and optional quieter actions.
  let step = null
  if (status === 'OPEN') {
    if (!isMember) {
      step = {
        title: 'Join this pool',
        body: `Join to add your items and chat with the pool. ${host} places one order for everyone after the pool locks.`,
        primary: (
          <Button disabled={busy} onClick={() => act(() => joinPool(pool.id))}>
            Join this pool
          </Button>
        ),
      }
    } else if (!isHost) {
      step = {
        title: 'Add your items',
        body: `Add what you want before the pool closes (${timeLeft(pool.closesAt)}). Then ${host} locks the pool and places the order.`,
        primary: <ButtonLink href="#my-items">Add your items</ButtonLink>,
        secondary: (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await leavePool(pool.id)
                navigate(`/communities/${pool.communityId}`)
              })
            }
          >
            Leave pool
          </Button>
        ),
      }
    } else {
      step = {
        title: 'Lock the pool when everyone is in',
        body: `Locking stops new members and item changes. Then you place the order in ${app}. At closing time it locks by itself if it has at least two members.`,
        primary: (
          <Button disabled={busy} onClick={() => act(() => lockPool(pool.id))}>
            Lock pool
          </Button>
        ),
        secondary: (
          <Button variant="danger" disabled={busy} onClick={confirmCancel}>
            Cancel pool
          </Button>
        ),
      }
    }
  } else if (status === 'LOCKED') {
    if (isHost) {
      step = {
        title: 'Place the order, then enter the final bill',
        body: `Order everything in ${app}. Then enter what each item really cost and the fees, so everyone sees their exact share.`,
        primary: <ButtonLink href="#final-bill">Enter final bill</ButtonLink>,
        secondary: (
          <Button variant="danger" disabled={busy} onClick={confirmCancel}>
            Cancel pool
          </Button>
        ),
      }
    } else if (isMember) {
      step = {
        title: `Waiting for ${host} to place the order`,
        body: `The pool is locked. Your share appears here once ${host} enters the final bill.`,
      }
    } else {
      step = { title: 'This pool is locked', body: 'It is no longer taking new members.' }
    }
  } else if (status === 'ORDERED' || status === 'DELIVERED') {
    if (isHost) {
      const paidCount = pool.members.filter((m) => m.paid).length
      step = {
        title: 'Collect payments',
        body: `${paidCount} of ${pool.members.length} members have paid. Mark each member paid when their UPI payment reaches you.${
          status === 'ORDERED' ? ' Mark the pool delivered when the order arrives.' : ''
        }`,
        primary: status === 'ORDERED' && (
          <Button disabled={busy} onClick={() => act(() => deliverPool(pool.id))}>
            Mark delivered
          </Button>
        ),
      }
    } else if (!isMember) {
      step = { title: 'This pool has been ordered', body: `${host} placed the order for its members.` }
    }
  } else if (status === 'SETTLED' && !isMember) {
    step = { title: 'This pool is settled', body: 'Everyone in it has paid.' }
  }

  // While the host collects payments, their own (already paid) share is a footnote, not the headline.
  const hostCollecting = isHost && (status === 'ORDERED' || status === 'DELIVERED')

  if (!showShare && !step && !error) return null
  return (
    <div className="space-y-3">
      {showShare && !hostCollecting && <ShareCard pool={pool} me={me} isHost={isHost} />}
      {step && (
        <section aria-labelledby="next-step" className="rounded-2xl border-2 border-marigold bg-surface p-5">
          <p className="text-xs font-bold tracking-wide text-marigold-ink uppercase">Next step</p>
          <h2 id="next-step" className="mt-1 text-xl font-extrabold">
            {step.title}
          </h2>
          <p className="mt-1 text-ink-muted">{step.body}</p>
          {(step.primary || step.secondary) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {step.primary}
              {step.secondary}
            </div>
          )}
        </section>
      )}
      {showShare && hostCollecting && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          Your own share {formatPaise(me.sharePaise)}
          <PaidTag paid={me.paid} />
          <span>marked automatically because you are the host</span>
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
