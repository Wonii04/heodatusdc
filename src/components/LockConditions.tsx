import { CheckCircle2, Circle } from 'lucide-react'
import { LOCK_MODE, STATUS, type Piggy } from '@/lib/piggyVault'
import { fmtUsdc, formatDateTime, formatDuration } from '@/lib/format'

interface Props {
  piggy: Piggy
  /** Chain-corrected unix seconds. */
  now: number
}

/** Lists each unlock condition of a piggy and whether it is already met. */
export function LockConditions({ piggy, now }: Props) {
  const needsGoal = piggy.lockMode === LOCK_MODE.Goal || piggy.lockMode === LOCK_MODE.Dual
  const needsTime = piggy.lockMode === LOCK_MODE.Time || piggy.lockMode === LOCK_MODE.Dual
  const closed = piggy.status === STATUS.Closed
  const goalMet = piggy.saved >= piggy.target
  const timeMet = now >= Number(piggy.unlockAt)

  return (
    <ul className="space-y-2.5">
      {needsGoal && (
        <Row
          met={goalMet}
          closed={closed}
          title={`Đạt mục tiêu ${fmtUsdc(piggy.target)} USDC`}
          detail={goalMet ? 'Đã đủ số tiền' : `Còn thiếu ${fmtUsdc(piggy.target - piggy.saved)} USDC`}
        />
      )}
      {needsTime && (
        <Row
          met={timeMet}
          closed={closed}
          title={`Đến ngày ${formatDateTime(piggy.unlockAt)}`}
          detail={timeMet ? 'Đã đến hạn' : `Còn ${formatDuration(Number(piggy.unlockAt) - now)}`}
        />
      )}
    </ul>
  )
}

function Row({ met, closed, title, detail }: { met: boolean; closed: boolean; title: string; detail: string }) {
  const Icon = met ? CheckCircle2 : Circle
  return (
    <li className="flex items-start gap-3">
      <Icon className="mt-0.5 size-5 shrink-0" style={{ color: met ? 'var(--success)' : 'var(--subtle)' }} aria-hidden />
      <div>
        <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
          {title}
        </p>
        <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
          {closed ? 'Heo đã đóng' : detail}
        </p>
      </div>
    </li>
  )
}
