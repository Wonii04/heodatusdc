import { Link } from 'react-router-dom'
import { Lock, LockOpen, PiggyBank, Users } from 'lucide-react'
import { KIND, KIND_LABEL, LOCK_SHORT, STATUS, type Piggy } from '@/lib/piggyVault'
import { fmtUsdc, progressPercent } from '@/lib/format'
import { Pill } from './ui'
import { ProgressBar } from './ProgressBar'

interface Props {
  id: bigint
  piggy: Piggy
}

export function PiggyCard({ id, piggy }: Props) {
  const closed = piggy.status === STATUS.Closed
  const hasTarget = piggy.target > 0n
  const percent = progressPercent(piggy.saved, piggy.target)
  const Icon = piggy.kind === KIND.Social ? Users : PiggyBank
  const amount = closed ? piggy.totalRaised : piggy.saved

  return (
    <Link
      to={`/p/${id}`}
      className="glass-card block rounded-3xl p-4 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.995]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: 'rgba(133,177,237,0.22)', color: 'var(--accent-hover)' }}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="display truncate text-base font-semibold">{piggy.name}</p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              {KIND_LABEL[piggy.kind]} · {LOCK_SHORT[piggy.lockMode]}
            </p>
          </div>
        </div>
        {closed ? (
          <Pill>Đã đóng</Pill>
        ) : (
          <Pill tone="neutral">
            {piggy.emergencyRequestedAt > 0n ? <Lock className="size-3" /> : <LockOpen className="size-3" />}#{id.toString()}
          </Pill>
        )}
      </div>

      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="display text-2xl font-bold tabular-nums">{fmtUsdc(amount)}</span>
        <span className="text-sm" style={{ color: 'var(--subtle)' }}>
          {hasTarget ? `/ ${fmtUsdc(piggy.target)} USDC` : 'USDC'}
        </span>
      </div>

      {hasTarget && !closed && (
        <div className="mt-3">
          <ProgressBar percent={percent} done={percent >= 100} label={`Đã đạt ${Math.floor(percent)}% mục tiêu`} />
        </div>
      )}
      {piggy.emergencyRequestedAt > 0n && !closed && (
        <p className="mt-2 text-xs font-semibold" style={{ color: 'var(--warn)' }}>
          Đang chờ rút khẩn cấp
        </p>
      )}
    </Link>
  )
}
