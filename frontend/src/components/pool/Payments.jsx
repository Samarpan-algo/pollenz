import { markPaid } from '../../api/pools.js'
import { useAction } from '../../hooks/useAction.js'
import { formatPaise } from '../../lib/money.js'
import { Avatar, Button, Card, ErrorText, HostTag, PaidTag, Section } from '../ui.jsx'

/**
 * Everyone's share and payment state for ORDERED / DELIVERED / SETTLED. The host marks members paid
 * here. This user's own share and the Pay via UPI button are in NextStep.
 */
export default function Payments({ pool, isHost, refresh }) {
  const { busy, error, run } = useAction(refresh)
  const payable = pool.status === 'ORDERED' || pool.status === 'DELIVERED'
  const act = (fn) =>
    run(async () => {
      await fn()
      await refresh()
    })

  return (
    <Section title="Bill and payments">
      <Card className="p-0">
        <ul className="divide-y divide-line">
          {pool.members.map((m) => (
            <li key={m.memberId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar name={m.name} size="sm" />
                <span className="truncate font-medium">{m.name}</span>
                {m.userId === pool.hostId && <HostTag />}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="font-bold tabular-nums">{m.sharePaise == null ? '-' : formatPaise(m.sharePaise)}</span>
                <PaidTag paid={m.paid} />
                {isHost && payable && !m.paid && (
                  <Button className="px-3 py-1" disabled={busy} onClick={() => act(() => markPaid(pool.id, m.memberId))}>
                    Mark paid
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
        {pool.feesPaise != null && (
          <p className="border-t border-line px-4 py-3 text-sm text-ink-muted">Shared fees: {formatPaise(pool.feesPaise)}</p>
        )}
      </Card>
      <ErrorText>{error}</ErrorText>
    </Section>
  )
}

