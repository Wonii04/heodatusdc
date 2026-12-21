import { useState } from 'react'
import { useAccount } from 'wagmi'
import { Hourglass, Siren } from 'lucide-react'
import { STATUS, coolingLabel, type Piggy } from '@/lib/piggyVault'
import { fmtUsdc, formatDateTime, formatDuration } from '@/lib/format'
import { usePiggyActions } from '@/hooks/usePiggyActions'
import { ActionGate, Spinner, TxStatus } from './ui'

interface Props {
  id: bigint
  piggy: Piggy
  unlocked: boolean
  /** Chain-corrected unix seconds. */
  now: number
}

/** Cooling-off emergency withdrawal. Visible to the owner of a funded, locked piggy only. */
export function EmergencyPanel({ id, piggy, unlocked, now }: Props) {
  const { address } = useAccount()
  const actions = usePiggyActions()
  const [asking, setAsking] = useState(false)

  const isOwner = address?.toLowerCase() === piggy.owner.toLowerCase()
  if (!isOwner || piggy.status === STATUS.Closed || piggy.saved === 0n) return null

  const busy = actions.state.phase === 'wallet' || actions.state.phase === 'confirming'
  const pending = piggy.emergencyRequestedAt > 0n
  const readyAt = Number(piggy.emergencyRequestedAt) + Number(piggy.coolingPeriod)
  const remaining = readyAt - now
  const cooling = coolingLabel(piggy.coolingPeriod)

  if (unlocked && !pending) return null

  return (
    <section className="glass-card space-y-3 rounded-3xl p-5" aria-label="Rút khẩn cấp">
      <div className="flex items-center gap-2">
        <Siren className="size-4" style={{ color: 'var(--warn)' }} aria-hidden />
        <h2 className="display text-base font-semibold">Rút khẩn cấp</h2>
      </div>

      {!pending && (
        <>
          <p className="text-sm text-pretty" style={{ color: 'var(--muted)' }}>
            Thật sự cần tiền trước hạn? Bạn phải chờ {cooling} (đã chọn khi tạo heo). Trong lúc chờ heo vẫn khóa, bạn có thể hủy
            bất cứ lúc nào, và heo không nhận thêm tiền. Sau đó bạn tự xác nhận để rút toàn bộ và đóng heo.
          </p>
          {!asking ? (
            <button type="button" className="btn btn-ghost w-full" onClick={() => setAsking(true)}>
              Tôi cần rút khẩn cấp
            </button>
          ) : (
            <div className="space-y-2 rounded-2xl p-4" style={{ background: 'rgba(138,90,0,0.09)' }}>
              <p className="text-sm font-semibold" style={{ color: 'var(--warn)' }}>
                Rút {fmtUsdc(piggy.saved)} USDC sau {cooling}?
              </p>
              <p className="text-xs text-pretty" style={{ color: 'var(--warn)' }}>
                Với heo cộng đồng, số tiền gồm cả phần bạn bè đã đóng góp.
              </p>
              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost flex-1" onClick={() => setAsking(false)}>
                  Thôi
                </button>
                <div className="flex-1">
                  <ActionGate>
                    <button
                      type="button"
                      className="btn btn-primary w-full"
                      disabled={busy}
                      onClick={() => void actions.requestEmergency(id).then(() => setAsking(false))}
                    >
                      {busy ? <Spinner /> : null} Bắt đầu chờ
                    </button>
                  </ActionGate>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {pending && (
        <>
          <div className="glass-inner flex items-center gap-3 rounded-2xl p-4">
            <Hourglass className="size-5 shrink-0" style={{ color: 'var(--warn)' }} aria-hidden />
            <div>
              <p className="text-sm font-semibold tabular-nums">
                {remaining > 0 ? `Còn ${formatDuration(remaining)}` : 'Đã hết thời gian chờ'}
              </p>
              <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                Có thể xác nhận từ {formatDateTime(BigInt(readyAt))}
              </p>
            </div>
          </div>
          {unlocked && (
            <p className="text-xs text-pretty" style={{ color: 'var(--success)' }}>
              Heo đã mở khóa trong lúc chờ. Hãy dùng nút Rút thông thường, yêu cầu khẩn cấp sẽ tự được xóa.
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <ActionGate>
              <button type="button" className="btn btn-ghost flex-1" disabled={busy} onClick={() => void actions.cancelEmergency(id)}>
                Hủy yêu cầu
              </button>
              <button
                type="button"
                className="btn btn-primary flex-1"
                disabled={busy || remaining > 0 || unlocked}
                onClick={() => void actions.confirmEmergency(id)}
              >
                {busy ? <Spinner /> : null} Xác nhận rút {fmtUsdc(piggy.saved)} USDC
              </button>
            </ActionGate>
          </div>
        </>
      )}
      <TxStatus state={actions.state} />
    </section>
  )
}
