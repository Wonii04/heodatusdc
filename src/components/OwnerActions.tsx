import { useAccount } from 'wagmi'
import { LockKeyhole, Wallet } from 'lucide-react'
import { STATUS, type Piggy } from '@/lib/piggyVault'
import { fmtUsdc } from '@/lib/format'
import { usePiggyActions } from '@/hooks/usePiggyActions'
import { ActionGate, Spinner, TxStatus } from './ui'

interface Props {
  id: bigint
  piggy: Piggy
  unlocked: boolean
}

/** Withdraw, release and close actions. Funds always go to the piggy owner. */
export function OwnerActions({ id, piggy, unlocked }: Props) {
  const { address } = useAccount()
  const actions = usePiggyActions()
  const isOwner = address?.toLowerCase() === piggy.owner.toLowerCase()
  const busy = actions.state.phase === 'wallet' || actions.state.phase === 'confirming'

  if (piggy.status === STATUS.Closed) return null
  const empty = piggy.saved === 0n

  // Visitors can only trigger a release when the piggy is set to release automatically.
  if (!isOwner) {
    if (!piggy.autoRelease || !unlocked || empty) return null
    return (
      <section className="glass-card space-y-3 rounded-3xl p-5" aria-label="Chuyển tiền cho chủ heo">
        <h2 className="display text-base font-semibold">Heo đã mở khóa</h2>
        <p className="text-sm text-pretty" style={{ color: 'var(--muted)' }}>
          Heo này tự động chuyển tiền cho chủ heo khi đủ điều kiện. Ai cũng có thể bấm kích hoạt, tiền luôn về ví chủ heo.
        </p>
        <ActionGate>
          <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void actions.withdraw(id)}>
            {busy ? <Spinner /> : <Wallet className="size-4" />} Chuyển {fmtUsdc(piggy.saved)} USDC cho chủ heo
          </button>
        </ActionGate>
        <TxStatus state={actions.state} />
      </section>
    )
  }

  return (
    <section className="glass-card space-y-3 rounded-3xl p-5" aria-label="Thao tác của chủ heo">
      <h2 className="display text-base font-semibold">Dành cho chủ heo</h2>

      {empty ? (
        <>
          <p className="text-sm text-pretty" style={{ color: 'var(--muted)' }}>
            Heo đang trống. Nếu cấu hình chưa đúng, bạn có thể đóng heo này rồi tạo heo mới. Điều kiện khóa của heo không thể sửa.
          </p>
          <ActionGate>
            <button type="button" className="btn btn-ghost w-full" disabled={busy} onClick={() => void actions.closeEmpty(id)}>
              {busy ? <Spinner /> : null} Đóng heo trống
            </button>
          </ActionGate>
        </>
      ) : unlocked ? (
        <>
          <p className="text-sm text-pretty" style={{ color: 'var(--muted)' }}>
            Điều kiện khóa đã được đáp ứng. Rút sẽ chuyển toàn bộ số tiền về ví của bạn và đóng heo.
            {piggy.autoRelease ? ' Heo này đặt chế độ tự động, nên người khác cũng có thể kích hoạt việc chuyển này cho bạn.' : ''}
          </p>
          <ActionGate>
            <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void actions.withdraw(id)}>
              {busy ? <Spinner /> : <Wallet className="size-4" />} Rút {fmtUsdc(piggy.saved)} USDC
            </button>
          </ActionGate>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-ghost w-full" disabled>
            <LockKeyhole className="size-4" /> Rút tiền (đang khóa)
          </button>
          <p className="text-xs text-pretty" style={{ color: 'var(--muted)' }}>
            Bạn chỉ rút được khi đáp ứng điều kiện khóa ở trên. Cần tiền gấp thì dùng mục rút khẩn cấp bên dưới.
          </p>
        </>
      )}
      <TxStatus state={actions.state} />
    </section>
  )
}
