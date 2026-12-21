import { Lock } from 'lucide-react'
import {
  KIND,
  KIND_LABEL,
  LOCK_LABEL,
  LOCK_MODE,
  coolingLabel,
} from '@/lib/piggyVault'
import { fmtUsdc, formatDateTime } from '@/lib/format'
import type { TxState } from '@/hooks/useTx'
import { ActionGate, Spinner, TxStatus } from '../ui'
import { needsGoal, needsTime, parseTarget, unlockSeconds, type CreateForm } from './form'

interface Props {
  form: CreateForm
  acknowledged: boolean
  onAcknowledge: (value: boolean) => void
  onCreate: () => void
  state: TxState
}

export function ReviewStep({ form, acknowledged, onAcknowledge, onCreate, state }: Props) {
  const busy = state.phase === 'wallet' || state.phase === 'confirming'
  const target = parseTarget(form.target)
  const unlock = unlockSeconds(form)

  const rows: Array<[string, string]> = [
    ['Tên', form.name.trim()],
    ['Loại', KIND_LABEL[form.kind]],
    ['Chế độ khóa', LOCK_LABEL[form.lockMode]],
  ]
  if (needsGoal(form) || (target !== undefined && target > 0n)) rows.push(['Mục tiêu', `${fmtUsdc(target ?? 0n)} USDC`])
  if (needsTime(form) && unlock !== undefined) rows.push(['Mở khóa vào', formatDateTime(unlock)])
  rows.push(['Thời gian hạ nhiệt', coolingLabel(BigInt(form.cooling))])
  rows.push(['Nhận tiền', form.autoRelease ? 'Tự động khi đủ điều kiện' : 'Thủ công'])

  return (
    <div className="space-y-5">
      <div>
        <h2 className="display text-xl font-bold">Xem lại trước khi tạo</h2>
        <p className="mt-1 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
          Tạo heo cần 1 giao dịch. Sau đó bạn sẽ nạp USDC lần đầu ở trang của heo.
        </p>
      </div>

      <dl className="glass-card divide-y rounded-3xl px-5" style={{ borderColor: 'var(--border)' }}>
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-3.5">
            <dt className="text-sm" style={{ color: 'var(--muted)' }}>
              {label}
            </dt>
            <dd className="text-right text-sm font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex items-start gap-3 rounded-2xl p-4 text-sm text-pretty" style={{ background: 'rgba(138,90,0,0.09)', color: 'var(--warn)' }}>
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          Sau khi tạo, điều kiện khóa và thời gian hạ nhiệt không thể thay đổi, kể cả bởi bạn.
          {form.kind === KIND.Social
            ? ' Người đóng góp cho heo cộng đồng không tự rút lại được; chỉ bạn quyết định số tiền.'
            : ''}
          {form.lockMode === LOCK_MODE.Goal ? '' : ' Nếu nhập sai ngày, hãy đóng heo trống và tạo lại trước khi nạp tiền.'}
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(event) => onAcknowledge(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-[#122d45]"
        />
        <span>Tôi hiểu điều kiện khóa không thể thay đổi và đây là USDC thử nghiệm trên Arc Testnet.</span>
      </label>

      <ActionGate>
        <button type="button" className="btn btn-primary w-full" disabled={!acknowledged || busy} onClick={onCreate}>
          {busy ? <Spinner /> : null} {busy ? 'Đang tạo heo…' : 'Tạo heo đất'}
        </button>
      </ActionGate>
      <TxStatus state={state} />
    </div>
  )
}
